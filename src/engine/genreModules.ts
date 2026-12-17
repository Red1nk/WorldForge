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
import { getCompassDirection } from './worldBlueprints';

const FORM_MULTIPLIERS: Record<string, number> = {
  Base: 1,
  'Kaio-Ken': 2,
  'Kaio-Ken x2': 2,
  SSJ: 5,
  USSJ: 8,
  SSJ2: 12,
  SSJ3: 25,
  SSJ4: 50,
  'Super Namek': 5,
  'Giant Size': 10,
  Mystic: 25,
  'Form 2': 3,
  'Form 3': 6,
  'Form 4': 15,
  'Form 5': 30,
  Hyper: 6,
  'Evil Boost': 4,
  'Evil Surge': 12,
  'Evil Overload': 28,
  Overclock: 4,
  'Semi-Perfect': 8,
  Perfect: 18,
  'Super-Android': 32,
  'Divine Wrath': 25,
};

/**
 * Authentic Dragon Ball Saga (DBS) race-specific transformation trees!
 */
export function getRaceFormTree(raceId: string): { form: string; minPl: number }[] {
  if (raceId === 'dbz_saiyan' || raceId === 'dbz_halfsaiyan') {
    return [
      { form: 'Base', minPl: 0 },
      { form: 'Kaio-Ken', minPl: 0 },
      { form: 'SSJ', minPl: 1800 },
      { form: 'USSJ', minPl: 3500 },
      { form: 'SSJ2', minPl: 6500 },
      { form: 'SSJ3', minPl: 14000 },
      { form: 'SSJ4', minPl: 30000 },
    ];
  }
  if (raceId === 'dbz_namekian') {
    return [
      { form: 'Base', minPl: 0 },
      { form: 'Super Namek', minPl: 1500 },
      { form: 'Giant Size', minPl: 4000 },
      { form: 'Mystic', minPl: 10000 },
    ];
  }
  if (raceId === 'dbz_frost') {
    return [
      { form: 'Base', minPl: 0 },
      { form: 'Form 2', minPl: 1200 },
      { form: 'Form 3', minPl: 3000 },
      { form: 'Form 4', minPl: 7500 },
      { form: 'Form 5', minPl: 16000 },
    ];
  }
  if (raceId === 'dbz_majin') {
    return [
      { form: 'Base', minPl: 0 },
      { form: 'Evil Boost', minPl: 1400 },
      { form: 'Evil Surge', minPl: 4500 },
      { form: 'Evil Overload', minPl: 12000 },
    ];
  }
  if (raceId === 'dbz_bio') {
    return [
      { form: 'Base', minPl: 0 },
      { form: 'Semi-Perfect', minPl: 2000 },
      { form: 'Perfect', minPl: 6000 },
      { form: 'Super-Android', minPl: 15000 },
    ];
  }
  if (raceId === 'dbz_android') {
    return [
      { form: 'Base', minPl: 0 },
      { form: 'Overclock', minPl: 1400 },
      { form: 'Super-Android', minPl: 7000 },
    ];
  }
  // Human, Kai, Yardrat, Cerealian, Tuffle
  return [
    { form: 'Base', minPl: 0 },
    { form: 'Kaio-Ken', minPl: 0 },
    { form: 'Hyper', minPl: 2200 },
    { form: 'Mystic', minPl: 8000 },
  ];
}

const DBS_LEARNABLE_TECHNIQUES: { name: string; minPl: number }[] = [
  { name: 'Kamehameha', minPl: 1100 },
  { name: 'Solar Flare', minPl: 1400 },
  { name: 'Masenko', minPl: 1700 },
  { name: 'Galick Gun', minPl: 2200 },
  { name: 'Destructo Disc', minPl: 2800 },
  { name: 'Special Beam Cannon', minPl: 3600 },
  { name: 'Tri-Beam', minPl: 4800 },
  { name: 'Big Bang Attack', minPl: 6500 },
  { name: 'Final Flash', minPl: 9000 },
  { name: 'Instant Transmission', minPl: 12000 },
  { name: 'Spirit Bomb', minPl: 16000 },
];

function checkDbzUnlocks(campaign: CampaignState): string[] {
  const dbz = campaign.dbzState;
  if (!dbz) return [];
  const notes: string[] = [];
  const tree = getRaceFormTree(campaign.character.raceId);
  for (const node of tree) {
    if (dbz.powerLevel >= node.minPl && !dbz.unlockedForms.includes(node.form)) {
      dbz.unlockedForms.push(node.form);
      notes.push(`Unlocked Transformation: **${node.form}**!`);
    }
  }
  for (const tech of DBS_LEARNABLE_TECHNIQUES) {
    if (dbz.powerLevel >= tech.minPl && !dbz.learnedTechniques.includes(tech.name)) {
      dbz.learnedTechniques.push(tech.name);
      notes.push(`Learned Technique: **${tech.name}**!`);
    }
  }
  return notes;
}

const GRAVITY_TIERS = [1, 10, 50, 100, 300, 500];
const CAS_MODES: ZoidsCasMode[] = ['Zero', 'Schneider', 'Jager', 'Panzer'];
const ZOIDS_RANKS: ZoidsRank[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'Royal Champion'];

export function seedGenreModuleState(campaign: CampaignState): void {
  if (campaign.genreId === 'dbz_mud' && !campaign.dbzState) {
    const statSum = Object.values(campaign.character.stats).reduce((a, b) => a + b, 0);
    const basePl = Math.round(statSum * 10 + randInt(50, 150));
    const tree = getRaceFormTree(campaign.character.raceId);
    const initialForms = tree.filter((t) => t.minPl === 0).map((t) => t.form);
    const dbz: DbzMudState = {
      powerLevel: basePl,
      gravitySetting: 1,
      activeForm: 'Base',
      unlockedForms: initialForms.length > 0 ? initialForms : ['Base'],
      learnedTechniques: ['Punch', 'Kick', 'Energy Ball', 'Sense', 'Suppress', 'Fly'],
      suppressed: false,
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
  const mult = FORM_MULTIPLIERS[s.activeForm] ?? 1;
  if (mult <= 1) return { damageBonus: 0, armorBonus: 0 };
  const tier = Math.min(6, Math.round(Math.log2(mult)));
  return { damageBonus: tier * 2, armorBonus: tier };
}

export function onCombatVictoryModuleHook(campaign: CampaignState): string | null {
  if (campaign.genreId === 'dbz_mud' && campaign.dbzState) {
    const boost = Math.round(campaign.dbzState.powerLevel * 0.14 + randInt(40, 120));
    campaign.dbzState.powerLevel += boost;
    const unlocks = checkDbzUnlocks(campaign);
    return `Battle Gains! Base Power Level +${boost.toLocaleString()} (Effective PL: ${getEffectiveDbzPowerLevel(campaign).toLocaleString()}).${unlocks.length ? ` ${unlocks.join(' ')}` : ''}`;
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
    .map((l) => `(${getCompassDirection(context.currentLocation, l)}) ${l.name}`)
    .join(' · ');
  const effPl = Math.round(dbz.powerLevel * (FORM_MULTIPLIERS[dbz.activeForm] ?? 1));
  return `[${context.currentLocation.name} | PL: ${effPl.toLocaleString()} (${dbz.activeForm}) | Gravity: ${dbz.gravitySetting}x]\n[Exits: ${exits || 'None charted'}]`;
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
      const unlocks = checkDbzUnlocks(campaign);
      mutation.vitalityDelta = 999;
      mutation.energyDelta = 999;
      mutation.currencyDelta = 1500;
      mutation.xpGain = 220;
      mutation.narrative = `${header}\n\nThe sky darkens above ${loc.name} as the Seven Dragon Balls flare gold and Shenron rises into the clouds.\n\nYour wish is granted: Base Power Level **+${plBonus.toLocaleString()}**, full vitality and Ki restored, +1,500 Zeni${unlocks.length ? `, and ${unlocks.join(' ')}` : ''}. The seven orbs scatter across Earth once more.`;
    } else {
      mutation.narrative = `${header}\n\nYou hold **${dbz.dragonBallsFound.length}/7 Dragon Balls** (${dbz.dragonBallsFound.map((n) => `${n}★`).join(', ') || 'none yet'}). Keep scanning zones with your Dragon Radar to gather all seven!`;
    }
  }
  // 2. GRAVITY / DOJO TRAINING
  else if (/(train|gravity|meditate|pushup|spar room|chamber|dojo)/.test(lower)) {
    dbz.trainingSessions += 1;
    const tierIdx = Math.min(
      GRAVITY_TIERS.length - 1,
      Math.floor(dbz.trainingSessions / 2)
    );
    dbz.gravitySetting = GRAVITY_TIERS[tierIdx];
    const plGain = Math.round((isSuccess ? 140 : 85) * (1 + tierIdx * 0.65));
    dbz.powerLevel += plGain;
    const unlocks = checkDbzUnlocks(campaign);
    mutation.energyDelta = -5;
    mutation.signatureDelta = 15;
    mutation.xpGain = isSuccess ? 45 : 28;

    mutation.narrative = `${header}\n\nYou drill relentlessly under **${dbz.gravitySetting}x Gravity** at ${loc.name}—working your stance, punches, kicks, and Ki focus.\n\n**Base Power Level +${plGain.toLocaleString()}** (Effective PL: **${getEffectiveDbzPowerLevel(campaign).toLocaleString()}**).${unlocks.length ? `\n\n${unlocks.join('\n')}` : ''}`;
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
