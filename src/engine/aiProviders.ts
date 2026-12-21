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
import {
  getDndTierName,
  getEffectiveDbzPowerLevel,
  runCyberpunkRedOracle,
  runDbzMudOracle,
  runFantasyDndOracle,
  runSuperheroMnMOracle,
  runZoidsOracle,
} from './genreModules';
import { buildCyberMudPromptContext, CYBERMUD_START_VNUM } from './cyberMudWorld';
import { buildDbzMudPromptContext, DBZ_MUD_START_VNUM } from './dbzMudWorld';
import { buildLuminariPromptContext, LUMINARI_START_VNUM } from './luminariMudWorld';
import { ZoidsFlavorPayload } from './zoidsMudEngine';
import { getCompassDirection } from './worldBlueprints';

function buildSystemPrompt(
  genre: GenrePack,
  persona: GmPersona,
  campaign: CampaignState,
  context: DynamicContextSlice
): string {
  const char = campaign.character;
  const exitsLine =
    context.connectedLocations
      .map((l) => `(${getCompassDirection(context.currentLocation, l)}) ${l.name}`)
      .join(', ') || 'None';

  const universeGuardrail =
    campaign.genreId === 'zoids'
      ? 'STRICT CANON (ZOIDS): Only mention real Zoids from Planet Zi (Liger Zero, Shield Liger, Blade Liger, Command Wolf, Shadow Fox, Rev Raptor, Molga, Saber Tiger, Red Horn, Gun Sniper, Iron Kong, Geno Saurer, Geno Breaker, Storm Sworder, Tracker Hound, Gojulas, Hover Cargo, Ultrasaurus). NEVER mention mechs or names from other anime or franchises.'
      : campaign.genreId === 'dbz_mud'
        ? 'STRICT CANON (DRAGON BALL): Stay grounded in Dragon Ball Earth (South City, Capsule Corp, Roshi’s Island, Kami’s Lookout, Ki, Scouters, Senzu Beans, Dragon Balls). Use natural names and coherent martial-arts story pacing.'
        : campaign.genreId === 'cyberpunk'
          ? 'STRICT CANON (CYBERPUNK RED 2045): Stay grounded in 2045 Night City (The Afterlife, Watson Night Market, Little Europe, Heywood, Hot Zone, Eurobucks, Light Armorjack, Militech, Maelstrom, Tyger Claws, Aldecaldos, Trauma Team).'
          : campaign.genreId === 'superhero'
            ? 'STRICT CANON (MUTANTS & MASTERMINDS 3e): Stay grounded in Freedom City (Freedom Hall, AEGIS, ASTRO Labs, Freedom League, SHADOW, Crime League, Blackstone Prison, Daily Herald).'
            : 'STRICT CANON: Stay strictly inside this genre’s world. Never mix in references from other franchises.';

  const genreStateLine =
    campaign.genreId === 'dark_fantasy' && campaign.fantasyState
      ? `D&D 5e: Tier ${campaign.fantasyState.tierOfPlay} (${getDndTierName(campaign.fantasyState.tierOfPlay)}), Prof +${campaign.fantasyState.proficiencyBonus}, Hit Dice ${campaign.fantasyState.hitDiceRemaining}/${char.level}, Inspiration: ${campaign.fantasyState.inspiration ? 'Ready' : 'None'}.`
      : campaign.genreId === 'cyberpunk' && campaign.cyberpunkState
        ? `CYBERPUNK RED: ${campaign.cyberpunkState.roleAbilityName} Rk.${campaign.cyberpunkState.roleAbilityRank}, SP ${campaign.cyberpunkState.armorSp}/${campaign.cyberpunkState.maxArmorSp}, Humanity ${campaign.cyberpunkState.humanity}/${campaign.cyberpunkState.maxHumanity}, Luck ${campaign.cyberpunkState.luck}/${campaign.cyberpunkState.maxLuck}, Rep ${campaign.cyberpunkState.reputation}/10.`
        : campaign.genreId === 'superhero' && campaign.superheroState
          ? `M&M 3e: PL ${campaign.superheroState.powerLevel}, Hero Points ${campaign.superheroState.heroPoints}, Bruises -${campaign.superheroState.bruises}${campaign.superheroState.fatigued ? ' (FATIGUED)' : ''}, Complication: ${campaign.superheroState.complication}.`
          : campaign.genreId === 'zoids' && campaign.zoidsState
            ? `ZOIDS RPG: Zoid=${campaign.zoidsState.zoidName} (Stage ${campaign.zoidsState.zoidEvolutionStage}, Potential ${campaign.zoidsState.zoidPotential}, CAS: ${campaign.zoidsState.activeCas}), ZBC Class ${campaign.zoidsState.commissionRank} (${campaign.zoidsState.arenaWins}W, ${campaign.zoidsState.pilotPoints} Pts). Cockpits are a strict No-Target Zone in ZBC matches.`
            : '';

  const recentEvents = (campaign.storyEvents ?? [])
    .slice(-15)
    .map((e) => `- Day ${e.day} (${e.location}): ${e.summary}`)
    .join('\n');

  const npcsHere =
    context.presentNpcs
      .map((n) => {
        const lastMem = n.memories[n.memories.length - 1]?.summary;
        return `${n.name} (${n.role}; ${n.personality}${lastMem ? `; remembers: ${lastMem}` : ''})`;
      })
      .join(' | ') || 'No one else nearby';

  const dbzExactRoomBlock =
    campaign.genreId === 'dbz_mud'
      ? `\n${buildDbzMudPromptContext(campaign.dbzState?.currentVnum ?? DBZ_MUD_START_VNUM, campaign.dbzState)}\n`
      : campaign.genreId === 'dark_fantasy'
        ? `\n${buildLuminariPromptContext(campaign.fantasyState?.currentVnum ?? LUMINARI_START_VNUM, campaign.fantasyState)}\n`
        : campaign.genreId === 'cyberpunk'
          ? `\n${buildCyberMudPromptContext(campaign.cyberpunkState?.currentVnum ?? CYBERMUD_START_VNUM, campaign.cyberpunkState)}\n`
          : '';

  const isExactMud =
    campaign.genreId === 'dbz_mud' ||
    campaign.genreId === 'dark_fantasy' ||
    campaign.genreId === 'cyberpunk';

  return `${persona.systemDirective}

YOU ARE A GROUNDED, RESPONSIVE DUNGEON MASTER RUNNING AN EVENT-DRIVEN SOLO TABLETOP RPG.
SETTING: ${genre.name} — ${genre.subtitle}.
${universeGuardrail}
${dbzExactRoomBlock}

WORLD STATE (BACKGROUND REFERENCE — DO NOT RE-DESCRIBE THIS EVERY TURN):
${
  isExactMud
    ? `- Day ${campaign.day}, ${campaign.timeOfDay}\n- Player: ${char.name} — Lv.${char.level} ${char.raceName || ''} ${char.archetypeName} | HP ${char.vitality}/${char.maxVitality} | ${char.currency} ${genre.currencyName}${genreStateLine ? `\n- Rules State: ${genreStateLine}` : ''}`
    : `- Location: ${context.currentLocation.name} (${context.currentLocation.locationType}) | Day ${campaign.day}, ${campaign.timeOfDay}\n- Connected Exits: ${exitsLine}\n- Player: ${char.name} — Lv.${char.level} ${char.raceName || ''} ${char.archetypeName} | HP ${char.vitality}/${char.maxVitality} | ${char.currency} ${genre.currencyName}${genreStateLine ? `\n- Rules State: ${genreStateLine}` : ''}\n- People Present: ${npcsHere}`
}
- Active Goal: ${context.activeQuests[0] ? `${context.activeQuests[0].title} (${context.activeQuests[0].objectives.filter((o) => !o.completed).map((o) => o.text).join('; ')})` : 'Open exploration'}
${recentEvents ? `\nPERMANENT EVENT LEDGER (WHAT HAS ALREADY HAPPENED — BUILD ON THIS, NEVER REPEAT IT):\n${recentEvents}` : ''}

STRICT CONVERSATION, AGENCY & EVENT-PROGRESSION RULES (NON-NEGOTIABLE):
1. TOTAL PLAYER AGENCY — NEVER RAILROAD: Respond ONLY to the ONE person, object, or action the player just engaged with. If the player says "I look around the bar", describe what they see in the bar and STOP—do NOT have a guard or marshal interrupt and shove a quest at them. If the player talks to one NPC, ONLY that NPC answers unless the player addresses someone else.
2. NEVER ACT FOR THE PLAYER: Never decide where the player walks next, what they agree to, or how they feel. Present the immediate world reaction, then stop cleanly so the player drives the story by typing their own response.
3. ZERO REPETITION: NEVER repeat gestures, props, body language, or background details from earlier messages (do NOT keep having people tap datapads, lean against Zoid legs, wipe mugs, or comment on humming Zoid Cores!). Assume the scene is already established.
4. ADVANCE EVERY SINGLE TURN: Every response MUST move the current interaction forward naturally—reveal concrete details when asked, answer questions directly, or react authentically to what was JUST said. Do NOT dump multiple plot hooks or tour-guide lists of exits at once.
5. EVENT-BASED CONTINUITY: Every choice, agreement, insult, or discovery permanently shapes what happens next. When a concrete fact, deal, clue, or decision happens, record a crisp 1-sentence "eventSummary".
6. NATURAL HUMAN DIALOGUE: Write like a great human D&D Dungeon Master—plain, vivid, grounded English. 1–2 short paragraphs max (~80–120 words). No filler descriptions, no meta-jargon ("Turn 3", "DC 12", "Disposition +10").
7. RESPECT DICE ONLY WHEN ROLLED: If a [DICE CHECK] tag appears on the player's message, honor its outcome. If no dice tag appears, it is normal conversation/observation/movement—narrate smoothly with zero artificial failure.
8. OPTIONAL SUGGESTIONS ONLY: Keep "suggestedActions" to 3 brief, open-ended roleplay ideas (not pushy quest commands), since the player mainly types their own actions.
9. OUTPUT ONLY VALID JSON (no markdown fences, no extra text outside the JSON object).

JSON SCHEMA:
{
  "narrative": "1-2 crisp, forward-moving paragraphs of dialogue and action (zero repeated gestures/props)",
  "eventSummary": "Optional 1-sentence permanent fact/event that just happened (e.g. 'Marcus scheduled Vance's Class C match against a Command Wolf at dusk')",
  "suggestedActions": ["3-4 concrete, distinct next steps that directly follow from what was just said"],
  "vitalityDelta": number (omit if 0),
  "energyDelta": number (omit if 0),
  "signatureDelta": number (omit if 0),
  "currencyDelta": number (omit if 0),
  "xpGain": number (optional, 15-40),
  "newLocations": [{ "name": "string", "locationType": "string", "description": "string", "danger": 1-5, "state": "rumored"|"discovered", "secret": "string" }],
  "newNpcs": [{ "name": "string", "role": "string", "personality": "string", "appearance": "string", "disposition": -20..30, "memory": "string" }],
  "npcMemoryUpdates": [{ "npcName": "string", "memory": "string", "dispositionDelta": -25..25 }],
  "newQuest": { "title": "string", "description": "string", "objectives": ["string"] },
  "completeObjectiveText": "substring of an active objective completed",
  "newItemName": "exact name of an item found/bought",
  "factionDelta": { "factionName": "string", "delta": -20..20 },
  "triggerCombat": boolean (ONLY if violence actually starts right now)
}`;
}

interface ChatTurnMessage {
  role: 'user' | 'assistant';
  content: string;
}

function buildConversationMessages(
  context: DynamicContextSlice,
  playerAction: string,
  roll: DiceRollResult | undefined
): ChatTurnMessage[] {
  const messages: ChatTurnMessage[] = [];
  // Pure alternating multi-turn conversation (last 14 entries) with ZERO repeated static headers
  const history = context.recentChronicle.slice(-14);
  const trimmedHistory =
    history.length > 0 &&
    history[history.length - 1].role === 'player' &&
    history[history.length - 1].text.trim() === playerAction.trim()
      ? history.slice(0, -1)
      : history;

  for (const entry of trimmedHistory) {
    if (entry.role === 'system') continue;
    const role: 'user' | 'assistant' = entry.role === 'player' ? 'user' : 'assistant';
    if (messages.length > 0 && messages[messages.length - 1].role === role) {
      messages[messages.length - 1].content += `\n\n${entry.text}`;
    } else {
      messages.push({ role, content: entry.text });
    }
  }

  const rollTag = roll
    ? `\n\n[DICE CHECK: ${roll.statLabel} rolled ${roll.total} vs DC ${roll.difficulty} -> ${roll.outcome.toUpperCase()}]`
    : '';

  messages.push({
    role: 'user',
    content: `${playerAction}${rollTag}`,
  });

  return messages;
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
  roll: DiceRollResult | undefined,
  genre: GenrePack,
  persona: GmPersona
): TurnMutation {
  if (campaign.genreId === 'dark_fantasy') {
    return runFantasyDndOracle(campaign, context, playerAction, roll, genre, persona);
  }
  if (campaign.genreId === 'cyberpunk') {
    return runCyberpunkRedOracle(campaign, context, playerAction, roll, genre, persona);
  }
  if (campaign.genreId === 'superhero') {
    return runSuperheroMnMOracle(campaign, context, playerAction, roll, genre, persona);
  }
  if (campaign.genreId === 'dbz_mud') {
    return runDbzMudOracle(campaign, context, playerAction, roll, genre, persona);
  }
  if (campaign.genreId === 'zoids') {
    return runZoidsOracle(campaign, context, playerAction, roll, genre, persona);
  }
  const lower = playerAction.toLowerCase();
  const loc = context.currentLocation;
  const isSuccess = !roll || roll.outcome === 'crit_success' || roll.outcome === 'success';
  const isPartial = roll?.outcome === 'partial';
  const isCritFail = roll?.outcome === 'crit_failure';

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
    if (roll?.outcome === 'crit_success') {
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

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 20000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiFree(
  settings: AISettings,
  systemPrompt: string,
  messages: ChatTurnMessage[]
): Promise<TurnMutation> {
  if (!settings.geminiApiKey.trim()) {
    throw new Error('Missing Gemini API key.');
  }
  const model = (settings.geminiModel || 'gemini-3.5-flash-lite').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  // Gemini requires contents to start with a 'user' turn
  const geminiContents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
  if (geminiContents.length > 0 && geminiContents[0].role === 'model') {
    geminiContents.unshift({ role: 'user', parts: [{ text: 'Begin the campaign.' }] });
  }

  const makeBody = (disableThinking: boolean) =>
    JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: geminiContents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 700,
        responseMimeType: 'application/json',
        ...(disableThinking ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      },
    });

  const headers = {
    'Content-Type': 'application/json',
    'x-goog-api-key': settings.geminiApiKey.trim(),
  };

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      let res = await fetchWithTimeout(url, { method: 'POST', headers, body: makeBody(true) }, 25000);
      if (res.status === 400) {
        // Fallback if a custom model does not accept thinkingConfig
        res = await fetchWithTimeout(url, { method: 'POST', headers, body: makeBody(false) }, 25000);
      }
      if ((res.status === 429 || res.status === 503 || res.status === 502) && attempt === 0) {
        await sleep(1800);
        continue;
      }
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 160)}`);
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Gemini returned empty response.');
      return parseJsonMutation(text);
    } catch (err) {
      lastErr = err;
      if (attempt === 0) {
        await sleep(1200);
        continue;
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Gemini request failed.');
}

async function callOpenAICompatible(
  url: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: ChatTurnMessage[],
  extraHeaders?: Record<string, string>
): Promise<TurnMutation> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(extraHeaders ?? {}),
  };
  if (apiKey.trim()) headers.Authorization = `Bearer ${apiKey.trim()}`;

  const isOpenRouter = url.includes('openrouter.ai');
  const makePayload = (withExtras: boolean) =>
    JSON.stringify({
      model,
      temperature: 0.7,
      max_tokens: 900,
      ...(withExtras ? { presence_penalty: 0.55, frequency_penalty: 0.45 } : {}),
      ...(withExtras && isOpenRouter ? { reasoning: { effort: 'none' } } : {}),
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages,
      ],
    });

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      let res = await fetchWithTimeout(url, { method: 'POST', headers, body: makePayload(true) }, 22000);
      if (res.status === 400) {
        res = await fetchWithTimeout(url, { method: 'POST', headers, body: makePayload(false) }, 22000);
      }
      if ((res.status === 429 || res.status === 503 || res.status === 502) && attempt === 0) {
        const retryAfter = Number(res.headers.get('retry-after'));
        const delayMs = Number.isFinite(retryAfter) && retryAfter > 0 && retryAfter <= 6 ? retryAfter * 1000 : 2200;
        await sleep(delayMs);
        continue;
      }
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`API ${res.status}: ${errText.slice(0, 160)}`);
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (!text) throw new Error('Provider returned empty response.');
      return parseJsonMutation(text);
    } catch (err) {
      lastErr = err;
      if (attempt === 0) {
        await sleep(1500);
        continue;
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Provider request failed.');
}

export async function generateTurnMutation(params: {
  settings: AISettings;
  campaign: CampaignState;
  context: DynamicContextSlice;
  playerAction: string;
  roll?: DiceRollResult;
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

  const systemPrompt = buildSystemPrompt(genre, persona, campaign, context);
  const messages = buildConversationMessages(context, playerAction, roll);

  try {
    if (settings.provider === 'gemini_free') {
      const mutation = await callGeminiFree(settings, systemPrompt, messages);
      return { mutation, usedFallback: false };
    }
    if (settings.provider === 'groq_free') {
      if (!settings.groqApiKey.trim()) throw new Error('Missing Groq API key.');
      const mutation = await callOpenAICompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        settings.groqApiKey,
        settings.groqModel || 'qwen/qwen3.8-27b',
        systemPrompt,
        messages
      );
      return { mutation, usedFallback: false };
    }
    if (settings.provider === 'openrouter') {
      if (!settings.openRouterApiKey.trim()) throw new Error('Missing OpenRouter API key.');
      const mutation = await callOpenAICompatible(
        'https://openrouter.ai/api/v1/chat/completions',
        settings.openRouterApiKey,
        settings.openRouterModel || 'openrouter/free',
        systemPrompt,
        messages,
        { 'HTTP-Referer': 'https://github.com/Red1nk/WorldForge', 'X-Title': 'WorldForge RPG' }
      );
      return { mutation, usedFallback: false };
    }
    if (settings.provider === 'lan_ollama') {
      const mutation = await callOpenAICompatible(
        settings.lanBaseUrl.trim(),
        '',
        settings.lanModel || 'qwen3:8b',
        systemPrompt,
        messages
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

const OPENING_MOOD_SEEDS = [
  'You have just arrived here after a long stretch on the road and are taking a quiet moment to get your bearings.',
  'Weather is shifting outside—light rain, wind, or a crisp change in the air—making this spot feel lived-in and calm.',
  'It is a busy local hour; people are coming and going with their own everyday business, paying you no special mind yet.',
  'It is unusually quiet here right now, with only one or two locals tending to routine work nearby.',
  'You are checking over your gear and supplies while watching the room settle into the rhythm of the hour.',
  'A minor everyday detail catches your eye—a posted flyer, a half-heard remark, or a traveler passing through—without forcing you into anything.',
  'You stopped here looking for a bite to eat, a drink, or a moment of rest before deciding where to go next.',
  'The light of the hour casts long shadows across the space; everything feels wide open and unhurried.',
];

/**
 * Generates a unique, non-linear, character-tailored opening scene via the live AI
 * so no two campaigns in the same genre ever start the same way.
 */
export async function generateDynamicOpening(params: {
  campaign: CampaignState;
  genre: GenrePack;
  settings: AISettings;
}): Promise<{ narrative: string; suggestedActions: string[]; newNpc?: TurnMutation['newNpcs'] } | null> {
  const { campaign, genre, settings } = params;
  // DBZ MUD, LuminariMUD Fantasy, Deterministic Zoids & cyberMUD use exact 1-for-1 start rooms on Turn 1
  if (
    campaign.genreId === 'dbz_mud' ||
    campaign.genreId === 'dark_fantasy' ||
    campaign.genreId === 'zoids' ||
    campaign.genreId === 'cyberpunk' ||
    campaign.genreId === 'pokemon_mud' ||
    settings.provider === 'offline_oracle' ||
    settings.provider === 'on_device_gguf'
  ) {
    return null;
  }
  const loc =
    campaign.locations.find((l) => l.id === campaign.currentLocationId) ?? campaign.locations[0];
  const char = campaign.character;
  const moodSeed = pickRandom(OPENING_MOOD_SEEDS);
  const presentNpcs = campaign.npcs.filter((n) => n.locationId === loc.id);

  const systemPrompt = `You are a grounded, human-style tabletop Dungeon Master opening a brand-new, non-linear sandbox campaign.
SETTING: ${genre.name} — ${genre.subtitle}.
ATMOSPHERE: ${genre.defaultTone}

STRICT OPENING SCENE RULES:
1. MAKE IT UNIQUE: Tailor this opening specifically to the player's character (${char.name}, ${char.raceName}${char.subraceName ? ` / ${char.subraceName}` : ''}, ${char.archetypeName}, ${char.alignment || 'Neutral'}) and the starting location (${loc.name}, ${campaign.timeOfDay}).
2. ZERO RAILROADING: Do NOT shove a quest, bounty, emergency, or mission down the player's throat. Do NOT list all compass exits like a tour guide. Just establish ONE calm, grounded, atmospheric moment in this exact place.
3. ONE BEAT ONLY: Write 2 short, vivid paragraphs (~80-110 words max). If someone is nearby, at most ONE person gives a natural, low-pressure greeting or is simply going about their business. End cleanly so the player decides what to say or do first.
4. OUTPUT ONLY VALID JSON:
{
  "narrative": "2 short grounded paragraphs opening the campaign",
  "suggestedActions": ["3 brief, open-ended roleplay ideas (e.g. look around, talk, step outside)"],
  "newNpcs": [{ "name": "string", "role": "string", "personality": "string", "appearance": "string", "disposition": 0, "memory": "string" }] (ONLY if you introduced a new named local who isn't already listed)
}`;

  const userMsg: ChatTurnMessage[] = [
    {
      role: 'user',
      content: `STARTING LOCATION: ${loc.name} (${loc.locationType}) — ${loc.description}
TIME: Day 1, ${campaign.timeOfDay}
PLAYER: ${char.name} (${char.raceName} ${char.archetypeName}) — Backstory: ${char.backstory}
LOCALS ALREADY HERE: ${presentNpcs.map((n) => `${n.name} (${n.role})`).join(', ') || 'None yet — you may introduce one ordinary local if natural'}
MOOD SEED: ${moodSeed}

Write a fresh, unhurried opening scene in JSON.`,
    },
  ];

  try {
    let mut: TurnMutation | null = null;
    if (settings.provider === 'gemini_free' && settings.geminiApiKey.trim()) {
      mut = await callGeminiFree(settings, systemPrompt, userMsg);
    } else if (settings.provider === 'groq_free' && settings.groqApiKey.trim()) {
      mut = await callOpenAICompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        settings.groqApiKey,
        settings.groqModel || 'qwen/qwen3.8-27b',
        systemPrompt,
        userMsg
      );
    } else if (settings.provider === 'openrouter' && settings.openRouterApiKey.trim()) {
      mut = await callOpenAICompatible(
        'https://openrouter.ai/api/v1/chat/completions',
        settings.openRouterApiKey,
        settings.openRouterModel || 'openrouter/free',
        systemPrompt,
        userMsg,
        { 'HTTP-Referer': 'https://github.com/Red1nk/WorldForge', 'X-Title': 'WorldForge RPG' }
      );
    } else if (settings.provider === 'lan_ollama' && settings.lanBaseUrl.trim()) {
      mut = await callOpenAICompatible(
        settings.lanBaseUrl.trim(),
        '',
        settings.lanModel || 'qwen3:8b',
        systemPrompt,
        userMsg
      );
    }
    if (!mut?.narrative) return null;
    return {
      narrative: mut.narrative,
      suggestedActions: mut.suggestedActions.slice(0, 3),
      newNpc: mut.newNpcs,
    };
  } catch {
    return null;
  }
}

/**
 * Strictly READ-ONLY Zoids Combat Flavor Narrator.
 * Receives immutable deterministic combat JSON and returns at most 2 sentences of Zoids-anime narration.
 * NEVER alters stats, inventory, rooms, or quest flags.
 */
export async function narrateZoidsFlavor(
  settings: AISettings,
  payload: ZoidsFlavorPayload
): Promise<string | null> {
  if (settings.provider === 'offline_oracle' || settings.provider === 'on_device_gguf') return null;

  const sys =
    'You are a read-only Zoids anime combat narrator. Write EXACTLY 2 punchy sentences describing ONLY the combat JSON given. Never invent new rooms, NPCs, items, or alter any numbers. Output valid JSON: {"narrative":"..."}';
  const msg: ChatTurnMessage[] = [{ role: 'user', content: JSON.stringify(payload) }];

  try {
    let mut: TurnMutation | null = null;
    if (settings.provider === 'gemini_free' && settings.geminiApiKey.trim()) {
      mut = await callGeminiFree(settings, sys, msg);
    } else if (settings.provider === 'groq_free' && settings.groqApiKey.trim()) {
      mut = await callOpenAICompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        settings.groqApiKey,
        settings.groqModel || 'qwen/qwen3.8-27b',
        sys,
        msg
      );
    } else if (settings.provider === 'openrouter' && settings.openRouterApiKey.trim()) {
      mut = await callOpenAICompatible(
        'https://openrouter.ai/api/v1/chat/completions',
        settings.openRouterApiKey,
        settings.openRouterModel || 'openrouter/free',
        sys,
        msg,
        { 'HTTP-Referer': 'https://github.com/Red1nk/WorldForge', 'X-Title': 'WorldForge RPG' }
      );
    } else if (settings.provider === 'lan_ollama' && settings.lanBaseUrl.trim()) {
      mut = await callOpenAICompatible(
        settings.lanBaseUrl.trim(),
        '',
        settings.lanModel || 'qwen3:8b',
        sys,
        msg
      );
    }
    return mut?.narrative?.trim() || null;
  } catch {
    return null;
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
      const model = (settings.groqModel || 'qwen/qwen3.8-27b').trim();
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${settings.groqApiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Reply OK.' }],
        }),
      });
      if (!res.ok) {
        let detail = '';
        try {
          const errJson = await res.json();
          detail = errJson?.error?.message ? ` — ${errJson.error.message.slice(0, 140)}` : '';
        } catch {}
        return { ok: false, message: `Groq HTTP ${res.status}${detail}` };
      }
      return { ok: true, message: `Connected to Groq (${model})!` };
    }
    if (settings.provider === 'openrouter') {
      if (!settings.openRouterApiKey.trim()) return { ok: false, message: 'Paste your OpenRouter API key first.' };
      const model = (settings.openRouterModel || 'openrouter/free').trim();
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${settings.openRouterApiKey.trim()}`,
          'HTTP-Referer': 'https://github.com/Red1nk/WorldForge',
          'X-Title': 'WorldForge RPG',
        },
        body: JSON.stringify({
          model,
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Reply OK.' }],
        }),
      });
      if (!res.ok) {
        let detail = '';
        try {
          const errJson = await res.json();
          detail = errJson?.error?.message ? ` — ${errJson.error.message.slice(0, 140)}` : '';
        } catch {}
        return { ok: false, message: `OpenRouter HTTP ${res.status}${detail}` };
      }
      return { ok: true, message: `Connected to OpenRouter (${model})!` };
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
