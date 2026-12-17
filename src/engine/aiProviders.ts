import {
  AISettings,
  CampaignState,
  DiceRollResult,
  DynamicContextSlice,
  GenrePack,
  GmPersona,
  TurnMutation,
} from '../types/game';
import { pickRandom, randInt } from '../utils/id';
import { getEffectiveDbzPowerLevel, runDbzMudOracle, runZoidsOracle } from './genreModules';
import { getCompassDirection } from './worldBlueprints';

function buildSystemPrompt(
  genre: GenrePack,
  persona: GmPersona,
  campaign: CampaignState
): string {
  const arc = campaign.storyArc;
  return `${persona.systemDirective}

YOU ARE RUNNING A COHERENT, NOVEL-QUALITY SOLO TABLETOP RPG CAMPAIGN IN:
GENRE: ${genre.name} (${genre.subtitle})
TONE & CANON: ${genre.defaultTone}
CURRENCY: ${genre.currencyName} | SPECIAL RESOURCE: ${genre.resources[2].label} (${genre.resources[2].invertedDanger ? 'higher = more dangerous' : 'higher = better'})
${arc ? `\nACTIVE STORY ARC (Act ${arc.act}):\n- Premise: ${arc.premise}\n- Main Antagonist / Threat: ${arc.mainAntagonist}\n- Current Goal: ${arc.currentGoal}\n- Open Threads: ${arc.openThreads.join(' | ')}` : ''}

STORYTELLING & CONTINUITY RULES (STRICT):
1. CONTINUITY FIRST: Read the FULL RECENT STORY LOG below and pick up seamlessly from the exact last sentence, room, and characters present. Never reset the scene, never contradict established facts, and never dump random unrelated trivia.
2. STAY IN-UNIVERSE & GROUNDED: Write vivid, atmospheric prose with real spoken NPC dialogue in quotation marks, sharp characterization, and meaningful cause-and-effect. Every turn should advance the current scene or active plot thread and end with an immediate dramatic hook.
3. RESPECT GEOGRAPHY: Only reference exits and locations that actually exist in CONNECTED EXITS (or organically foreshadow a new place only if the player genuinely discovers a lead). Never teleport the player without them traveling.
4. RESPECT THE DICE ROLL: crit_success = decisive triumph; success = clean win; partial = succeeds with a real twist/cost; failure = meaningful setback that moves the story forward; crit_failure = harsh turn or ambush.
5. MINIMAL, INTENTIONAL STATE UPDATES: Do NOT spam newLocations, newNpcs, newQuest, or newLore on every turn! Leave optional JSON fields OMITTED unless that exact thing genuinely occurred in your narrative. Most turns only need "narrative", "suggestedActions", and perhaps "xpGain" or "npcMemoryUpdates".
6. OUTPUT FORMAT: Respond ONLY with a single valid JSON object (no markdown fences, no commentary outside JSON).

JSON SCHEMA:
{
  "narrative": "2-3 gripping, well-paced paragraphs of scene prose + dialogue",
  "suggestedActions": ["3-4 specific, contextual next moves the player can take right now"],
  "vitalityDelta": number (omit if 0),
  "energyDelta": number (omit if 0),
  "signatureDelta": number (omit if 0),
  "currencyDelta": number (omit if 0),
  "xpGain": number (optional, 15-45),
  "newLocations": [{ "name": "string", "locationType": "string", "description": "string", "danger": 1-5, "state": "rumored"|"discovered", "secret": "string" }] (ONLY if genuinely discovered),
  "newNpcs": [{ "name": "string", "role": "string", "personality": "string", "appearance": "string", "disposition": -20..30, "memory": "string" }] (ONLY if a new named NPC enters the scene),
  "npcMemoryUpdates": [{ "npcName": "string", "memory": "string", "dispositionDelta": -25..25 }] (optional),
  "newQuest": { "title": "string", "description": "string", "objectives": ["string"] } (ONLY if a major new mission begins),
  "completeObjectiveText": "substring of an active objective completed" (optional),
  "newLore": { "title": "string", "category": "history"|"rumor"|"secret"|"faction"|"artifact", "content": "string" } (ONLY for major lore revelations),
  "newItemName": "exact name of a loot item found" (optional),
  "factionDelta": { "factionName": "string", "delta": -20..20 } (optional),
  "clockTickName": "exact name of an active World Clock to advance" (optional),
  "clockTickAmount": 1|2 (optional),
  "triggerCombat": boolean (ONLY if a fight actually breaks out right now),
  "revealSecret": boolean (optional)
}`;
}

function buildUserPrompt(
  campaign: CampaignState,
  context: DynamicContextSlice,
  playerAction: string,
  roll: DiceRollResult,
  genre: GenrePack
): string {
  const char = campaign.character;
  const moduleLine = campaign.dbzState
    ? `\nDBZ MUD STATE: Power Level ${getEffectiveDbzPowerLevel(campaign).toLocaleString()} (${campaign.dbzState.activeForm}) | Gravity ${campaign.dbzState.gravitySetting}x | Dragon Balls ${campaign.dbzState.dragonBallsFound.length}/7`
    : campaign.zoidsState
      ? `\nZOIDS STATE: Battle Commission Rank ${campaign.zoidsState.commissionRank} (${campaign.zoidsState.arenaWins}W) | CAS: ${campaign.zoidsState.activeCas} | Organoid: ${campaign.zoidsState.organoidBonded ? `${campaign.zoidsState.organoidName}${campaign.zoidsState.organoidMerged ? ' (MERGED)' : ''}` : 'None'}`
      : '';

  const exitsLine =
    context.connectedLocations
      .map((l) => `(${getCompassDirection(context.currentLocation, l)}) ${l.name} [${l.state}]`)
      .join(', ') || 'None charted yet';

  return `DAY ${campaign.day} (${campaign.timeOfDay}) | TURN ${campaign.turn}
PLAYER: ${char.name} — Lv.${char.level} ${char.raceName || ''}${char.subraceName ? ` (${char.subraceName})` : ''} ${char.archetypeName}${char.subclassName ? ` [${char.subclassName}]` : ''} | Alignment: ${char.alignment || 'Neutral'}
FEATURES & TRAITS: ${[...(char.racialTraits || []), ...(char.unlockedFeatures || []).map((f) => f.name)].join(', ') || 'None'}
VITALS: HP ${char.vitality}/${char.maxVitality} | ${genre.resources[1].shortLabel} ${char.energy}/${char.maxEnergy} | ${genre.resources[2].shortLabel} ${char.signature}/${char.maxSignature} | ${char.currency} ${genre.currencyName}${moduleLine}
CURRENT LOCATION: ${context.currentLocation.name} (${context.currentLocation.locationType}, Danger ${context.currentLocation.danger}/5) — ${context.currentLocation.description}
CONNECTED EXITS: ${exitsLine}
PRESENT NPCS: ${context.presentNpcs.map((n) => `${n.name} (${n.role}, disp ${n.disposition}, personality: ${n.personality}, remembers: "${n.memories[n.memories.length - 1]?.summary || ''}")`).join(' | ') || 'None currently in this room'}
ACTIVE QUESTS: ${context.activeQuests.map((q) => `${q.title}: ${q.objectives.filter((o) => !o.completed).map((o) => o.text).join('; ')}`).join(' | ') || 'None'}
WORLD CLOCKS: ${context.activeClocks.map((c) => `${c.name} (${c.filled}/${c.segments})`).join(', ') || 'None'}
FACTIONS: ${context.relevantFactions.map((f) => `${f.name} (rep ${f.reputation})`).join(', ') || 'None'}
EARLIER SUMMARY: ${context.rollingSummary}

RECENT STORY LOG (UNTRUNCATED — CONTINUE DIRECTLY FROM HERE):
${context.recentChronicle.slice(-8).map((e) => `[${e.role.toUpperCase()} T${e.turn}] ${e.text}`).join('\n\n')}

PLAYER ACTION NOW: "${playerAction}"
DICE ROLL: ${roll.statLabel} (${roll.formula}) -> Rolled ${roll.keptRoll}, Total ${roll.total} vs DC ${roll.difficulty} => ${roll.outcome.toUpperCase()}`;
}

function parseJsonMutation(rawText: string): TurnMutation {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  const slice = firstBrace >= 0 && lastBrace > firstBrace ? cleaned.slice(firstBrace, lastBrace + 1) : cleaned;
  const parsed = JSON.parse(slice);

  if (!parsed || typeof parsed.narrative !== 'string') {
    throw new Error('AI response missing narrative field.');
  }
  return {
    ...parsed,
    suggestedActions:
      Array.isArray(parsed.suggestedActions) && parsed.suggestedActions.length > 0
        ? parsed.suggestedActions.slice(0, 4)
        : ['Investigate the area further', 'Talk to someone nearby', 'Check your map and move on'],
  };
}

/**
 * Rich, zero-setup Offline Procedural Oracle.
 * Drives genuine Dynamic Discovery (locations, NPCs, secrets, quests, loot, clocks, combat)
 * with persona flavor even with zero internet or API keys!
 */
export function runOfflineOracle(
  campaign: CampaignState,
  context: DynamicContextSlice,
  playerAction: string,
  roll: DiceRollResult,
  genre: GenrePack,
  persona: GmPersona
): TurnMutation {
  if (campaign.genreId === 'dbz_mud') {
    return runDbzMudOracle(campaign, context, playerAction, roll, genre, persona);
  }
  if (campaign.genreId === 'zoids') {
    return runZoidsOracle(campaign, context, playerAction, roll, genre, persona);
  }
  const lower = playerAction.toLowerCase();
  const loc = context.currentLocation;
  const isSuccess = roll.outcome === 'crit_success' || roll.outcome === 'success';
  const isPartial = roll.outcome === 'partial';
  const isCritFail = roll.outcome === 'crit_failure';

  const voiceOpeners: Record<string, string[]> = {
    irreverent_tavern: [
      'Well, against all common sense, you actually try it.',
      'Bold move. Most folks who try that end up buying the next round—or bleeding out in the alley.',
      'Fate squints at you over a cracked mug and rolls the dice.',
    ],
    grimdark_brutal: [
      'The world yields nothing cheaply.',
      'Cold reality answers your effort with iron weight.',
      'Shadows lengthen around you as your move plays out.',
    ],
    epic_cinematic: [
      'A hush falls over the scene as your gambit unfolds.',
      'Momentum surges through the moment like thunder.',
      'Every eye turns as you seize the initiative.',
    ],
    dry_noir: [
      'Nothing in this place is ever as clean as it looks.',
      'You make your play, watching the shadows for who flinches first.',
      'The rain doesn’t care about your odds, and neither do the locals.',
    ],
    chaotic_trickster: [
      'Oh, you really went for it—and the universe loves a wildcard!',
      'Naturally, things refuse to go according to any sensible script.',
      'A glorious twist ripples straight through the scene.',
    ],
  };

  const opener = pickRandom(voiceOpeners[persona.id] ?? voiceOpeners.irreverent_tavern);
  const mutation: TurnMutation = {
    narrative: '',
    suggestedActions: [],
    xpGain: isSuccess ? 22 : isPartial ? 14 : 8,
  };

  const lines: string[] = [opener];

  // Detect intent: Talk / Social
  const talking = /(talk|ask|bribe|persuade|bluff|flirt|seduce|threaten|intimidate|interrogate|speak|chat|npc)/.test(lower);
  const exploring = /(explore|search|inspect|investigate|clue|secret|look|scout|hidden|map|discover|track)/.test(lower);
  const fighting = /(attack|fight|kill|ambush|draw|shoot|strike|rob|steal|break)/.test(lower);

  if (talking) {
    const npc = context.presentNpcs[0];
    if (npc) {
      if (isSuccess) {
        const rumor = pickRandom(genre.discovery.rumorTemplates);
        lines.push(
          `${npc.name} (${npc.role}) lowers their guard and leans in. "${rumor}" They slip you a useful detail before glancing back toward the door.`
        );
        mutation.npcMemoryUpdates = [
          { npcName: npc.name, memory: `Impressed during your exchange ("${playerAction.slice(0, 50)}").`, dispositionDelta: 12 },
        ];
        if (Math.random() < 0.65) {
          const newType = pickRandom(genre.discovery.locationTypes);
          const newName = `${pickRandom(genre.discovery.locationAdjectives)} ${newType.name}`;
          mutation.newLocations = [
            {
              name: newName,
              locationType: newType.name,
              description: `Tipped off by ${npc.name}: a ${newType.name.toLowerCase()} rumored to hold valuable leverage.`,
              danger: randInt(newType.dangerRange[0], newType.dangerRange[1]),
              state: 'rumored',
            },
          ];
          lines.push(`${npc.name} marks **${newName}** on your map as a lead worth checking out.`);
        } else {
          mutation.newLore = {
            title: `${npc.name}'s Whispered Tip`,
            category: 'rumor',
            content: rumor,
          };
        }
      } else if (isPartial) {
        lines.push(
          `${npc.name} gives you half an answer and a suspicious squint. You get a lead, though word of your questions is definitely going to travel.`
        );
        mutation.npcMemoryUpdates = [
          { npcName: npc.name, memory: `Grew wary when you pushed too hard.`, dispositionDelta: -5 },
        ];
        if (context.activeClocks[0]) {
          mutation.clockTickName = context.activeClocks[0].name;
          mutation.clockTickAmount = 1;
        }
      } else {
        lines.push(
          `${npc.name} scoffs and shuts you down cold. Nearby onlookers mutter—you’ve bruised a few egos in ${loc.name}.`
        );
        mutation.npcMemoryUpdates = [
          { npcName: npc.name, memory: `Offended by your clumsy approach.`, dispositionDelta: -15 },
        ];
        if (context.relevantFactions[0]) {
          mutation.factionDelta = { factionName: context.relevantFactions[0].name, delta: -8 };
        }
        if (isCritFail) {
          mutation.triggerCombat = true;
          lines.push(`Worse—someone in the corner stands up with a weapon drawn!`);
        }
      }
    } else {
      // Dynamically spawn a new NPC!
      const fName = `${pickRandom(genre.discovery.npcFirstNames)} ${pickRandom(genre.discovery.npcLastNames)}`;
      const role = pickRandom(genre.discovery.npcRoles);
      const quirk = pickRandom(genre.discovery.npcQuirks);
      mutation.newNpcs = [
        {
          name: fName,
          role,
          personality: `Sharp-eyed ${role.toLowerCase()} who ${quirk}.`,
          appearance: `Stands out immediately in ${loc.name}.`,
          disposition: isSuccess ? 15 : 0,
          memory: `Met you while you were asking around ${loc.name}.`,
        },
      ];
      lines.push(
        `Before long, you draw the attention of **${fName}**, a local ${role} who ${quirk}. They size you up and ask what you're really looking for.`
      );
    }
  } else if (exploring) {
    if (isSuccess) {
      const hasSecret = loc.secrets.length > loc.discoveredSecrets.length;
      if (hasSecret && Math.random() < 0.65) {
        mutation.revealSecret = true;
        const secretText = loc.secrets[loc.discoveredSecrets.length];
        lines.push(`Your keen instincts pay off! Tucked out of sight in ${loc.name}, you uncover a hidden secret: ${secretText}`);
        const loot = pickRandom(genre.discovery.lootTemplates);
        mutation.newItemName = loot.name;
        lines.push(`Alongside the discovery, you pocket **${loot.name}**.`);
      } else {
        const newType = pickRandom(genre.discovery.locationTypes);
        const newName = `${pickRandom(genre.discovery.locationAdjectives)} ${newType.name}`;
        mutation.newLocations = [
          {
            name: newName,
            locationType: newType.name,
            description: `An uncharted ${newType.name.toLowerCase()} spotted beyond ${loc.name}.`,
            danger: randInt(newType.dangerRange[0], newType.dangerRange[1]),
            state: 'discovered',
          },
        ];
        lines.push(`Following fresh tracks and half-erased markings, you chart a route to **${newName}**!`);
        if (Math.random() < 0.5) {
          const loot = pickRandom(genre.discovery.lootTemplates);
          mutation.newItemName = loot.name;
          lines.push(`Along the way, you salvage **${loot.name}**.`);
        }
      }
      if (context.activeQuests[0]) {
        const uncomp = context.activeQuests[0].objectives.find((o) => !o.completed);
        if (uncomp && uncomp.text.toLowerCase().includes(loc.name.toLowerCase())) {
          mutation.completeObjectiveText = uncomp.text;
        }
      }
    } else if (isPartial) {
      const loreText = pickRandom(genre.discovery.loreTemplates);
      mutation.newLore = {
        title: `Clues from ${loc.name}`,
        category: 'secret',
        content: loreText,
      };
      mutation.energyDelta = -4;
      lines.push(
        `You turn up a fragmented clue—"${loreText}"—but the effort drains your focus and draws unwanted attention.`
      );
    } else {
      mutation.vitalityDelta = -randInt(3, 6);
      if (genre.resources[2].invertedDanger) mutation.signatureDelta = 8;
      lines.push(
        `Your search trips a nasty complication in ${loc.name}. You take a rough scrape and stir up trouble in the dark.`
      );
      if (loc.danger >= 2 && (isCritFail || Math.random() < 0.55)) {
        mutation.triggerCombat = true;
        lines.push(`Hostile silhouettes step out to block your retreat!`);
      }
    }
  } else if (fighting) {
    if (roll.outcome === 'crit_success') {
      const loot = pickRandom(genre.discovery.lootTemplates);
      mutation.newItemName = loot.name;
      mutation.currencyDelta = randInt(12, 30);
      lines.push(
        `A textbook ambush! Before anyone can react, you seize the upper hand, snatching **${loot.name}** and ${mutation.currencyDelta} ${genre.currencyName}.`
      );
      if (genre.resources[2].invertedDanger) mutation.signatureDelta = 10;
    } else {
      mutation.triggerCombat = true;
      lines.push(`Steel and fury flash across ${loc.name}—your bold move sparks an immediate fight!`);
      if (genre.resources[2].invertedDanger) mutation.signatureDelta = 8;
    }
  } else {
    // Open-ended creative action
    if (isSuccess) {
      lines.push(
        `Your gambit ("${playerAction}") lands cleanly at ${loc.name}. Bystanders take notice, and new possibilities open up around you.`
      );
      mutation.currencyDelta = randInt(5, 18);
      if (Math.random() < 0.45 && context.relevantFactions[0]) {
        mutation.factionDelta = { factionName: context.relevantFactions[0].name, delta: 8 };
      }
    } else if (isPartial) {
      lines.push(
        `You pull off part of what you aimed for at ${loc.name}, though it costs you time and leaves a loose end behind.`
      );
      if (context.activeClocks[0]) {
        mutation.clockTickName = context.activeClocks[0].name;
        mutation.clockTickAmount = 1;
      }
    } else {
      mutation.vitalityDelta = -randInt(2, 5);
      lines.push(
        `Things go sideways fast. Your plan backfires at ${loc.name}, leaving you bruised and scrambling to recover.`
      );
      if (isCritFail && loc.danger >= 2) {
        mutation.triggerCombat = true;
      }
    }
  }

  mutation.narrative = lines.join('\n\n');
  const nextNpc = context.presentNpcs[0]?.name;
  const nextLoc = context.connectedLocations[0]?.name;
  mutation.suggestedActions = [
    nextNpc ? `Press ${nextNpc} for deeper secrets` : `Search ${loc.name} for hidden clues`,
    nextLoc ? `Travel toward ${nextLoc}` : `Scout the edges of ${loc.name}`,
    `Look for salvage or local work`,
    `Take a bold risk to shake things up`,
  ];

  return mutation;
}

async function callGeminiFree(
  settings: AISettings,
  systemPrompt: string,
  userPrompt: string
): Promise<TurnMutation> {
  if (!settings.geminiApiKey.trim()) {
    throw new Error('Missing Gemini API key.');
  }
  const model = (settings.geminiModel || 'gemini-3.5-flash-lite').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': settings.geminiApiKey.trim(),
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 2048,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 160)}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned empty response.');
  return parseJsonMutation(text);
}

async function callOpenAICompatible(
  url: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<TurnMutation> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey.trim()) headers.Authorization = `Bearer ${apiKey.trim()}`;

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.85,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API ${res.status}: ${errText.slice(0, 160)}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('Provider returned empty response.');
  return parseJsonMutation(text);
}

export async function generateTurnMutation(params: {
  settings: AISettings;
  campaign: CampaignState;
  context: DynamicContextSlice;
  playerAction: string;
  roll: DiceRollResult;
  genre: GenrePack;
  persona: GmPersona;
}): Promise<{ mutation: TurnMutation; usedFallback: boolean; errorNote?: string }> {
  const { settings, campaign, context, playerAction, roll, genre, persona } = params;

  if (settings.provider === 'offline_oracle') {
    return {
      mutation: runOfflineOracle(campaign, context, playerAction, roll, genre, persona),
      usedFallback: false,
    };
  }

  const systemPrompt = buildSystemPrompt(genre, persona, campaign);
  const userPrompt = buildUserPrompt(campaign, context, playerAction, roll, genre);

  try {
    if (settings.provider === 'gemini_free') {
      const mutation = await callGeminiFree(settings, systemPrompt, userPrompt);
      return { mutation, usedFallback: false };
    }
    if (settings.provider === 'groq_free') {
      if (!settings.groqApiKey.trim()) throw new Error('Missing Groq API key.');
      const mutation = await callOpenAICompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        settings.groqApiKey,
        settings.groqModel || 'llama-3.3-70b-versatile',
        systemPrompt,
        userPrompt
      );
      return { mutation, usedFallback: false };
    }
    if (settings.provider === 'lan_ollama') {
      const mutation = await callOpenAICompatible(
        settings.lanBaseUrl.trim(),
        '',
        settings.lanModel || 'qwen3:8b',
        systemPrompt,
        userPrompt
      );
      return { mutation, usedFallback: false };
    }
    // On-device GGUF: falls back smoothly to Offline Oracle when native llama.rn binary isn't linked yet
    return {
      mutation: runOfflineOracle(campaign, context, playerAction, roll, genre, persona),
      usedFallback: true,
      errorNote: 'On-device GGUF runtime activates in native llama.rn builds — using Offline Oracle for now.',
    };
  } catch (err: any) {
    return {
      mutation: runOfflineOracle(campaign, context, playerAction, roll, genre, persona),
      usedFallback: true,
      errorNote: `Fallback to Offline Oracle (${err?.message || 'connection failed'}).`,
    };
  }
}

export async function testAiConnection(settings: AISettings): Promise<{ ok: boolean; message: string }> {
  if (settings.provider === 'offline_oracle') {
    return { ok: true, message: 'Offline Procedural Oracle is active — zero internet or API key required.' };
  }
  if (settings.provider === 'on_device_gguf') {
    const installed = settings.downloadedModels.includes(settings.onDeviceModelId);
    return {
      ok: true,
      message: installed
        ? `Local model "${settings.onDeviceModelId}" is staged. Native llama.rn runtime required for on-device inference.`
        : 'Select and download a GGUF model below, or use Gemini/Groq Free API for instant zero-storage AI.',
    };
  }
  try {
    if (settings.provider === 'gemini_free') {
      if (!settings.geminiApiKey.trim()) return { ok: false, message: 'Paste your free Google AI Studio API key first.' };
      const model = (settings.geminiModel || 'gemini-3.5-flash-lite').trim();
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': settings.geminiApiKey.trim(),
        },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply with OK.' }] }] }),
      });
      if (!res.ok) {
        let detail = '';
        try {
          const errJson = await res.json();
          detail = errJson?.error?.message ? ` — ${errJson.error.message.slice(0, 140)}` : '';
        } catch {}
        return { ok: false, message: `Gemini HTTP ${res.status}${detail}` };
      }
      return { ok: true, message: `Connected to Google Gemini (${model})!` };
    }
    if (settings.provider === 'groq_free') {
      if (!settings.groqApiKey.trim()) return { ok: false, message: 'Paste your free Groq API key first.' };
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${settings.groqApiKey.trim()}`,
        },
        body: JSON.stringify({
          model: settings.groqModel || 'llama-3.3-70b-versatile',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Reply OK.' }],
        }),
      });
      if (!res.ok) return { ok: false, message: `Groq returned HTTP ${res.status}. Check your key.` };
      return { ok: true, message: `Connected to Groq (${settings.groqModel})!` };
    }
    if (settings.provider === 'lan_ollama') {
      const res = await fetch(settings.lanBaseUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: settings.lanModel || 'qwen3:8b',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Reply OK.' }],
        }),
      });
      if (!res.ok) return { ok: false, message: `LAN Server returned HTTP ${res.status}.` };
      return { ok: true, message: `Connected to LAN Desktop Bridge (${settings.lanModel})!` };
    }
  } catch (err: any) {
    return { ok: false, message: `Connection failed: ${err?.message || 'network error'}` };
  }
  return { ok: false, message: 'Unknown provider.' };
}
