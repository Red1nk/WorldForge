import {
  AISettings,
  CampaignState,
  DiscoveryEventBadge,
  GenrePack,
  TurnMutation,
} from '../types/game';
import { clamp, makeId, pickRandom } from '../utils/id';
import { generateTurnMutation, narrateZoidsFlavor } from './aiProviders';
import { applyXpAndLevelUp, spawnCombatEncounter } from './combat';
import { addItemToInventory } from './crafting';
import { actionRequiresDiceRoll, inferStatForAction, rollSkillCheck } from './dice';
import {
  discoverNewLocation,
  discoverNewNpc,
  retrieveDynamicContext,
  updateRollingSummary,
} from './dynamicDiscovery';
import {
  CYBERMUD_START_VNUM,
  formatExactCyberMudRoom,
  getCyberMudRoom,
  getCyberMudSuggestions,
  parseCyberMudDirectCommand,
} from './cyberMudWorld';
import {
  DBZ_MUD_START_VNUM,
  formatExactMudRoom,
  getMudRoom,
  getMudRoomSuggestions,
  parseMudDirectCommand,
} from './dbzMudWorld';
import {
  formatExactLuminariRoom,
  getLuminariRoom,
  getLuminariSuggestions,
  LUMINARI_START_VNUM,
  parseLuminariDirectCommand,
} from './luminariMudWorld';
import { executePokemonMudCommand } from './pokemonMudEngine';
import { executeZoidsDeterministicCommand } from './zoidsMudEngine';
import { getGmPersona } from './personas';
import { getEffectiveDbzPowerLevel } from './genreModules';

const TIME_SLOTS: CampaignState['timeOfDay'][] = ['Dawn', 'Day', 'Dusk', 'Night'];

function advanceTime(campaign: CampaignState, steps = 1): void {
  const idx = TIME_SLOTS.indexOf(campaign.timeOfDay);
  const nextTotal = idx + steps;
  campaign.day += Math.floor(nextTotal / TIME_SLOTS.length);
  campaign.timeOfDay = TIME_SLOTS[nextTotal % TIME_SLOTS.length];
}

function applyTurnMutation(
  campaign: CampaignState,
  mutation: TurnMutation,
  genre: GenrePack,
  playerAction?: string
): DiscoveryEventBadge[] {
  const badges: DiscoveryEventBadge[] = [];
  const char = campaign.character;
  const currentLoc =
    campaign.locations.find((l) => l.id === campaign.currentLocationId) ?? campaign.locations[0];

  if (mutation.vitalityDelta) {
    char.vitality = clamp(char.vitality + mutation.vitalityDelta, 1, char.maxVitality);
  }
  if (mutation.energyDelta) {
    char.energy = clamp(char.energy + mutation.energyDelta, 0, char.maxEnergy);
  }
  if (mutation.signatureDelta) {
    char.signature = clamp(char.signature + mutation.signatureDelta, 0, char.maxSignature);
  }
  if (mutation.currencyDelta) {
    char.currency = Math.max(0, char.currency + mutation.currencyDelta);
  }
  if (mutation.xpGain && mutation.xpGain > 0) {
    const lvl = applyXpAndLevelUp(char, mutation.xpGain, genre);
    if (lvl.leveledUp) {
      badges.push({ type: 'level_up', label: `Level Up! Lv.${lvl.newLevel}` });
    }
  }

  // Dynamic Discovery: New Locations
  if (mutation.newLocations && mutation.newLocations.length > 0) {
    for (const nl of mutation.newLocations.slice(0, 2)) {
      const exists = campaign.locations.some(
        (l) => l.name.toLowerCase() === nl.name.toLowerCase()
      );
      if (!exists) {
        const created = discoverNewLocation(campaign.locations, genre, currentLoc.id, campaign.turn, {
          name: nl.name,
          locationType: nl.locationType,
          description: nl.description,
          danger: nl.danger,
          state: nl.state || 'rumored',
          tags: nl.tags,
          secret: nl.secret,
        });
        campaign.locations.push(created);
        badges.push({
          type: 'location',
          label: `${created.state === 'rumored' ? 'Rumored' : 'Discovered'}: ${created.name}`,
        });
      }
    }
  }

  // Dynamic Discovery: New NPCs
  if (mutation.newNpcs && mutation.newNpcs.length > 0) {
    for (const nn of mutation.newNpcs.slice(0, 2)) {
      const exists = campaign.npcs.some(
        (n) => n.name.toLowerCase() === nn.name.toLowerCase()
      );
      if (!exists) {
        const created = discoverNewNpc(genre, currentLoc.id, campaign.factions, campaign.turn, {
          name: nn.name,
          role: nn.role,
          personality: nn.personality,
          appearance: nn.appearance,
          disposition: nn.disposition,
          memory: nn.memory,
        });
        campaign.npcs.push(created);
        badges.push({ type: 'npc', label: `Met: ${created.name}` });
      }
    }
  }

  // NPC Memory & Disposition Updates
  if (mutation.npcMemoryUpdates) {
    for (const upd of mutation.npcMemoryUpdates) {
      const npc = campaign.npcs.find((n) =>
        n.name.toLowerCase().includes(upd.npcName.toLowerCase())
      );
      if (npc) {
        npc.disposition = clamp(npc.disposition + upd.dispositionDelta, -100, 100);
        npc.memories.push({
          turn: campaign.turn,
          summary: upd.memory,
          sentiment:
            upd.dispositionDelta > 0
              ? 'positive'
              : upd.dispositionDelta < 0
                ? 'negative'
                : 'neutral',
        });
        if (npc.memories.length > 10) npc.memories = npc.memories.slice(-10);
      }
    }
  }

  // Secrets
  if (mutation.revealSecret && currentLoc.secrets.length > currentLoc.discoveredSecrets.length) {
    const nextSecret = currentLoc.secrets[currentLoc.discoveredSecrets.length];
    currentLoc.discoveredSecrets.push(nextSecret);
    campaign.lore.push({
      id: makeId('lor'),
      title: `Secret of ${currentLoc.name}`,
      category: 'secret',
      content: nextSecret,
      tags: [currentLoc.name.toLowerCase(), 'secret'],
      discoveredAtTurn: campaign.turn,
    });
    badges.push({ type: 'secret', label: `Secret Uncovered!` });
  }

  // New Quest
  if (mutation.newQuest && mutation.newQuest.title) {
    const exists = campaign.quests.some(
      (q) => q.title.toLowerCase() === mutation.newQuest!.title.toLowerCase()
    );
    if (!exists) {
      campaign.quests.push({
        id: makeId('qst'),
        title: mutation.newQuest.title,
        locationId: currentLoc.id,
        description: mutation.newQuest.description,
        status: 'active',
        objectives: (mutation.newQuest.objectives || ['Follow the lead']).map((t) => ({
          id: makeId('obj'),
          text: t,
          completed: false,
        })),
        rewardXp: 75,
        rewardCurrency: 45,
        discoveredAtTurn: campaign.turn,
      });
      badges.push({ type: 'quest', label: `New Quest: ${mutation.newQuest.title}` });
    }
  }

  // Quest Objective Completion
  if (mutation.completeObjectiveText) {
    const needle = mutation.completeObjectiveText.toLowerCase();
    for (const q of campaign.quests) {
      if (q.status !== 'active') continue;
      for (const obj of q.objectives) {
        if (!obj.completed && obj.text.toLowerCase().includes(needle.slice(0, 18))) {
          obj.completed = true;
          badges.push({ type: 'quest', label: `Objective Done: ${obj.text}` });
        }
      }
      if (q.objectives.every((o) => o.completed)) {
        q.status = 'completed';
        char.currency += q.rewardCurrency;
        applyXpAndLevelUp(char, q.rewardXp, genre);
        badges.push({ type: 'quest', label: `Quest Complete: ${q.title}` });
      }
    }
  }

  // New Lore
  if (mutation.newLore && mutation.newLore.title) {
    campaign.lore.push({
      id: makeId('lor'),
      title: mutation.newLore.title,
      category: mutation.newLore.category || 'rumor',
      content: mutation.newLore.content,
      tags: [currentLoc.name.toLowerCase()],
      discoveredAtTurn: campaign.turn,
    });
    badges.push({ type: 'lore', label: `Codex: ${mutation.newLore.title}` });
  }

  // Loot Item
  if (mutation.newItemName) {
    const tpl =
      genre.discovery.lootTemplates.find(
        (l) => l.name.toLowerCase() === mutation.newItemName!.toLowerCase()
      ) ?? pickRandom(genre.discovery.lootTemplates);
    addItemToInventory(char, tpl, 1);
    badges.push({ type: 'item', label: `Found: ${tpl.name}` });
  }

  // Faction Reputation
  if (mutation.factionDelta) {
    const fac = campaign.factions.find((f) =>
      f.name.toLowerCase().includes(mutation.factionDelta!.factionName.toLowerCase())
    );
    if (fac) {
      fac.reputation = clamp(fac.reputation + mutation.factionDelta.delta, -100, 100);
      const sign = mutation.factionDelta.delta >= 0 ? '+' : '';
      badges.push({
        type: 'reputation',
        label: `${fac.name} (${sign}${mutation.factionDelta.delta})`,
      });
    }
  }

  // World Clock Tick
  if (mutation.clockTickName) {
    const clk = campaign.clocks.find(
      (c) => !c.triggered && c.name.toLowerCase().includes(mutation.clockTickName!.toLowerCase())
    );
    if (clk) {
      clk.filled = Math.min(clk.segments, clk.filled + (mutation.clockTickAmount ?? 1));
      if (clk.filled >= clk.segments) {
        clk.triggered = true;
        badges.push({ type: 'clock', label: `CLOCK TRIGGERED: ${clk.name}!` });
      } else {
        badges.push({ type: 'clock', label: `${clk.name} (${clk.filled}/${clk.segments})` });
      }
    }
  }

  // Record permanent Story Event in the campaign Event Ledger (for long-term continuity)
  if (mutation.eventSummary && mutation.eventSummary.trim().length > 6) {
    if (!campaign.storyEvents) campaign.storyEvents = [];
    campaign.storyEvents.push({
      turn: campaign.turn,
      day: campaign.day,
      location: currentLoc.name,
      summary: mutation.eventSummary.trim(),
    });
    if (campaign.storyEvents.length > 60) {
      campaign.storyEvents = campaign.storyEvents.slice(-60);
    }
  }

  // Combat Trigger
  if (mutation.triggerCombat && !campaign.activeCombat) {
    campaign.activeCombat = spawnCombatEncounter(campaign, genre, currentLoc.id, playerAction);
    badges.push({ type: 'combat', label: `Combat: ${campaign.activeCombat.enemies[0]?.name ?? 'Started!'}` });
  }

  return badges;
}

export async function processPlayerTurn(params: {
  campaign: CampaignState;
  playerAction: string;
  genre: GenrePack;
  settings: AISettings;
}): Promise<{ campaign: CampaignState; errorNote?: string }> {
  const { playerAction, genre, settings } = params;
  const next: CampaignState = JSON.parse(JSON.stringify(params.campaign));
  next.turn += 1;
  if (next.turn % 3 === 0) advanceTime(next, 1);

  let currentLoc =
    next.locations.find((l) => l.id === next.currentLocationId) ?? next.locations[0];

  // If the player explicitly walks/heads to a connected location by name, move them there seamlessly!
  const lowerAct = playerAction.toLowerCase();
  if (/\b(walk|head|go|travel|step|enter|visit|stroll|fly|launch|move)\b/.test(lowerAct)) {
    const matchedExit = currentLoc.connectedIds
      .map((id) => next.locations.find((l) => l.id === id))
      .find((dest) => dest && lowerAct.includes(dest.name.toLowerCase()));
    if (matchedExit) {
      next.currentLocationId = matchedExit.id;
      matchedExit.state = 'explored';
      matchedExit.visitCount += 1;
      currentLoc = matchedExit;
    }
  }

  // Record player message
  next.chronicle.push({
    id: makeId('chr'),
    turn: next.turn,
    day: next.day,
    role: 'player',
    text: playerAction.trim(),
    timestamp: Date.now(),
  });

  // 1-FOR-1 DRAGON BALL SAGA MUD ENGINE: Instant deterministic room movement, look, exits, shop list/buy, sense, get
  if (next.genreId === 'dbz_mud' && next.dbzState) {
    const curVnum = next.dbzState.currentVnum ?? DBZ_MUD_START_VNUM;
    const curMudRoom = getMudRoom(curVnum);
    const cmd = parseMudDirectCommand(playerAction, curMudRoom);
    if (cmd) {
      let mudText = '';
      let targetRoom = curMudRoom;
      const mudBadges: DiscoveryEventBadge[] = [];

      if (cmd.type === 'move') {
        targetRoom = getMudRoom(cmd.exit.toVnum);
        next.dbzState.currentVnum = targetRoom.vnum;
        const visited = next.dbzState.visitedVnums ?? [curVnum];
        if (!visited.includes(targetRoom.vnum)) {
          visited.push(targetRoom.vnum);
          mudBadges.push({ type: 'location', label: `Explored: ${targetRoom.name} (#${targetRoom.vnum})` });
        }
        next.dbzState.visitedVnums = visited;
        currentLoc.name = targetRoom.name;
        currentLoc.region = targetRoom.area;
        currentLoc.description = targetRoom.desc;
        mudText = formatExactMudRoom(targetRoom, true);
      } else if (cmd.type === 'look') {
        mudText = formatExactMudRoom(curMudRoom, false);
      } else if (cmd.type === 'exits') {
        const lines = curMudRoom.exits.map(
          (e) => `• (${e.dir}) ${e.toName} [${e.toArea} · #${e.toVnum}]${e.keyword ? ` — ${e.keyword}` : ''}`
        );
        mudText = `Obvious exits from ${curMudRoom.name} (#${curMudRoom.vnum}):\n\n${lines.join('\n') || 'None'}`;
      } else if (cmd.type === 'sense') {
        const hereMobs =
          curMudRoom.mobs.map((m) => `• ${m.name} — PL ${m.pl.toLocaleString()}`).join('\n') ||
          '• No notable Ki signatures in this room.';
        const adjMobs = curMudRoom.exits
          .filter((e) => !e.isShuttle)
          .flatMap((e) => {
            const adj = getMudRoom(e.toVnum);
            return adj.mobs.slice(0, 2).map((m) => `• (${e.dir}) ${adj.name}: ${m.name} — PL ${m.pl.toLocaleString()}`);
          })
          .slice(0, 6);
        mudText = `You extend your Ki Sense from ${curMudRoom.name} (#${curMudRoom.vnum}):\n\nIn this room:\n${hereMobs}${
          adjMobs.length ? `\n\nNearby rooms:\n${adjMobs.join('\n')}` : ''
        }`;
      } else if (cmd.type === 'score') {
        const effPl = getEffectiveDbzPowerLevel(next);
        mudText =
          `**SCOUTER / FIGHTER STATUS — ${next.character.name}**\n` +
          `• **Effective Power Level:** ${effPl.toLocaleString()} (Base PL: ${next.dbzState.powerLevel.toLocaleString()})\n` +
          `• **Active Form:** ${next.dbzState.activeForm} (Unlocked: ${next.dbzState.unlockedForms.join(', ')})\n` +
          `• **Gravity Training:** ${next.dbzState.gravitySetting}x G · **Dragon Balls:** ${next.dbzState.dragonBallsFound.length}/7\n` +
          `• **Zeni:** ${next.character.currency.toLocaleString()} · **Location:** ${curMudRoom.name} (#${curMudRoom.vnum})\n` +
          `• **Techniques:** ${next.dbzState.learnedTechniques.join(', ')}`;
      } else if (cmd.type === 'list') {
        const itemsText =
          cmd.shop.shopItems
            .map((it) => `• ${it.name} — ${it.cost.toLocaleString()} Zeni (type "buy ${it.name}")`)
            .join('\n') || 'Nothing currently in stock.';
        mudText = `${cmd.shop.name} shows you the store's wares (Your Zeni: ${next.character.currency.toLocaleString()}):\n\n${itemsText}`;
      } else if (cmd.type === 'buy') {
        if (next.character.currency < cmd.item.cost) {
          mudText = `${cmd.shop.name} shakes their head. "You need ${cmd.item.cost.toLocaleString()} Zeni for ${cmd.item.name} — you only have ${next.character.currency.toLocaleString()} Zeni."`;
        } else {
          next.character.currency -= cmd.item.cost;
          addItemToInventory(
            next.character,
            {
              name: cmd.item.name,
              slot: 'accessory',
              rarity: 'common',
              description: `Purchased from ${cmd.shop.name} in ${curMudRoom.name} (#${curMudRoom.vnum}).`,
              value: cmd.item.cost,
              tags: ['mud', 'shop'],
            },
            1
          );
          mudBadges.push({ type: 'item', label: `Bought: ${cmd.item.name}` });
          mudText = `You pay ${cmd.item.cost.toLocaleString()} Zeni and buy **${cmd.item.name}** from ${cmd.shop.name}. (Remaining Zeni: ${next.character.currency.toLocaleString()})`;
        }
      } else if (cmd.type === 'get') {
        addItemToInventory(
          next.character,
          {
            name: cmd.obj.name,
            slot: 'accessory',
            rarity: 'common',
            description: `Picked up in ${curMudRoom.name} (#${curMudRoom.vnum}).`,
            value: cmd.obj.cost || 50,
            tags: ['mud'],
          },
          1
        );
        mudBadges.push({ type: 'item', label: `Picked up: ${cmd.obj.name}` });
        mudText = `You pick up **${cmd.obj.name}** from ${curMudRoom.name}.`;
      } else if (cmd.type === 'fight') {
        next.activeCombat = spawnCombatEncounter(next, genre, currentLoc.id, cmd.mob.name);
        mudBadges.push({ type: 'combat', label: `Combat: ${cmd.mob.name}` });
        mudText = `You drop into a fighting stance in **${curMudRoom.name} (#${curMudRoom.vnum})** and challenge **${cmd.mob.name}** (PL ${cmd.mob.pl.toLocaleString()})!\n\nTap the **COMBAT ACTIVE** banner above to fight.`;
      }

      next.chronicle.push({
        id: makeId('chr'),
        turn: next.turn,
        day: next.day,
        role: 'gm',
        text: mudText,
        badges: mudBadges.length ? mudBadges : undefined,
        suggestedActions: getMudRoomSuggestions(targetRoom),
        timestamp: Date.now(),
      });
      if (next.chronicle.length > 80) next.chronicle = next.chronicle.slice(-80);
      next.updatedAt = Date.now();
      return { campaign: next };
    }
  }

  // 1-FOR-1 LUMINARIMUD ENGINE (Fantasy): Instant deterministic room movement, look, exits, scan, shop list/buy, get
  if (next.genreId === 'dark_fantasy' && next.fantasyState) {
    const curVnum = next.fantasyState.currentVnum ?? LUMINARI_START_VNUM;
    const curLumRoom = getLuminariRoom(curVnum);
    const cmd = parseLuminariDirectCommand(playerAction, curLumRoom);
    if (cmd) {
      let lumText = '';
      let targetRoom = curLumRoom;
      const lumBadges: DiscoveryEventBadge[] = [];

      if (cmd.type === 'move') {
        targetRoom = getLuminariRoom(cmd.exit.toVnum);
        next.fantasyState.currentVnum = targetRoom.vnum;
        const visited = next.fantasyState.visitedVnums ?? [curVnum];
        if (!visited.includes(targetRoom.vnum)) {
          visited.push(targetRoom.vnum);
          lumBadges.push({ type: 'location', label: `Explored: ${targetRoom.name} (#${targetRoom.vnum})` });
        }
        next.fantasyState.visitedVnums = visited;
        currentLoc.name = targetRoom.name;
        currentLoc.region = targetRoom.area;
        currentLoc.description = targetRoom.desc;
        lumText = formatExactLuminariRoom(targetRoom);
      } else if (cmd.type === 'look') {
        lumText = formatExactLuminariRoom(curLumRoom);
      } else if (cmd.type === 'exits') {
        const lines = curLumRoom.exits.map(
          (e) => `• (${e.dir}) ${e.toName} [${e.toArea} · #${e.toVnum}]${e.keyword ? ` — ${e.keyword}` : ''}`
        );
        lumText = `Obvious exits from ${curLumRoom.name} (#${curLumRoom.vnum}):\n\n${lines.join('\n') || 'None'}`;
      } else if (cmd.type === 'scan') {
        const hereMobs =
          curLumRoom.mobs.map((m) => `• ${m.name} (Lv.${m.level})`).join('\n') ||
          '• No notable creatures in this room.';
        const adjMobs = curLumRoom.exits
          .filter((e) => !e.isPortal)
          .flatMap((e) => {
            const adj = getLuminariRoom(e.toVnum);
            return adj.mobs.slice(0, 2).map((m) => `• (${e.dir}) ${adj.name}: ${m.name} (Lv.${m.level})`);
          })
          .slice(0, 6);
        lumText = `You scan the area around ${curLumRoom.name} (#${curLumRoom.vnum}):\n\nHere:\n${hereMobs}${
          adjMobs.length ? `\n\nNearby rooms:\n${adjMobs.join('\n')}` : ''
        }`;
      } else if (cmd.type === 'list') {
        const itemsText =
          cmd.shop.shopItems
            .map((it) => `• ${it.name} — ${it.cost.toLocaleString()} GP (type "buy ${it.name}")`)
            .join('\n') || 'Nothing currently in stock.';
        lumText = `${cmd.shop.name} displays their wares (Your Gold: ${next.character.currency.toLocaleString()} GP):\n\n${itemsText}`;
      } else if (cmd.type === 'buy') {
        if (next.character.currency < cmd.item.cost) {
          lumText = `${cmd.shop.name} shakes their head. "You need ${cmd.item.cost.toLocaleString()} GP for ${cmd.item.name} — you only have ${next.character.currency.toLocaleString()} GP."`;
        } else {
          next.character.currency -= cmd.item.cost;
          addItemToInventory(
            next.character,
            {
              name: cmd.item.name,
              slot: 'accessory',
              rarity: 'common',
              description: `Purchased from ${cmd.shop.name} in ${curLumRoom.name} (#${curLumRoom.vnum}).`,
              value: cmd.item.cost,
              tags: ['luminari', 'shop'],
            },
            1
          );
          lumBadges.push({ type: 'item', label: `Bought: ${cmd.item.name}` });
          lumText = `You pay ${cmd.item.cost.toLocaleString()} GP and buy **${cmd.item.name}** from ${cmd.shop.name}. (Remaining Gold: ${next.character.currency.toLocaleString()} GP)`;
        }
      } else if (cmd.type === 'get') {
        addItemToInventory(
          next.character,
          {
            name: cmd.obj.name,
            slot: 'accessory',
            rarity: 'common',
            description: `Picked up in ${curLumRoom.name} (#${curLumRoom.vnum}).`,
            value: cmd.obj.cost || 25,
            tags: ['luminari'],
          },
          1
        );
        lumBadges.push({ type: 'item', label: `Picked up: ${cmd.obj.name}` });
        lumText = `You pick up **${cmd.obj.name}** from ${curLumRoom.name}.`;
      }

      next.chronicle.push({
        id: makeId('chr'),
        turn: next.turn,
        day: next.day,
        role: 'gm',
        text: lumText,
        badges: lumBadges.length ? lumBadges : undefined,
        suggestedActions: getLuminariSuggestions(targetRoom),
        timestamp: Date.now(),
      });
      if (next.chronicle.length > 80) next.chronicle = next.chronicle.slice(-80);
      next.updatedAt = Date.now();
      return { campaign: next };
    }
  }

  // 100% DETERMINISTIC ZOIDS STATE MACHINE (Evennia / RanvierMUD + Zoids Legacy)
  // Zero free-form LLM world mutations; optional read-only AI flavor text on combat turns only.
  if (next.genreId === 'zoids' && next.zoidsState) {
    const zRes = executeZoidsDeterministicCommand(next, playerAction);
    let finalNarrative = zRes.narrative;
    if (zRes.flavorPayload && settings.provider !== 'offline_oracle' && settings.provider !== 'on_device_gguf') {
      const flavor = await narrateZoidsFlavor(settings, zRes.flavorPayload);
      if (flavor) {
        finalNarrative = `${flavor}\n\n${zRes.narrative}`;
      }
    }
    next.chronicle.push({
      id: makeId('chr'),
      turn: next.turn,
      day: next.day,
      role: 'gm',
      text: finalNarrative,
      badges: zRes.badges.length ? zRes.badges : undefined,
      suggestedActions: zRes.suggestedActions,
      timestamp: Date.now(),
    });
    if (next.chronicle.length > 80) next.chronicle = next.chronicle.slice(-80);
    next.updatedAt = Date.now();
    return { campaign: next };
  }

  // 1-FOR-1 CYBERMUD ENGINE (FLWFTW/cyberMUD): Instant deterministic room movement, look, exits, scan, get
  if (next.genreId === 'cyberpunk' && next.cyberpunkState) {
    const curVnum = next.cyberpunkState.currentVnum ?? CYBERMUD_START_VNUM;
    const curCyberRoom = getCyberMudRoom(curVnum);
    const cmd = parseCyberMudDirectCommand(playerAction, curCyberRoom);
    if (cmd) {
      let cyberText = '';
      let targetRoom = curCyberRoom;
      const cyberBadges: DiscoveryEventBadge[] = [];

      if (cmd.type === 'move') {
        targetRoom = getCyberMudRoom(cmd.exit.toVnum);
        next.cyberpunkState.currentVnum = targetRoom.vnum;
        const visited = next.cyberpunkState.visitedVnums ?? [curVnum];
        if (!visited.includes(targetRoom.vnum)) {
          visited.push(targetRoom.vnum);
          cyberBadges.push({ type: 'location', label: `Explored: ${targetRoom.name} (#${targetRoom.vnum})` });
        }
        next.cyberpunkState.visitedVnums = visited;
        currentLoc.name = targetRoom.name;
        currentLoc.region = targetRoom.area;
        currentLoc.description = targetRoom.desc;
        cyberText = formatExactCyberMudRoom(targetRoom);
      } else if (cmd.type === 'look') {
        cyberText = formatExactCyberMudRoom(curCyberRoom);
      } else if (cmd.type === 'exits') {
        const lines = curCyberRoom.exits.map(
          (e) => `• (${e.dir}) ${e.toName} [${e.toArea} · #${e.toVnum}]`
        );
        cyberText = `Obvious exits from ${curCyberRoom.name} (#${curCyberRoom.vnum}):\n\n${lines.join('\n') || 'None'}`;
      } else if (cmd.type === 'scan') {
        const hereMobs =
          curCyberRoom.mobs.map((m) => `• ${m.name} (HP ${m.hp})`).join('\n') ||
          '• No bio-signatures in this room.';
        const adjMobs = curCyberRoom.exits
          .filter((e) => !e.isTransit)
          .flatMap((e) => {
            const adj = getCyberMudRoom(e.toVnum);
            return adj.mobs.slice(0, 2).map((m) => `• (${e.dir}) ${adj.name}: ${m.name} (HP ${m.hp})`);
          })
          .slice(0, 6);
        cyberText = `Optic scan from ${curCyberRoom.name} (#${curCyberRoom.vnum}):\n\nHere:\n${hereMobs}${
          adjMobs.length ? `\n\nAdjacent rooms:\n${adjMobs.join('\n')}` : ''
        }`;
      } else if (cmd.type === 'list') {
        const itemsText =
          cmd.shop.shopItems
            .map((it) => `• ${it.name} — ${it.cost.toLocaleString()} eb (type "buy ${it.name}")`)
            .join('\n') || 'Nothing currently in stock.';
        cyberText = `${cmd.shop.name} displays their stock (Your Funds: ${next.character.currency.toLocaleString()} eb):\n\n${itemsText}`;
      } else if (cmd.type === 'buy') {
        if (next.character.currency < cmd.item.cost) {
          cyberText = `${cmd.shop.name} shakes their head. "You need ${cmd.item.cost.toLocaleString()} eb for ${cmd.item.name} — you only have ${next.character.currency.toLocaleString()} eb."`;
        } else {
          next.character.currency -= cmd.item.cost;
          addItemToInventory(
            next.character,
            {
              name: cmd.item.name,
              slot: 'accessory',
              rarity: 'common',
              description: `Purchased from ${cmd.shop.name} in ${curCyberRoom.name} (#${curCyberRoom.vnum}).`,
              value: cmd.item.cost,
              tags: ['awakemud', 'shop'],
            },
            1
          );
          cyberBadges.push({ type: 'item', label: `Bought: ${cmd.item.name}` });
          cyberText = `You pay ${cmd.item.cost.toLocaleString()} eb and buy **${cmd.item.name}** from ${cmd.shop.name}. (Remaining: ${next.character.currency.toLocaleString()} eb)`;
        }
      } else if (cmd.type === 'get') {
        addItemToInventory(
          next.character,
          {
            name: cmd.obj.name,
            slot: 'accessory',
            rarity: 'common',
            description: `Picked up in ${curCyberRoom.name} (#${curCyberRoom.vnum}).`,
            value: cmd.obj.cost || 50,
            tags: ['cybermud'],
          },
          1
        );
        cyberBadges.push({ type: 'item', label: `Picked up: ${cmd.obj.name}` });
        cyberText = `You pick up **${cmd.obj.name}** from ${curCyberRoom.name}.`;
      }

      next.chronicle.push({
        id: makeId('chr'),
        turn: next.turn,
        day: next.day,
        role: 'gm',
        text: cyberText,
        badges: cyberBadges.length ? cyberBadges : undefined,
        suggestedActions: getCyberMudSuggestions(targetRoom),
        timestamp: Date.now(),
      });
      if (next.chronicle.length > 80) next.chronicle = next.chronicle.slice(-80);
      next.updatedAt = Date.now();
      return { campaign: next };
    }
  }

  // 100% DETERMINISTIC POKEMON KANTO & JOHTO MUD ENGINE (All 251 Pokémon, 16 Gyms, Mt. Silver)
  if (next.genreId === 'pokemon_mud') {
    const pRes = executePokemonMudCommand(next, playerAction);
    next.chronicle.push({
      id: makeId('chr'),
      turn: next.turn,
      day: next.day,
      role: 'gm',
      text: pRes.narrative,
      badges: pRes.badges.length ? pRes.badges : undefined,
      suggestedActions: pRes.suggestedActions,
      timestamp: Date.now(),
    });
    if (next.chronicle.length > 80) next.chronicle = next.chronicle.slice(-80);
    next.updatedAt = Date.now();
    return { campaign: next };
  }

  // Only roll dice when the action is genuinely risky, contested, or uncertain (true tabletop DM pacing)
  const needsRoll = actionRequiresDiceRoll(playerAction, currentLoc.danger);
  const roll = needsRoll
    ? (() => {
        const { statKey, statLabel } = inferStatForAction(playerAction, genre);
        return rollSkillCheck({
          character: next.character,
          statKey,
          statLabel,
          danger: currentLoc.danger,
          difficultyMode: settings.difficulty,
        });
      })()
    : undefined;

  // Dynamic Context Discovery
  const context = retrieveDynamicContext(next, playerAction);
  const persona = getGmPersona(next.gmPersonaId);

  // Run AI Provider (or Offline Oracle)
  const { mutation, errorNote } = await generateTurnMutation({
    settings,
    campaign: next,
    context,
    playerAction,
    roll,
    genre,
    persona,
  });

  // Apply structured world mutations
  const badges = applyTurnMutation(next, mutation, genre, playerAction);

  next.chronicle.push({
    id: makeId('chr'),
    turn: next.turn,
    day: next.day,
    role: 'gm',
    text: mutation.narrative,
    roll,
    badges,
    suggestedActions: mutation.suggestedActions,
    timestamp: Date.now(),
  });

  if (next.chronicle.length > 80) {
    next.chronicle = next.chronicle.slice(-80);
  }
  next.rollingSummary = updateRollingSummary(next, `${playerAction} -> ${mutation.narrative}`);
  next.updatedAt = Date.now();

  return { campaign: next, errorNote };
}

export function travelToLocation(
  campaign: CampaignState,
  targetLocationId: string,
  genre: GenrePack
): CampaignState {
  const next: CampaignState = JSON.parse(JSON.stringify(campaign));
  const target = next.locations.find((l) => l.id === targetLocationId);
  if (!target || target.id === next.currentLocationId) return next;

  next.turn += 1;
  advanceTime(next, 1);
  next.currentLocationId = target.id;
  const firstVisit = target.visitCount === 0;
  target.visitCount += 1;
  target.state = 'explored';

  const badges: DiscoveryEventBadge[] = [
    { type: 'location', label: `Arrived: ${target.name}` },
  ];

  // On first arrival, expand the frontier ONLY if this site has <= 1 exit and map < 14 nodes
  if (firstVisit && target.connectedIds.length <= 1 && next.locations.length < 14) {
    const newNode = discoverNewLocation(next.locations, genre, target.id, next.turn, {
      state: 'rumored',
    });
    next.locations.push(newNode);
    badges.push({ type: 'location', label: `Rumored Nearby: ${newNode.name}` });
  }

  // Check if any quest objective is "Travel to <target.name>"
  for (const q of next.quests) {
    if (q.status !== 'active') continue;
    for (const obj of q.objectives) {
      if (!obj.completed && obj.text.toLowerCase().includes(target.name.toLowerCase()) && obj.text.toLowerCase().includes('travel')) {
        obj.completed = true;
        badges.push({ type: 'quest', label: `Objective Done: ${obj.text}` });
      }
    }
  }

  // Danger ambush check on high-danger sites
  let ambushNote = '';
  if (target.danger >= 3 && Math.random() < 0.35) {
    next.activeCombat = spawnCombatEncounter(next, genre, target.id);
    badges.push({ type: 'combat', label: 'Ambush on Arrival!' });
    ambushNote = '\n\nBefore you can even get your bearings, hostile movement cuts across your path!';
  }

  next.chronicle.push({
    id: makeId('chr'),
    turn: next.turn,
    day: next.day,
    role: 'gm',
    text: `You travel to **${target.name}** (${target.locationType}, Danger ${target.danger}/5).\n\n${target.description}${ambushNote}`,
    badges,
    suggestedActions: [
      `Inspect ${target.name} for secrets and loot`,
      `Look for locals or informants here`,
      `Scout the paths leading onward`,
      `Make camp and recover`,
    ],
    timestamp: Date.now(),
  });

  next.rollingSummary = updateRollingSummary(next, `Traveled to ${target.name}.`);
  next.updatedAt = Date.now();
  return next;
}

export function restAtLocation(campaign: CampaignState, genre: GenrePack): CampaignState {
  const next: CampaignState = JSON.parse(JSON.stringify(campaign));
  const loc = next.locations.find((l) => l.id === next.currentLocationId) ?? next.locations[0];
  next.turn += 1;
  advanceTime(next, 2);

  const hpGain = Math.round(next.character.maxVitality * 0.45);
  const enGain = Math.round(next.character.maxEnergy * 0.6);
  next.character.vitality = clamp(next.character.vitality + hpGain, 0, next.character.maxVitality);
  next.character.energy = clamp(next.character.energy + enGain, 0, next.character.maxEnergy);
  if (genre.resources[2].invertedDanger) {
    next.character.signature = clamp(next.character.signature - 10, 0, next.character.maxSignature);
  }

  const badges: DiscoveryEventBadge[] = [{ type: 'lore', label: `Rested (+${hpGain} HP, +${enGain} ${genre.resources[1].shortLabel})` }];

  // Resting ticks the first active World Clock if danger >= 2
  const activeClock = next.clocks.find((c) => !c.triggered);
  if (activeClock && Math.random() < 0.5) {
    activeClock.filled = Math.min(activeClock.segments, activeClock.filled + 1);
    if (activeClock.filled >= activeClock.segments) {
      activeClock.triggered = true;
      badges.push({ type: 'clock', label: `CLOCK TRIGGERED: ${activeClock.name}!` });
    } else {
      badges.push({ type: 'clock', label: `${activeClock.name} (${activeClock.filled}/${activeClock.segments})` });
    }
  }

  next.chronicle.push({
    id: makeId('chr'),
    turn: next.turn,
    day: next.day,
    role: 'system',
    text: `You catch a gritty rest at ${loc.name}. Wounds knit, focus returns, and the world keeps turning outside.`,
    badges,
    timestamp: Date.now(),
  });

  next.updatedAt = Date.now();
  return next;
}
