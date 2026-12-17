import {
  CampaignState,
  DbzMudState,
  DiceRollResult,
  DynamicContextSlice,
  GenrePack,
  GmPersona,
  TurnMutation,
  ZoidsCasMode,
  ZoidsRank,
  ZoidsZiState,
} from '../types/game';
import { clamp, pickRandom, randInt } from '../utils/id';

const FORM_MULTIPLIERS: Record<string, number> = {
  Base: 1,
  'Kaio-Ken x2': 2,
  'Super Form': 5,
  'Ascended Form': 10,
  'Golden / Apex Form': 20,
  'Ultra Instinct': 50,
};

const ALL_FORMS = [
  'Base',
  'Kaio-Ken x2',
  'Super Form',
  'Ascended Form',
  'Golden / Apex Form',
  'Ultra Instinct',
];

const GRAVITY_TIERS = [1, 10, 50, 100, 300, 500];
const CAS_MODES: ZoidsCasMode[] = ['Zero', 'Schneider', 'Jager', 'Panzer'];
const ZOIDS_RANKS: ZoidsRank[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'Royal Champion'];
const MUD_DIRS = ['North', 'East', 'South', 'West', 'Up', 'Down'];

export function seedGenreModuleState(campaign: CampaignState): void {
  if (campaign.genreId === 'dbz_mud' && !campaign.dbzState) {
    const statSum = Object.values(campaign.character.stats).reduce((a, b) => a + b, 0);
    const basePl = Math.round(statSum * 12 + randInt(60, 180));
    const dbz: DbzMudState = {
      powerLevel: basePl,
      gravitySetting: 1,
      activeForm: 'Base',
      unlockedForms: ['Base', 'Kaio-Ken x2'],
      dragonBallsFound: [],
      wishesGranted: 0,
      trainingSessions: 0,
    };
    campaign.dbzState = dbz;
  }

  if (campaign.genreId === 'zoids' && !campaign.zoidsState) {
    const hasOrganoid =
      campaign.character.raceId === 'zd_ancient' ||
      campaign.character.archetypeId === 'zd_organoid';
    const zoids: ZoidsZiState = {
      commissionRank: 'F',
      arenaWins: 0,
      activeCas: 'Zero',
      organoidBonded: hasOrganoid,
      organoidName: pickRandom(['Zeke', 'Shadow', 'Ambient', 'Pulse', 'Specular']),
      organoidMerged: false,
      cpcCharge: 0,
    };
    campaign.zoidsState = zoids;
  }
}

export function getEffectiveDbzPowerLevel(campaign: CampaignState): number {
  const s = campaign.dbzState;
  if (!s) return 0;
  const mult = FORM_MULTIPLIERS[s.activeForm] ?? 1;
  return Math.round(s.powerLevel * mult);
}

export function getZoidsCasCombatBonus(campaign: CampaignState): {
  damageBonus: number;
  armorBonus: number;
} {
  const z = campaign.zoidsState;
  if (!z) return { damageBonus: 0, armorBonus: 0 };
  let damageBonus = 0;
  let armorBonus = 0;
  if (z.activeCas === 'Schneider') damageBonus += 4;
  if (z.activeCas === 'Jager') {
    damageBonus += 2;
    armorBonus += 2;
  }
  if (z.activeCas === 'Panzer') {
    damageBonus += 4;
    armorBonus += 4;
  }
  if (z.organoidMerged) {
    damageBonus += 4;
    armorBonus += 3;
  }
  return { damageBonus, armorBonus };
}

export function getDbzCombatBonus(campaign: CampaignState): {
  damageBonus: number;
  armorBonus: number;
} {
  const s = campaign.dbzState;
  if (!s) return { damageBonus: 0, armorBonus: 0 };
  const idx = ALL_FORMS.indexOf(s.activeForm);
  if (idx <= 0) return { damageBonus: 0, armorBonus: 0 };
  return { damageBonus: idx * 2, armorBonus: idx };
}

export function onCombatVictoryModuleHook(campaign: CampaignState): string | null {
  if (campaign.genreId === 'dbz_mud' && campaign.dbzState) {
    const boost = Math.round(campaign.dbzState.powerLevel * 0.14 + randInt(40, 120));
    campaign.dbzState.powerLevel += boost;
    // Unlock higher forms as PL / level grows
    if (campaign.dbzState.powerLevel >= 1800 && !campaign.dbzState.unlockedForms.includes('Super Form')) {
      campaign.dbzState.unlockedForms.push('Super Form');
      return `ZENKAI SURGE! Base Power Level +${boost.toLocaleString()} — and you unlocked **Super Form**!`;
    }
    if (campaign.dbzState.powerLevel >= 5000 && !campaign.dbzState.unlockedForms.includes('Ascended Form')) {
      campaign.dbzState.unlockedForms.push('Ascended Form');
      return `ZENKAI SURGE! Base Power Level +${boost.toLocaleString()} — unlocked **Ascended Form**!`;
    }
    return `Zenkai Surge! Surviving battle pushed your Base Power Level +${boost.toLocaleString()} (now ${getEffectiveDbzPowerLevel(campaign).toLocaleString()}).`;
  }

  if (campaign.genreId === 'zoids' && campaign.zoidsState) {
    campaign.zoidsState.arenaWins += 1;
    campaign.zoidsState.organoidMerged = false;
    const rankIdx = Math.min(
      ZOIDS_RANKS.length - 1,
      Math.floor(campaign.zoidsState.arenaWins / 2)
    );
    const prevRank = campaign.zoidsState.commissionRank;
    campaign.zoidsState.commissionRank = ZOIDS_RANKS[rankIdx];
    if (campaign.zoidsState.commissionRank !== prevRank) {
      return `BATTLE COMMISSION PROMOTION! Judge Satellite confirms Rank **${campaign.zoidsState.commissionRank}** (${campaign.zoidsState.arenaWins} wins)!`;
    }
    return `Battle Commission confirmed victory #${campaign.zoidsState.arenaWins} (Rank ${campaign.zoidsState.commissionRank}).`;
  }
  return null;
}

function formatMudRoomHeader(context: DynamicContextSlice, dbz: DbzMudState): string {
  const exits = context.connectedLocations
    .slice(0, 6)
    .map((l, idx) => `${MUD_DIRS[idx % MUD_DIRS.length]}: ${l.name}`)
    .join(' | ');
  const effPl = Math.round(dbz.powerLevel * (FORM_MULTIPLIERS[dbz.activeForm] ?? 1));
  return `[${context.currentLocation.name} | PL: ${effPl.toLocaleString()} (${dbz.activeForm}) | Gravity: ${dbz.gravitySetting}x]\n[Exits: ${exits || 'Explore to chart exits'}]`;
}

/**
 * Bespoke Offline Procedural Oracle for DBZ: Ki & Legends (MUD).
 */
export function runDbzMudOracle(
  campaign: CampaignState,
  context: DynamicContextSlice,
  playerAction: string,
  roll: DiceRollResult,
  genre: GenrePack,
  _persona: GmPersona
): TurnMutation {
  seedGenreModuleState(campaign);
  const dbz = campaign.dbzState!;
  const lower = playerAction.toLowerCase();
  const loc = context.currentLocation;
  const isSuccess = roll.outcome === 'crit_success' || roll.outcome === 'success';
  const isPartial = roll.outcome === 'partial';
  const header = formatMudRoomHeader(context, dbz);

  const mutation: TurnMutation = {
    narrative: '',
    suggestedActions: [],
    xpGain: isSuccess ? 30 : isPartial ? 18 : 10,
  };

  // 1. SUMMON WISH (7 Dragon Balls)
  if (/(wish|shenron|eternal dragon|summon dragon)/.test(lower)) {
    if (dbz.dragonBallsFound.length >= 7) {
      dbz.dragonBallsFound = [];
      dbz.wishesGranted += 1;
      const plBonus = Math.round(dbz.powerLevel * 0.5 + 1000);
      dbz.powerLevel += plBonus;
      const nextLocked = ALL_FORMS.find((f) => !dbz.unlockedForms.includes(f));
      if (nextLocked) dbz.unlockedForms.push(nextLocked);
      mutation.vitalityDelta = 999;
      mutation.energyDelta = 999;
      mutation.currencyDelta = 1500;
      mutation.xpGain = 220;
      mutation.narrative = `${header}\n\nThe sky turns pitch black as lightning splits the clouds above ${loc.name}! The Seven Dragon Balls blaze with golden light and the Eternal Dragon coils across the heavens.\n\nYour wish echoes across the planet: your Base Power Level surges by **+${plBonus.toLocaleString()}**, your body is completely restored, +1,500 Zeni materializes${nextLocked ? `, and **${nextLocked}** awakens in your blood` : ''}! With a thunderous roar, the seven orbs scatter across the world once more.`;
    } else {
      mutation.narrative = `${header}\n\nYou hold **${dbz.dragonBallsFound.length}/7 Dragon Balls** (${dbz.dragonBallsFound.map((n) => `${n}★`).join(', ') || 'none yet'}). Keep scanning rooms with your Dragon Radar to gather all seven!`;
    }
  }
  // 2. GRAVITY TRAINING
  else if (/(train|gravity|meditate|pushup|spar room|chamber)/.test(lower)) {
    dbz.trainingSessions += 1;
    const tierIdx = Math.min(
      GRAVITY_TIERS.length - 1,
      Math.floor(dbz.trainingSessions / 2)
    );
    dbz.gravitySetting = GRAVITY_TIERS[tierIdx];
    const plGain = Math.round((isSuccess ? 140 : 85) * (1 + tierIdx * 0.65));
    dbz.powerLevel += plGain;
    mutation.energyDelta = -5;
    mutation.signatureDelta = 15;
    mutation.xpGain = isSuccess ? 45 : 28;

    let formNote = '';
    if (dbz.powerLevel >= 1800 && !dbz.unlockedForms.includes('Super Form')) {
      dbz.unlockedForms.push('Super Form');
      formNote = '\n\nA golden shockwave shatters the floor tiles — you have unlocked **Super Form**!';
    } else if (dbz.powerLevel >= 5000 && !dbz.unlockedForms.includes('Ascended Form')) {
      dbz.unlockedForms.push('Ascended Form');
      formNote = '\n\nLightning arcs around your aura — you have unlocked **Ascended Form**!';
    } else if (dbz.powerLevel >= 12000 && !dbz.unlockedForms.includes('Golden / Apex Form')) {
      dbz.unlockedForms.push('Golden / Apex Form');
      formNote = '\n\nBlinding transcendent energy erupts — you have unlocked **Golden / Apex Form**!';
    }

    mutation.narrative = `${header}\n\nYou crank the training discipline to **${dbz.gravitySetting}x Gravity** at ${loc.name}. Sweat evaporates in the roaring Ki aura as you drill rapid-fire punches, Zanzoken footwork, and controlled blasts.\n\n**Base Power Level +${plGain.toLocaleString()}** (Effective PL: **${getEffectiveDbzPowerLevel(campaign).toLocaleString()}**).${formNote}`;
  }
  // 3. TRANSFORM / POWER UP
  else if (/(transform|power up|kaioken|super form|ultra instinct|ascend)/.test(lower)) {
    const curIdx = dbz.unlockedForms.indexOf(dbz.activeForm);
    const nextIdx = (curIdx + 1) % dbz.unlockedForms.length;
    dbz.activeForm = dbz.unlockedForms[nextIdx];
    const effPl = getEffectiveDbzPowerLevel(campaign);
    mutation.signatureDelta = dbz.activeForm === 'Base' ? -15 : 25;
    mutation.energyDelta = dbz.activeForm === 'Base' ? 8 : -4;
    mutation.narrative =
      dbz.activeForm === 'Base'
        ? `${header}\n\nYou exhale, suppressing your roaring Ki back down to **Base** (PL: ${effPl.toLocaleString()}). Nearby scouters fall silent.`
        : `${header}\n\nGround cracks beneath your boots as you roar and ignite **${dbz.activeForm}**! Nearby scouters scream and spark as your Power Level spikes to **${effPl.toLocaleString()}**!`;
  }
  // 4. DRAGON RADAR / KI SENSE / ROOM SCAN
  else if (/(radar|dragon ball|sense|scan|look|search|explore|inspect)/.test(lower)) {
    const missing = [1, 2, 3, 4, 5, 6, 7].filter((n) => !dbz.dragonBallsFound.includes(n));
    if (isSuccess && missing.length > 0 && Math.random() < 0.65) {
      const star = pickRandom(missing);
      dbz.dragonBallsFound.push(star);
      dbz.dragonBallsFound.sort((a, b) => a - b);
      mutation.xpGain = 55;
      mutation.newLore = {
        title: `${star}-Star Dragon Ball Found`,
        category: 'artifact',
        content: `Recovered the glowing ${star}-Star Dragon Ball at ${loc.name} (${dbz.dragonBallsFound.length}/7 collected).`,
      };
      mutation.narrative = `${header}\n\n*BEEP—BEEP—BEEP!* Your Dragon Radar locks onto a blinding signal tucked beneath shattered rock in ${loc.name}. You pull out the warm, crystalline **${star}-Star Dragon Ball**! (${dbz.dragonBallsFound.length}/7 gathered!)`;
    } else if (isSuccess) {
      const newType = pickRandom(genre.discovery.locationTypes);
      const newName = `${pickRandom(genre.discovery.locationAdjectives)} ${newType.name}`;
      mutation.newLocations = [
        {
          name: newName,
          locationType: newType.name,
          description: `Detected via Ki Sense beyond ${loc.name} — pulsing with strong fighter energy.`,
          danger: randInt(newType.dangerRange[0], newType.dangerRange[1]),
          state: 'discovered',
        },
      ];
      const loot = pickRandom(genre.discovery.lootTemplates);
      mutation.newItemName = loot.name;
      mutation.narrative = `${header}\n\nYou close your eyes and extend your Ki Sense across adjacent sectors. You lock onto a new zone — **${newName}** — and uncover **${loot.name}** stashed in the ruins!`;
    } else {
      mutation.triggerCombat = loc.danger >= 2 && Math.random() < 0.6;
      mutation.narrative = `${header}\n\nYour scouter flickers with static—someone else detected your Ki spike first!${mutation.triggerCombat ? ' A hostile fighter drops out of the sky straight into the room!' : ' Footsteps and powering-up cries echo from the next exit.'}`;
    }
  }
  // 5. SPAR / TOURNAMENT / ATTACK
  else if (/(spar|fight|attack|tournament|challenge|battle)/.test(lower)) {
    mutation.triggerCombat = true;
    mutation.signatureDelta = 15;
    mutation.narrative = `${header}\n\nYou drop into a martial arts stance and flare your aura! A rival fighter steps forward with a cocky grin—"Let’s see if your Power Level backs up that talk!"`;
  }
  // 6. TALK / GENERAL MUD ACTION
  else {
    const npc = context.presentNpcs[0];
    if (npc) {
      mutation.npcMemoryUpdates = [
        { npcName: npc.name, memory: `Spoke with you at ${loc.name} (PL ${getEffectiveDbzPowerLevel(campaign).toLocaleString()}).`, dispositionDelta: isSuccess ? 12 : -4 },
      ];
      const rumor = pickRandom(genre.discovery.rumorTemplates);
      mutation.narrative = `${header}\n\n${npc.name} (${npc.role}) checks your aura and nods. "${rumor}"`;
      if (isSuccess) mutation.currencyDelta = randInt(40, 120);
    } else {
      const fName = `${pickRandom(genre.discovery.npcFirstNames)} ${pickRandom(genre.discovery.npcLastNames)}`;
      const role = pickRandom(genre.discovery.npcRoles);
      mutation.newNpcs = [
        {
          name: fName,
          role,
          personality: `Seasoned ${role.toLowerCase()} who ${pickRandom(genre.discovery.npcQuirks)}.`,
          appearance: `Stands ready in ${loc.name}.`,
          disposition: 10,
          memory: `Felt your Ki arrive in ${loc.name}.`,
        },
      ];
      mutation.narrative = `${header}\n\nYour action draws **${fName}** (${role}) into the room. They tap their scouter, impressed by your stance, and ask whether you're here to train, fight, or hunt Dragon Balls.`;
    }
  }

  mutation.suggestedActions = [
    dbz.dragonBallsFound.length >= 7 ? 'Summon the Eternal Dragon for a Wish!' : 'Scan room with Dragon Radar',
    `Train at ${dbz.gravitySetting}x Gravity`,
    `Transform / Cycle Aura (${dbz.activeForm})`,
    'Challenge a rival to a spar',
  ];
  return mutation;
}

/**
 * Bespoke Offline Procedural Oracle for Zoids: Planet Zi.
 */
export function runZoidsOracle(
  campaign: CampaignState,
  context: DynamicContextSlice,
  playerAction: string,
  roll: DiceRollResult,
  genre: GenrePack,
  _persona: GmPersona
): TurnMutation {
  seedGenreModuleState(campaign);
  const z = campaign.zoidsState!;
  const lower = playerAction.toLowerCase();
  const loc = context.currentLocation;
  const isSuccess = roll.outcome === 'crit_success' || roll.outcome === 'success';
  const isPartial = roll.outcome === 'partial';
  const cockpitHeader = `[${loc.name} | Rank: ${z.commissionRank} (${z.arenaWins}W) | CAS: ${z.activeCas} | Organoid: ${z.organoidBonded ? `${z.organoidName}${z.organoidMerged ? ' (MERGED)' : ''}` : 'None'}]`;

  const mutation: TurnMutation = {
    narrative: '',
    suggestedActions: [],
    xpGain: isSuccess ? 30 : isPartial ? 18 : 10,
  };

  // 1. LIVE CAS ARMOR SWAP
  if (/(cas|swap armor|schneider|jager|panzer|zero armor)/.test(lower)) {
    let targetCas: ZoidsCasMode | undefined;
    if (lower.includes('schneider')) targetCas = 'Schneider';
    else if (lower.includes('jager')) targetCas = 'Jager';
    else if (lower.includes('panzer')) targetCas = 'Panzer';
    else if (lower.includes('zero')) targetCas = 'Zero';
    else {
      const idx = CAS_MODES.indexOf(z.activeCas);
      targetCas = CAS_MODES[(idx + 1) % CAS_MODES.length];
    }
    z.activeCas = targetCas;
    const casDesc: Record<ZoidsCasMode, string> = {
      Zero: 'Balanced white composite plating — optimal speed and cooling.',
      Schneider: 'Blazing orange melee unit — 7 Laser Blades locked (+4 Melee DMG)!',
      Jager: 'Cobalt Mach-speed ion boosters (+2 DMG, +2 Evasion Armor)!',
      Panzer: 'Olive heavy artillery fortress — Hybrid Cannons armed (+4 DMG, +4 Armor)!',
    };
    mutation.signatureDelta = targetCas === 'Panzer' ? 10 : -8;
    mutation.narrative = `${cockpitHeader}\n\nHover Cargo clamps hiss open! Magnetic rails purge your old plates and slam **CAS: ${targetCas}** onto your Zoid Core.\n\n${casDesc[targetCas]}`;
  }
  // 2. BATTLE COMMISSION ARENA MATCH
  else if (/(arena|commission|match|royal cup|challenge|fight|duel)/.test(lower)) {
    mutation.triggerCombat = true;
    mutation.signatureDelta = 8;
    mutation.narrative = `${cockpitHeader}\n\nA Zoid Battle Commission **Judge Satellite** drops from orbit, projecting holographic boundary pillars across ${loc.name}!\n\n*"Battle Mode: Approved! Rank ${z.commissionRank} Sanctioned Match — READY... FIGHT!"*`;
  }
  // 3. ORGANOID DISCOVERY OR MERGE
  else if (/(organoid|merge|ruin|eve|core sync)/.test(lower)) {
    if (!z.organoidBonded) {
      if (isSuccess) {
        z.organoidBonded = true;
        z.organoidMerged = true;
        mutation.vitalityDelta = 15;
        mutation.energyDelta = 15;
        mutation.xpGain = 65;
        mutation.newLore = {
          title: `Organoid Bond: ${z.organoidName}`,
          category: 'secret',
          content: `Awakened a rare Ancient Zoidian Organoid named ${z.organoidName} at ${loc.name}.`,
        };
        mutation.narrative = `${cockpitHeader}\n\nBeneath cracked sand-buried glyphs, a metallic cocoon splits open! A small silver-blue **Organoid** leaps onto your Zoid’s cockpit and flashes into liquid light — **${z.organoidName}** has bonded with your Zoid Core! (+4 DMG, +3 Armor while merged!)`;
      } else {
        mutation.narrative = `${cockpitHeader}\n\nYour Zoid Core resonates faintly with ancient ruins beneath ${loc.name}, but the signal slips away before you can pinpoint the Organoid cocoon.`;
      }
    } else {
      z.organoidMerged = !z.organoidMerged;
      mutation.energyDelta = z.organoidMerged ? -5 : 8;
      mutation.narrative = z.organoidMerged
        ? `${cockpitHeader}\n\n**${z.organoidName}, MERGE!** Your Organoid dissolves into blinding cyan light and fuses straight into your Zoid Core! Power meters spike into the red (+4 DMG, +3 Armor)!`
        : `${cockpitHeader}\n\n**${z.organoidName}** disengages from your Zoid Core, chirping cheerfully on the cockpit dashboard as heat levels stabilize.`;
    }
  }
  // 4. VENT HEAT / HANGAR REPAIR
  else if (/(vent|coolant|repair|hangar|fix)/.test(lower)) {
    mutation.vitalityDelta = 14;
    mutation.energyDelta = 12;
    mutation.signatureDelta = -25;
    z.cpcCharge = clamp(z.cpcCharge + 1, 0, 3);
    mutation.narrative = `${cockpitHeader}\n\nCoolant vents hiss white steam across the sand as field nanites weld scorched Zoid plating (+14 Armor, +12 Core, -25 Heat). Weapon capacitors hum at **${z.cpcCharge}/3** charge.`;
  }
  // 5. SCOUT / SALVAGE / EXPLORE
  else if (/(scout|salvage|search|explore|inspect|radar)/.test(lower)) {
    if (isSuccess) {
      const newType = pickRandom(genre.discovery.locationTypes);
      const newName = `${pickRandom(genre.discovery.locationAdjectives)} ${newType.name}`;
      mutation.newLocations = [
        {
          name: newName,
          locationType: newType.name,
          description: `Tracked on long-range Zoid radar beyond ${loc.name}.`,
          danger: randInt(newType.dangerRange[0], newType.dangerRange[1]),
          state: 'discovered',
        },
      ];
      const loot = pickRandom(genre.discovery.lootTemplates);
      mutation.newItemName = loot.name;
      mutation.narrative = `${cockpitHeader}\n\nYour Zoid’s radar sweeps the horizon, marking **${newName}** on your tactical map. Buried in a wrecked Hover Cargo nearby, you salvage **${loot.name}**!`;
    } else {
      mutation.triggerCombat = loc.danger >= 2 && Math.random() < 0.6;
      mutation.narrative = `${cockpitHeader}\n\n*WARNING: HOSTILE ZOID SIGNATURE!*${mutation.triggerCombat ? ' A rival Zoid bursts over the dune crest with weapons hot!' : ' Tracks of a heavy Imperial column cut across the canyon ahead.'}`;
    }
  }
  // 6. TALK / GENERAL
  else {
    const npc = context.presentNpcs[0];
    if (npc) {
      mutation.npcMemoryUpdates = [
        { npcName: npc.name, memory: `Discussed Planet Zi politics & matches with Rank ${z.commissionRank} pilot.`, dispositionDelta: isSuccess ? 12 : -4 },
      ];
      mutation.narrative = `${cockpitHeader}\n\n${npc.name} (${npc.role}) leans against your Zoid’s leg strut and nods. "${pickRandom(genre.discovery.rumorTemplates)}"`;
      if (isSuccess) mutation.currencyDelta = randInt(60, 160);
    } else {
      const fName = `${pickRandom(genre.discovery.npcFirstNames)} ${pickRandom(genre.discovery.npcLastNames)}`;
      const role = pickRandom(genre.discovery.npcRoles);
      mutation.newNpcs = [
        {
          name: fName,
          role,
          personality: `Veteran ${role.toLowerCase()} who ${pickRandom(genre.discovery.npcQuirks)}.`,
          appearance: `Wearing a grease-stained flight jacket in ${loc.name}.`,
          disposition: 10,
          memory: `Admired your ${z.activeCas}-spec Zoid.`,
        },
      ];
      mutation.narrative = `${cockpitHeader}\n\n**${fName}** (${role}) hails your cockpit frequency, eyeing your Zoid’s Core readings with sharp interest.`;
    }
  }

  mutation.suggestedActions = [
    `Swap CAS Armor (current: ${z.activeCas})`,
    `Enter Rank ${z.commissionRank} Arena Match`,
    z.organoidBonded
      ? `${z.organoidMerged ? 'Disengage' : 'Activate'} Organoid Merge (${z.organoidName})`
      : 'Search Ruins for an Organoid',
    'Vent Core Heat & Field Repair',
  ];
  return mutation;
}
