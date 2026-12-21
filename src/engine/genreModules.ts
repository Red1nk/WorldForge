import {
  CampaignState,
  CyberpunkRedState,
  DbzMudState,
  DiceRollResult,
  DynamicContextSlice,
  FantasyDndState,
  GenrePack,
  GmPersona,
  SuperheroMnMState,
  TurnMutation,
  ZoidsCasMode,
  ZoidsRank,
  ZoidsZiState,
} from '../types/game';
import { clamp, pickRandom, randInt } from '../utils/id';
import { CYBERMUD_START_VNUM } from './cyberMudWorld';
import { DBZ_MUD_START_VNUM } from './dbzMudWorld';
import { LUMINARI_START_VNUM } from './luminariMudWorld';
import { createInitialPokemonState } from './pokemonMudEngine';
import { createInitialZoidsPlayerState } from './zoidsMudEngine';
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

const ZBC_PRIZE_BY_CLASS: Record<ZoidsRank, number> = {
  C: 1000,
  B: 2000,
  A: 3000,
  S: 5000,
};

const ZOIDS_CHASSIS_LINES: Record<
  string,
  { stages: [string, string, string]; potential: number; armor: ZoidsZiState['zoidArmorTier'] }
> = {
  zd_liger: { stages: ['Liger Zero', 'Liger Zero (Tuned)', 'Liger Zero Apex'], potential: 20, armor: 'Light' },
  zd_wolf: { stages: ['Command Wolf', 'Konig Wolf', 'Konig Wolf Mk-II'], potential: 17, armor: 'Standard' },
  zd_shadowfox: { stages: ['Shadow Fox', 'Fire Fox', 'Shadow Fox Custom'], potential: 24, armor: 'Light' },
  zd_tyranno: { stages: ['Geno Saurer', 'Geno Breaker', 'Geno Breaker Jet'], potential: 22, armor: 'Enhanced' },
  zd_tiger: { stages: ['Saber Tiger', 'Lightning Saix', 'Lightning Saix BS'], potential: 19, armor: 'Standard' },
  zd_saurer: { stages: ['Gojulas', 'Gojulas The Ogre', 'Gojulas Giga'], potential: 18, armor: 'Heavy' },
  zd_raptor: { stages: ['Gun Sniper', 'Geno Sniper', 'Geno Sniper W2'], potential: 20, armor: 'Light' },
  zd_kong: { stages: ['Iron Kong', 'Iron Kong PK', 'Iron Kong Yeti'], potential: 19, armor: 'Enhanced' },
  zd_avian: { stages: ['Storm Sworder', 'Stealth Storm Sworder', 'Storm Sworder FX'], potential: 22, armor: 'Light' },
  zd_arachnid: { stages: ['Tracker Hound', 'Tracker Hound Custom', 'Shadow Tracker'], potential: 19, armor: 'Standard' },
  zd_organoid: { stages: ['Shield Liger', 'Blade Liger', 'Blade Liger AB'], potential: 19, armor: 'Standard' },
};

export function getDndTierName(tier: 1 | 2 | 3 | 4): string {
  if (tier === 1) return 'Local Hero';
  if (tier === 2) return 'Hero of the Realm';
  if (tier === 3) return 'Master of the Realm';
  return 'Master of the World';
}

export function syncFantasyDndState(campaign: CampaignState): void {
  if (campaign.genreId !== 'dark_fantasy') return;
  const lvl = Math.max(1, campaign.character.level);
  const prof = Math.floor((lvl - 1) / 4) + 2;
  const tier: 1 | 2 | 3 | 4 = lvl <= 4 ? 1 : lvl <= 10 ? 2 : lvl <= 16 ? 3 : 4;
  if (!campaign.fantasyState) {
    const f: FantasyDndState = {
      proficiencyBonus: prof,
      tierOfPlay: tier,
      inspiration: true,
      hitDiceRemaining: lvl,
      shortRestsTaken: 0,
      longRestsTaken: 0,
      attunedItems: [],
      currentVnum: LUMINARI_START_VNUM,
      visitedVnums: [LUMINARI_START_VNUM],
    };
    campaign.fantasyState = f;
  } else {
    campaign.fantasyState.proficiencyBonus = prof;
    campaign.fantasyState.tierOfPlay = tier;
    campaign.fantasyState.hitDiceRemaining = clamp(campaign.fantasyState.hitDiceRemaining, 0, lvl);
  }
}

const RED_ROLE_ABILITIES: Record<string, string> = {
  cp_solo: 'Combat Awareness',
  cp_netrunner: 'Interface',
  cp_techie: 'Maker',
  cp_fixer: 'Operator',
  cp_medtech: 'Medicine',
  cp_rocker: 'Charismatic Impact',
  cp_nomad_cls: 'Moto',
  cp_corp: 'Teamwork',
  cp_media: 'Credibility',
  cp_lawman: 'Backup',
};

export function seedGenreModuleState(campaign: CampaignState): void {
  if (campaign.genreId === 'dark_fantasy') {
    syncFantasyDndState(campaign);
  }

  if (campaign.genreId === 'cyberpunk' && !campaign.cyberpunkState) {
    const roleAbilityName = RED_ROLE_ABILITIES[campaign.character.archetypeId] ?? 'Combat Awareness';
    const isHeavyChrome = campaign.character.raceId === 'cp_cyborg';
    const cp: CyberpunkRedState = {
      roleAbilityName,
      roleAbilityRank: 4,
      humanity: isHeavyChrome ? 36 : 50,
      maxHumanity: 60,
      luck: 6,
      maxLuck: 6,
      armorSp: 11,
      maxArmorSp: 11,
      reputation: 1,
      cyberwareInstalled: isHeavyChrome
        ? ['Neural Link', 'Subdermal Armor', 'Kerenzikov']
        : ['Neural Link', 'Interface Plugs'],
      currentVnum: CYBERMUD_START_VNUM,
      visitedVnums: [CYBERMUD_START_VNUM],
    };
    campaign.cyberpunkState = cp;
  }

  if (campaign.genreId === 'superhero' && !campaign.superheroState) {
    const sh: SuperheroMnMState = {
      powerLevel: 10,
      powerPoints: 150,
      heroPoints: 1,
      bruises: 0,
      fatigued: false,
      complication: pickRandom(['Secret Identity', 'Responsibility', 'Enemy (SHADOW)', 'Doing Good']),
      activePowerStunt: null,
    };
    campaign.superheroState = sh;
  }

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
      currentVnum: DBZ_MUD_START_VNUM,
      visitedVnums: [DBZ_MUD_START_VNUM],
    };
    campaign.dbzState = dbz;
  }

  if (campaign.genreId === 'zoids' && !campaign.zoidsState) {
    const hasOrganoid =
      campaign.character.raceId === 'zd_ancient' ||
      campaign.character.archetypeId === 'zd_organoid';
    const hasIntegrated = campaign.character.subraceId === 'zd_tm_pck';
    const line = ZOIDS_CHASSIS_LINES[campaign.character.archetypeId] ?? ZOIDS_CHASSIS_LINES.zd_liger;
    const zoids: ZoidsZiState = {
      commissionRank: 'C',
      arenaWins: 0,
      totalWins: 0,
      pilotPoints: 0,
      royalCupFiles: 0,
      zoidName: line.stages[0],
      zoidEvolutionStage: 1,
      zoidPotential: line.potential,
      zoidArmorTier: line.armor,
      activeCas: 'Zero',
      systemFrozen: false,
      organoidType: hasOrganoid ? 'standard' : hasIntegrated ? 'integrated' : 'none',
      organoidLevel: 1,
      organoidBonded: hasOrganoid || hasIntegrated,
      organoidName: hasIntegrated
        ? 'Integrated Core AI'
        : pickRandom(['Zeke', 'Shadow', 'Ambient', 'Pulse', 'Specular']),
      organoidMerged: false,
      cpcCharge: 0,
      mudState: createInitialZoidsPlayerState(campaign.character.archetypeId),
    };
    campaign.zoidsState = zoids;
  }

  if (campaign.genreId === 'pokemon_mud' && !campaign.pokemonState) {
    campaign.pokemonState = createInitialPokemonState();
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
    damageBonus += 3 + z.organoidLevel;
    armorBonus += 2 + Math.floor(z.organoidLevel / 2);
  } else if (z.organoidType === 'integrated') {
    // Integrated Organoid: permanent +1/+3 combat instinct bonus
    damageBonus += 1;
    armorBonus += 2;
  }
  if (z.zoidEvolutionStage > 1) {
    damageBonus += (z.zoidEvolutionStage - 1) * 2;
    armorBonus += z.zoidEvolutionStage - 1;
  }
  if (z.systemFrozen) {
    damageBonus -= 3;
    armorBonus -= 2;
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

export function getCyberpunkCombatBonus(campaign: CampaignState): {
  damageBonus: number;
  armorBonus: number;
} {
  const cp = campaign.cyberpunkState;
  if (!cp) return { damageBonus: 0, armorBonus: 0 };
  const spBonus = Math.floor(cp.armorSp / 4); // SP 11 -> +2 armor mitigation
  const psychoPenalty = cp.humanity < 20 ? -2 : 0;
  return {
    damageBonus: Math.max(0, Math.floor((cp.roleAbilityRank - 4) / 2)),
    armorBonus: Math.max(0, spBonus + psychoPenalty),
  };
}

export function getSuperheroCombatBonus(campaign: CampaignState): {
  damageBonus: number;
  armorBonus: number;
} {
  const sh = campaign.superheroState;
  if (!sh) return { damageBonus: 0, armorBonus: 0 };
  const plBonus = Math.max(0, sh.powerLevel - 10);
  const stuntBonus = sh.activePowerStunt ? 3 : 0;
  const fatiguePen = sh.fatigued ? -2 : 0;
  const bruisePen = Math.min(4, sh.bruises);
  return {
    damageBonus: Math.max(0, plBonus + stuntBonus + fatiguePen),
    armorBonus: Math.max(-3, plBonus - bruisePen),
  };
}

export function onCombatVictoryModuleHook(campaign: CampaignState): string | null {
  if (campaign.genreId === 'dark_fantasy') {
    syncFantasyDndState(campaign);
    const f = campaign.fantasyState!;
    if (!f.inspiration) {
      f.inspiration = true;
      return `DMG Heroic Inspiration earned! (Tier ${f.tierOfPlay}: ${getDndTierName(f.tierOfPlay)}, Proficiency +${f.proficiencyBonus})`;
    }
    return `Encounter cleared (Tier ${f.tierOfPlay}: ${getDndTierName(f.tierOfPlay)}, Proficiency +${f.proficiencyBonus}).`;
  }

  if (campaign.genreId === 'cyberpunk' && campaign.cyberpunkState) {
    const cp = campaign.cyberpunkState;
    cp.roleAbilityRank = Math.min(10, 4 + Math.floor((campaign.character.level - 1) / 3));
    if (cp.reputation < 10 && Math.random() < 0.65) {
      cp.reputation += 1;
      return `Street Rep +1 (Rep ${cp.reputation}/10)! Word spreads across Night City (${cp.roleAbilityName} Rank ${cp.roleAbilityRank}, Armor SP ${cp.armorSp}/${cp.maxArmorSp}).`;
    }
    return `Firefight survived (${cp.roleAbilityName} Rank ${cp.roleAbilityRank}, Armor SP ${cp.armorSp}/${cp.maxArmorSp}).`;
  }

  if (campaign.genreId === 'superhero' && campaign.superheroState) {
    const sh = campaign.superheroState;
    sh.powerPoints += 2;
    const newPl = Math.min(15, 10 + Math.floor((sh.powerPoints - 150) / 15));
    const leveledPl = newPl > sh.powerLevel;
    sh.powerLevel = newPl;
    sh.heroPoints = Math.min(5, sh.heroPoints + 1);
    sh.activePowerStunt = null;
    return leveledPl
      ? `POWER LEVEL UP! You advance to **PL ${sh.powerLevel}** (${sh.powerPoints} PP) and earn **+1 Hero Point** (${sh.heroPoints} ready)!`
      : `Villain thwarted! Earned **+2 Power Points** (${sh.powerPoints} PP, PL ${sh.powerLevel}) and **+1 Hero Point** (${sh.heroPoints} ready)!`;
  }

  if (campaign.genreId === 'dbz_mud' && campaign.dbzState) {
    const boost = Math.round(campaign.dbzState.powerLevel * 0.14 + randInt(40, 120));
    campaign.dbzState.powerLevel += boost;
    const unlocks = checkDbzUnlocks(campaign);
    return `Battle Gains! Base Power Level +${boost.toLocaleString()} (Effective PL: ${getEffectiveDbzPowerLevel(campaign).toLocaleString()}).${unlocks.length ? ` ${unlocks.join(' ')}` : ''}`;
  }

  if (campaign.genreId === 'zoids' && campaign.zoidsState) {
    const z = campaign.zoidsState;
    const prize = ZBC_PRIZE_BY_CLASS[z.commissionRank];
    campaign.character.currency += prize;
    z.arenaWins += 1;
    z.totalWins += 1;
    z.pilotPoints += 10;
    z.organoidMerged = false;
    z.systemFrozen = false;

    if (z.commissionRank === 'C' && z.arenaWins >= 20) {
      z.commissionRank = 'B';
      z.arenaWins = 0;
      return `ZBC PROMOTION! Judge Android confirms 20 Class C wins — you advance to **Class B** (2,000 Credits/win, 30 wins to Class A)! (+${prize.toLocaleString()} Credits, +10 Pilot Points)`;
    }
    if (z.commissionRank === 'B' && z.arenaWins >= 30) {
      z.commissionRank = 'A';
      z.arenaWins = 0;
      return `ZBC PROMOTION! Judge Android confirms 30 Class B wins — you advance to **Class A** (3,000 Credits/win, eligible for **The Royal Cup**)! (+${prize.toLocaleString()} Credits, +10 Pilot Points)`;
    }
    if (z.commissionRank === 'A') {
      z.royalCupFiles = Math.min(5, z.royalCupFiles + 1);
      if (z.royalCupFiles >= 5) {
        z.commissionRank = 'S';
        z.arenaWins = 0;
        return `ROYAL CUP CHAMPION! You assembled all **5/5 File Pieces** and reached the finish line first — promoted to **ZBC Class S** (5,000 Credits/win)! (+${prize.toLocaleString()} Credits, +10 Pilot Points)`;
      }
      return `ZBC Class A Victory! Judge Android awards **+${prize.toLocaleString()} Credits**, **+10 Pilot Points** (${z.pilotPoints} total), and **Royal Cup File Piece ${z.royalCupFiles}/5**!`;
    }
    const target = z.commissionRank === 'C' ? '/20W' : z.commissionRank === 'B' ? '/30W' : 'W';
    return `ZBC Class ${z.commissionRank} Victory confirmed! **+${prize.toLocaleString()} Credits**, **+10 Pilot Points** (${z.pilotPoints} total, Record: ${z.arenaWins}${target}).`;
  }
  return null;
}

export function onCombatDefeatModuleHook(campaign: CampaignState): string | null {
  if (campaign.genreId === 'zoids' && campaign.zoidsState) {
    const z = campaign.zoidsState;
    z.arenaWins = Math.max(0, z.arenaWins - 1);
    z.organoidMerged = false;
    z.systemFrozen = false;
    return `ZBC Match Loss recorded (-1 win in Class ${z.commissionRank}; current wins: ${z.arenaWins}).`;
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
  roll: DiceRollResult | undefined,
  genre: GenrePack,
  _persona: GmPersona
): TurnMutation {
  seedGenreModuleState(campaign);
  const dbz = campaign.dbzState!;
  const lower = playerAction.toLowerCase();
  const loc = context.currentLocation;
  const isSuccess = !roll || roll.outcome === 'crit_success' || roll.outcome === 'success';
  const isPartial = roll?.outcome === 'partial';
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
 * Bespoke Offline Procedural Oracle for Zoids: Planet Zi
 * Faithful to Keith Foster's ZOIDS: The Role-Playing Game (1st Revision).
 */
export function runZoidsOracle(
  campaign: CampaignState,
  context: DynamicContextSlice,
  playerAction: string,
  roll: DiceRollResult | undefined,
  genre: GenrePack,
  _persona: GmPersona
): TurnMutation {
  seedGenreModuleState(campaign);
  const z = campaign.zoidsState!;
  const lower = playerAction.toLowerCase();
  const loc = context.currentLocation;
  const isSuccess = !roll || roll.outcome === 'crit_success' || roll.outcome === 'success';
  const isPartial = roll?.outcome === 'partial';
  const winTarget = z.commissionRank === 'C' ? '/20W' : z.commissionRank === 'B' ? '/30W' : 'W';
  const royalTag = z.commissionRank === 'A' ? ` | Royal Cup: ${z.royalCupFiles}/5 Files` : '';
  const freezeTag = z.systemFrozen ? ' | SYSTEM FROZEN' : '';
  const cockpitHeader = `[${loc.name} | ZBC Class ${z.commissionRank} (${z.arenaWins}${winTarget}, ${z.pilotPoints} Pts)${royalTag} | ${z.zoidName} (Stg ${z.zoidEvolutionStage}, Pot ${z.zoidPotential}) | CAS: ${z.activeCas}${freezeTag}]`;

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
      Zero: 'Balanced agile composite plating — optimal speed and cooling.',
      Schneider: 'Blazing orange melee kit — seven Laser Blades locked (+4 Melee DMG)!',
      Jager: 'Cobalt Mach-speed ion boosters (+2 DMG, +2 Evasion Armor)!',
      Panzer: 'Olive heavy artillery fortress — Hybrid Cannons & missile pods armed (+4 DMG, +4 Armor)!',
    };
    mutation.signatureDelta = targetCas === 'Panzer' ? 10 : -8;
    mutation.narrative = `${cockpitHeader}\n\nHover Cargo clamps hiss open and lock onto your ${z.zoidName}. Magnetic rails swap out your plating and bolt **CAS: ${targetCas}** straight onto the chassis.\n\n${casDesc[targetCas]}`;
  }
  // 2. ZBC SANCTIONED MATCH / ROYAL CUP
  else if (/(arena|commission|zbc|match|royal cup|challenge|fight|duel)/.test(lower)) {
    mutation.triggerCombat = true;
    mutation.signatureDelta = 8;
    const prize = ZBC_PRIZE_BY_CLASS[z.commissionRank];
    const cupLine =
      z.commissionRank === 'A'
        ? ` This is an official **Royal Cup** qualifier — victory awards **File Piece ${z.royalCupFiles + 1}/5** toward the finish line!`
        : '';
    mutation.narrative = `${cockpitHeader}\n\nA Zoid Battle Commission **Judge Capsule** drops from an orbiting Judge Satellite and unfolds into a hovering Judge Android above ${loc.name}!\n\n*"ZBC Class ${z.commissionRank} Sanctioned Match approved! Prize: ${prize.toLocaleString()} Credits. Reminder: Cockpits are a strict No-Target Zone. READY... FIGHT!"*${cupLine}`;
  }
  // 3. ZOID EVOLUTION (ENERGY COCOON)
  else if (/(evolve|evolution|cocoon)/.test(lower)) {
    const line = ZOIDS_CHASSIS_LINES[campaign.character.archetypeId] ?? ZOIDS_CHASSIS_LINES.zd_liger;
    const canStage2 = z.zoidEvolutionStage === 1 && (campaign.character.level >= 3 || (z.organoidBonded && z.organoidLevel >= 3));
    const canStage3 = z.zoidEvolutionStage === 2 && (campaign.character.level >= 9 || (z.organoidBonded && z.organoidLevel >= 5));
    if (canStage2 || canStage3) {
      const nextStage = (z.zoidEvolutionStage + 1) as 2 | 3;
      const oldName = z.zoidName;
      z.zoidEvolutionStage = nextStage;
      z.zoidName = line.stages[nextStage - 1];
      z.zoidPotential += 3;
      campaign.character.maxVitality += 10;
      campaign.character.vitality = campaign.character.maxVitality;
      mutation.xpGain = 85;
      mutation.newLore = {
        title: `Zoid Evolution: ${z.zoidName}`,
        category: 'artifact',
        content: `${oldName} formed an Energy Cocoon at ${loc.name} and emerged as Stage ${nextStage} ${z.zoidName} (Potential ${z.zoidPotential}).`,
      };
      mutation.narrative = `${cockpitHeader}\n\nYour ${oldName}’s Zoid Core flares blinding white and wraps the chassis in an impenetrable **Energy Cocoon**! When the shell cracks open, your Zoid steps forth evolved into **${z.zoidName}** (Stage ${nextStage}, Potential ${z.zoidPotential}, +10 Max Zoid HP)!`;
    } else if (z.zoidEvolutionStage >= 3) {
      mutation.narrative = `${cockpitHeader}\n\nYour **${z.zoidName}** has already reached maximum Evolution Stage 3 (Potential ${z.zoidPotential}).`;
    } else {
      mutation.narrative = `${cockpitHeader}\n\nYour ${z.zoidName}’s Zoid Core hums eagerly, but it isn’t ready to form an Energy Cocoon yet (reach Level ${z.zoidEvolutionStage === 1 ? 3 : 9} or train an Organoid to Level ${z.zoidEvolutionStage === 1 ? 3 : 5}).`;
    }
  }
  // 4. ORGANOID DISCOVERY, TRAINING, OR MERGE
  else if (/(organoid|merge|ruin|eve|core sync)/.test(lower)) {
    if (!z.organoidBonded) {
      if (isSuccess) {
        z.organoidBonded = true;
        z.organoidType = 'standard';
        z.organoidLevel = 1;
        z.organoidMerged = true;
        mutation.vitalityDelta = 15;
        mutation.energyDelta = 15;
        mutation.xpGain = 65;
        mutation.newLore = {
          title: `Organoid Bond: ${z.organoidName}`,
          category: 'secret',
          content: `Awakened a living Organoid named ${z.organoidName} (Lv.1) at ${loc.name}. Organoids cannot be bought in stores and bond only with chosen pilots.`,
        };
        mutation.narrative = `${cockpitHeader}\n\nInside a weathered chamber beneath ${loc.name}, a metallic capsule splits open. A small silver-blue **Organoid** leaps onto your ${z.zoidName}’s cockpit and flashes into liquid light — **${z.organoidName}** (Lv.1) has bonded with your Zoid Core!`;
      } else {
        mutation.narrative = `${cockpitHeader}\n\nYour Zoid Core resonates faintly with the buried Zoid Eve beneath ${loc.name}, but the signal fades before you locate an Organoid capsule.`;
      }
    } else if (/(train|level)/.test(lower) && z.organoidType === 'standard' && z.organoidLevel < 5) {
      if (isSuccess) {
        z.organoidLevel = (z.organoidLevel + 1) as 1 | 2 | 3 | 4 | 5;
        const lvPerks: Record<number, string> = {
          2: 'long-distance flight',
          3: 'chest-cavity pilot carry & Zoid Evolution catalyst',
          4: 'quadruple Zoid Core healing & Mobility overdrive',
          5: 'temporary instant combat evolution',
        };
        mutation.xpGain = 50;
        mutation.narrative = `${cockpitHeader}\n\nAfter intense drills at ${loc.name}, **${z.organoidName}** advances to **Organoid Level ${z.organoidLevel}** — unlocking ${lvPerks[z.organoidLevel]}!`;
      } else {
        mutation.narrative = `${cockpitHeader}\n\n**${z.organoidName}** tilts its head during drills, playful and stubborn — try another training session to raise its level.`;
      }
    } else if (z.organoidType === 'integrated') {
      mutation.energyDelta = 8;
      mutation.narrative = `${cockpitHeader}\n\nYour rare **Integrated Organoid** hums inside your ${z.zoidName}’s Zoid Core, permanently sharpening dodge reflexes and battlefield analysis (+1 DMG, +2 Armor).`;
    } else {
      z.organoidMerged = !z.organoidMerged;
      mutation.energyDelta = z.organoidMerged ? -5 : 8;
      mutation.vitalityDelta = z.organoidMerged ? 6 : 0;
      mutation.narrative = z.organoidMerged
        ? `${cockpitHeader}\n\n**${z.organoidName}, MERGE!** Your Lv.${z.organoidLevel} Organoid dissolves into cyan light and fuses straight into your ${z.zoidName}’s Zoid Core, boosting combat power and tripling core healing!`
        : `${cockpitHeader}\n\n**${z.organoidName}** disengages from the Zoid Core, hopping onto your cockpit console as heat levels stabilize.`;
    }
  }
  // 5. ZOID TOOL KIT REPAIR / CLEAR SYSTEM FREEZE / VENT HEAT
  else if (/(vent|coolant|repair|hangar|fix|tool kit|unfreeze)/.test(lower)) {
    const wasFrozen = z.systemFrozen;
    z.systemFrozen = false;
    mutation.vitalityDelta = 16;
    mutation.energyDelta = 12;
    mutation.signatureDelta = -25;
    z.cpcCharge = clamp(z.cpcCharge + 1, 0, 3);
    mutation.narrative = `${cockpitHeader}\n\nYou break out your **Zoid Tool Kit**, patch scorched armor plates, and vent white steam from the core radiators (+16 Zoid HP, +12 Core, -25 Heat${wasFrozen ? ', **System Freeze cleared!**' : ''}). Capacitor stands at **${z.cpcCharge}/3**.`;
  }
  // 6. SCOUT / SALVAGE / EXPLORE
  else if (/(scout|salvage|search|explore|inspect|radar)/.test(lower)) {
    if (isSuccess) {
      const newType = pickRandom(genre.discovery.locationTypes);
      const newName = `${pickRandom(genre.discovery.locationAdjectives)} ${newType.name}`;
      mutation.newLocations = [
        {
          name: newName,
          locationType: newType.name,
          description: `Tracked on long-range Zoid sensors beyond ${loc.name}.`,
          danger: randInt(newType.dangerRange[0], newType.dangerRange[1]),
          state: 'discovered',
        },
      ];
      const loot = pickRandom(genre.discovery.lootTemplates);
      mutation.newItemName = loot.name;
      mutation.narrative = `${cockpitHeader}\n\nYour ${z.zoidName}’s heat sensors sweep the horizon, marking **${newName}** on your map. Inside a wrecked transport nearby, you salvage **${loot.name}**!`;
    } else {
      mutation.triggerCombat = loc.danger >= 2 && Math.random() < 0.6;
      mutation.narrative = `${cockpitHeader}\n\n*SENSOR ALERT: HOSTILE ZOID SIGNATURE!*${mutation.triggerCombat ? ' A rival Zoid crests the ridge with weapons hot!' : ' Fresh tracks of a heavy Zoid patrol cut across the trail ahead.'}`;
    }
  }
  // 7. TALK / GENERAL
  else {
    const npc = context.presentNpcs[0];
    if (npc) {
      mutation.npcMemoryUpdates = [
        { npcName: npc.name, memory: `Spoke with Class ${z.commissionRank} pilot (${z.pilotPoints} Pilot Points) at ${loc.name}.`, dispositionDelta: isSuccess ? 12 : -4 },
      ];
      const gestures = [
        `${npc.name} (${npc.role}) sets down a wrench and gives you a straight answer.`,
        `${npc.name} (${npc.role}) lowers their voice as a transport hauler rolls past ${loc.name}.`,
        `${npc.name} (${npc.role}) glances up from the bay roster and catches your eye.`,
        `${npc.name} (${npc.role}) pauses beside a crate of spare actuators and nods toward you.`,
      ];
      mutation.narrative = `${cockpitHeader}\n\n${pickRandom(gestures)} "${pickRandom(genre.discovery.rumorTemplates)}"`;
      if (isSuccess) mutation.currencyDelta = randInt(80, 200);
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
          memory: `Admired your ${z.zoidName}.`,
        },
      ];
      mutation.narrative = `${cockpitHeader}\n\n**${fName}** (${role}) hails your cockpit frequency, checking your ${z.zoidName}’s ZBC Class ${z.commissionRank} transponder with keen interest.`;
    }
  }

  mutation.suggestedActions = [
    `Enter ZBC Class ${z.commissionRank} Sanctioned Match`,
    `Swap CAS Armor (current: ${z.activeCas})`,
    z.organoidBonded
      ? `${z.organoidMerged ? 'Disengage' : 'Activate'} Organoid Merge (${z.organoidName})`
      : 'Search ruins for an Organoid capsule',
    z.systemFrozen ? 'Use Zoid Tool Kit to clear System Freeze' : 'Field Repair & Vent Core Heat',
  ];
  return mutation;
}

/**
 * Bespoke Offline D&D 5e (PHB + DMG) Dungeon Master Oracle for Fantasy.
 */
export function runFantasyDndOracle(
  campaign: CampaignState,
  context: DynamicContextSlice,
  playerAction: string,
  roll: DiceRollResult | undefined,
  genre: GenrePack,
  _persona: GmPersona
): TurnMutation {
  syncFantasyDndState(campaign);
  const f = campaign.fantasyState!;
  const char = campaign.character;
  const lower = playerAction.toLowerCase();
  const loc = context.currentLocation;
  const isSuccess = !roll || roll.outcome === 'crit_success' || roll.outcome === 'success';
  const isPartial = roll?.outcome === 'partial';

  const mutation: TurnMutation = {
    narrative: '',
    suggestedActions: [],
    xpGain: isSuccess ? 30 : isPartial ? 18 : 10,
  };

  // 1. PHB SHORT REST (Spend Hit Die)
  if (/(short rest|catch breath|hit die|hit dice)/.test(lower)) {
    if (f.hitDiceRemaining > 0) {
      f.hitDiceRemaining -= 1;
      f.shortRestsTaken += 1;
      const conMod = Math.floor(((char.stats.grit ?? 10) - 10) / 2);
      const heal = Math.max(4, randInt(1, char.hitDie) + conMod + f.proficiencyBonus);
      mutation.vitalityDelta = heal;
      mutation.energyDelta = Math.max(6, Math.round(char.maxEnergy * 0.45));
      mutation.xpGain = 5;
      mutation.narrative = `You take a **Short Rest** at ${loc.name}, binding wounds and spending 1 Hit Die (d${char.hitDie}).\n\nYou recover **+${heal} Hit Points** and recharge Short-Rest focus (${f.hitDiceRemaining}/${char.level} Hit Dice remaining).`;
    } else {
      mutation.xpGain = 0;
      mutation.narrative = `You catch your breath at ${loc.name}, but you have **0 Hit Dice** remaining—take a **Long Rest** to recover your full strength and Hit Dice.`;
    }
  }
  // 2. PHB LONG REST (Full HP, Spell Slots, Half Hit Dice)
  else if (/(long rest|make camp|sleep|inn room)/.test(lower)) {
    f.longRestsTaken += 1;
    f.hitDiceRemaining = Math.min(char.level, f.hitDiceRemaining + Math.max(1, Math.floor(char.level / 2)));
    mutation.vitalityDelta = 999;
    mutation.energyDelta = 999;
    mutation.xpGain = 10;
    mutation.narrative = `You settle in for a full **Long Rest** at ${loc.name}. By dawn, your **Hit Points** and **Spell Slots / Focus** are completely restored, and you recover Hit Dice (${f.hitDiceRemaining}/${char.level} ready).`;
  }
  // 3. DMG HEROIC INSPIRATION
  else if (/(inspiration|heroic surge)/.test(lower)) {
    if (f.inspiration) {
      f.inspiration = false;
      mutation.energyDelta = 10;
      mutation.signatureDelta = 15;
      mutation.xpGain = 35;
      mutation.narrative = `You spend your **Heroic Inspiration**! Your resolve sharpens (+10 Focus, Advantage momentum) as you size up ${loc.name} with clear eyes.`;
    } else {
      mutation.narrative = `You don’t currently hold **Heroic Inspiration**—earn it by overcoming encounters or rolling a critical success on bold deeds.`;
    }
  }
  // 4. EXPLORATION / DUNGEON SEARCH / LOOT (DMG Pillar 1)
  else if (/(search|inspect|investigate|explore|loot|chest|secret|track|scout)/.test(lower)) {
    if (isSuccess) {
      const loot = pickRandom(genre.discovery.lootTemplates);
      mutation.newItemName = loot.name;
      mutation.currencyDelta = randInt(15, 45) * f.tierOfPlay;
      if (roll?.outcome === 'crit_success') f.inspiration = true;
      if (Math.random() < 0.45) {
        const newType = pickRandom(genre.discovery.locationTypes);
        const newName = `${pickRandom(genre.discovery.locationAdjectives)} ${newType.name}`;
        mutation.newLocations = [
          {
            name: newName,
            locationType: newType.name,
            description: `Charted while exploring beyond ${loc.name}.`,
            danger: randInt(newType.dangerRange[0], newType.dangerRange[1]),
            state: 'discovered',
          },
        ];
        mutation.narrative = `Your keen search of ${loc.name} pays off! You uncover **${loot.name}** along with **${mutation.currencyDelta} Gold Pieces**, and spot a weathered trail leading toward **${newName}**.`;
      } else {
        mutation.narrative = `You carefully examine ${loc.name}, checking loose flagstones and shadowed alcoves. Hidden inside an ironbound satchel you recover **${loot.name}** and **${mutation.currencyDelta} Gold Pieces**!`;
      }
    } else {
      mutation.triggerCombat = loc.danger >= 2 && Math.random() < 0.6;
      mutation.narrative = mutation.triggerCombat
        ? `As you probe the shadows of ${loc.name}, a tripwire snaps—hostile monsters lunge out to ambush you! Roll for Initiative!`
        : `You scour ${loc.name} carefully, finding fresh tracks and signs of recent passage, though nothing of value sits in the open.`;
    }
  }
  // 5. COMBAT / CHALLENGE (DMG Pillar 3)
  else if (/(attack|fight|ambush|charge|clear|hunt|battle)/.test(lower)) {
    mutation.triggerCombat = true;
    mutation.narrative = `Steel rings clear of its scabbard at ${loc.name}! Roll for Initiative—your foes move to engage!`;
  }
  // 6. SOCIAL INTERACTION (DMG Pillar 2)
  else {
    const npc = context.presentNpcs[0];
    if (npc) {
      mutation.npcMemoryUpdates = [
        { npcName: npc.name, memory: `Spoke with Lv.${char.level} ${char.archetypeName} at ${loc.name}.`, dispositionDelta: isSuccess ? 12 : -4 },
      ];
      mutation.narrative = `${npc.name} (${npc.role}) listens closely and leans in. "${pickRandom(genre.discovery.rumorTemplates)}"`;
      if (isSuccess) mutation.currencyDelta = randInt(10, 30);
    } else {
      const fName = `${pickRandom(genre.discovery.npcFirstNames)} ${pickRandom(genre.discovery.npcLastNames)}`;
      const role = pickRandom(genre.discovery.npcRoles);
      mutation.newNpcs = [
        {
          name: fName,
          role,
          personality: `Seasoned ${role.toLowerCase()} who ${pickRandom(genre.discovery.npcQuirks)}.`,
          appearance: `Travel-worn cloak and sturdy boots at ${loc.name}.`,
          disposition: 10,
          memory: `Met you at ${loc.name}.`,
        },
      ];
      mutation.narrative = `A ${role.toLowerCase()} named **${fName}** steps out along the path at ${loc.name}, nodding toward your gear and asking what brings a Tier ${f.tierOfPlay} adventurer this way.`;
    }
  }

  mutation.suggestedActions = [
    'Search the area for clues, traps, and treasure',
    context.presentNpcs[0] ? `Talk to ${context.presentNpcs[0].name} about local leads` : 'Scout the trail ahead',
    f.hitDiceRemaining > 0 ? `Take a Short Rest (${f.hitDiceRemaining}/${char.level} Hit Dice)` : 'Take a Long Rest to recover',
    'Draw steel and sweep the area for monsters',
  ];
  return mutation;
}

/**
 * Bespoke Offline Cyberpunk RED (Time of the Red, 2045 Night City) Oracle.
 */
export function runCyberpunkRedOracle(
  campaign: CampaignState,
  context: DynamicContextSlice,
  playerAction: string,
  roll: DiceRollResult | undefined,
  genre: GenrePack,
  _persona: GmPersona
): TurnMutation {
  seedGenreModuleState(campaign);
  const cp = campaign.cyberpunkState!;
  const lower = playerAction.toLowerCase();
  const loc = context.currentLocation;
  const isSuccess = !roll || roll.outcome === 'crit_success' || roll.outcome === 'success';
  const isPartial = roll?.outcome === 'partial';
  const psychoTag = cp.humanity < 20 ? ' | CYBERPSYCHOSIS RISK' : '';
  const hudHeader = `[${loc.name} | ${cp.roleAbilityName} Rk.${cp.roleAbilityRank} | SP ${cp.armorSp}/${cp.maxArmorSp} | HUM ${cp.humanity}/${cp.maxHumanity} | LUCK ${cp.luck}/${cp.maxLuck}${psychoTag}]`;

  const mutation: TurnMutation = {
    narrative: '',
    suggestedActions: [],
    xpGain: isSuccess ? 30 : isPartial ? 18 : 10,
  };

  // 1. SPEND RED LUCK POOL
  if (/(spend.*luck|use.*luck|push.*luck)/.test(lower)) {
    if (cp.luck > 0) {
      cp.luck -= 1;
      mutation.energyDelta = 10;
      mutation.signatureDelta = -5;
      mutation.xpGain = 25;
      mutation.narrative = `${hudHeader}\n\nYou burn **1 Luck Point** (${cp.luck}/${cp.maxLuck} left), catching a clean break in the neon chaos of ${loc.name} (+10 Focus, -5 Street Heat).`;
    } else {
      mutation.narrative = `${hudHeader}\n\nYour **Luck Pool** is empty (0/${cp.maxLuck})—hit a clinic or catch some sleep to recharge your edge.`;
    }
  }
  // 2. RIPPERDOC / TECH ARMOR REPAIR & HUMANITY THERAPY
  else if (/(ripper|therapy|repair|patch armor|speedheal|clinic|rest)/.test(lower)) {
    const repairedSp = cp.maxArmorSp - cp.armorSp;
    cp.armorSp = cp.maxArmorSp;
    const humGain = Math.min(cp.maxHumanity - cp.humanity, 8);
    cp.humanity += humGain;
    cp.luck = cp.maxLuck;
    mutation.vitalityDelta = 22;
    mutation.energyDelta = 16;
    mutation.signatureDelta = -12;
    mutation.xpGain = 15;
    mutation.narrative = `${hudHeader}\n\nA steady-handed Tech patches your Armorjack back to **SP ${cp.armorSp}/${cp.maxArmorSp}**${repairedSp > 0 ? ` (+${repairedSp} SP restored)` : ''} while a quick session of Medtech Speedheal and Therapy steadies your nerves (+22 HP${humGain > 0 ? `, +${humGain} Humanity` : ''}, Luck Pool refilled).`;
  }
  // 3. LOCAL NET ARCHITECTURE DIVE
  else if (/(net|jack in|hack|access point|cyberdeck|interface|ice)/.test(lower)) {
    if (isSuccess) {
      const eb = randInt(120, 320);
      mutation.currencyDelta = eb;
      mutation.energyDelta = -4;
      mutation.xpGain = 45;
      const loot = pickRandom(genre.discovery.lootTemplates);
      mutation.newItemName = loot.name;
      mutation.narrative = `${hudHeader}\n\nYour Virtuality Goggles flare neon red as you jack into a local **NET Architecture** at ${loc.name}. Running Pathfinder and Backdoor past dormant Black ICE, you siphon **${eb} Eurobucks** from a corporate File Node and unlock a cache holding **${loot.name}**!`;
    } else {
      mutation.vitalityDelta = -6;
      mutation.signatureDelta = 10;
      mutation.triggerCombat = loc.danger >= 2 && Math.random() < 0.65;
      mutation.narrative = `${hudHeader}\n\n*ALARM: BLACK ICE TRIGGERED!* A corporate **Hellhound** snaps at your neural link (-6 HP, +10 Street Heat)!${mutation.triggerCombat ? ' Security locks down the room—get ready to fight!' : ' You jack out hard before it fries your deck.'}`;
    }
  }
  // 4. NIGHT MARKET / FIXER HUSTLE
  else if (/(night market|hustle|fixer|gear|buy|salvage|search|scout)/.test(lower)) {
    if (isSuccess) {
      const loot = pickRandom(genre.discovery.lootTemplates);
      mutation.newItemName = loot.name;
      mutation.currencyDelta = randInt(80, 220);
      mutation.narrative = `${hudHeader}\n\nWorking your Fixer contacts at ${loc.name}, you score **${loot.name}** and pocket **${mutation.currencyDelta} Eurobucks** off a clean Time-of-the-Red scarcity flip.`;
    } else {
      mutation.triggerCombat = loc.danger >= 2 && Math.random() < 0.55;
      mutation.narrative = `${hudHeader}\n\nWord of your hustle draws unwanted eyes at ${loc.name}.${mutation.triggerCombat ? ' Chromed-up boosters step out from the alley with iron drawn!' : ' The stalls pack up fast before Militech drones sweep the block.'}`;
    }
  }
  // 5. COMBAT / FACEDOWN
  else if (/(fight|shoot|attack|ambush|raid|facedown|brawl)/.test(lower)) {
    mutation.triggerCombat = true;
    mutation.signatureDelta = 8;
    mutation.narrative = `${hudHeader}\n\nSafety clicks off under the crimson neon of ${loc.name}! Roll Initiative—hostiles open fire!`;
  }
  // 6. TALK / GENERAL
  else {
    const npc = context.presentNpcs[0];
    if (npc) {
      mutation.npcMemoryUpdates = [
        { npcName: npc.name, memory: `Cut a deal with Rep ${cp.reputation} edgerunner at ${loc.name}.`, dispositionDelta: isSuccess ? 12 : -4 },
      ];
      mutation.narrative = `${hudHeader}\n\n${npc.name} (${npc.role}) taps their Agent and lowers their voice. "${pickRandom(genre.discovery.rumorTemplates)}"`;
      if (isSuccess) mutation.currencyDelta = randInt(60, 160);
    } else {
      const fName = `${pickRandom(genre.discovery.npcFirstNames)} ${pickRandom(genre.discovery.npcLastNames)}`;
      const role = pickRandom(genre.discovery.npcRoles);
      mutation.newNpcs = [
        {
          name: fName,
          role,
          personality: `Streetwise ${role.toLowerCase()} who ${pickRandom(genre.discovery.npcQuirks)}.`,
          appearance: `Scuffed Light Armorjack and glowing Agent at ${loc.name}.`,
          disposition: 10,
          memory: `Spotted you in ${loc.name}.`,
        },
      ];
      mutation.narrative = `${hudHeader}\n\nA ${role.toLowerCase()} named **${fName}** steps out of the steam at ${loc.name}, sizing up your chrome and asking if you’re looking for Eurobucks.`;
    }
  }

  mutation.suggestedActions = [
    'Hit the Night Market / work Fixer contacts for gear',
    'Jack into a local NET Architecture Access Point',
    cp.armorSp < cp.maxArmorSp ? `Patch ablated Armorjack (SP ${cp.armorSp}/${cp.maxArmorSp}) & Therapy` : 'Visit Ripperdoc / Tech for tune-up & Therapy',
    cp.luck > 0 ? `Spend 1 Luck Point (${cp.luck}/${cp.maxLuck} ready)` : 'Sweep the block for booster gangs',
  ];
  return mutation;
}

/**
 * Bespoke Offline Mutants & Masterminds 3e (Hero's Handbook) Oracle.
 */
export function runSuperheroMnMOracle(
  campaign: CampaignState,
  context: DynamicContextSlice,
  playerAction: string,
  roll: DiceRollResult | undefined,
  genre: GenrePack,
  _persona: GmPersona
): TurnMutation {
  seedGenreModuleState(campaign);
  const sh = campaign.superheroState!;
  const lower = playerAction.toLowerCase();
  const loc = context.currentLocation;
  const isSuccess = !roll || roll.outcome === 'crit_success' || roll.outcome === 'success';
  const isPartial = roll?.outcome === 'partial';
  const statusTag = `${sh.fatigued ? ' | FATIGUED' : ''}${sh.bruises > 0 ? ` | Bruises: -${sh.bruises}` : ''}`;
  const hudHeader = `[${loc.name} | PL ${sh.powerLevel} (${sh.powerPoints} PP) | ★ Hero Pts: ${sh.heroPoints}${statusTag}]`;

  const mutation: TurnMutation = {
    narrative: '',
    suggestedActions: [],
    xpGain: isSuccess ? 30 : isPartial ? 18 : 10,
  };

  // 1. SPEND HERO POINT (Recover / Edit Scene / Clear Fatigue & Bruises)
  if (/(hero point|spend hero|edit scene|heroic surge)/.test(lower)) {
    if (sh.heroPoints > 0) {
      sh.heroPoints -= 1;
      sh.fatigued = false;
      sh.bruises = 0;
      mutation.vitalityDelta = 24;
      mutation.energyDelta = 16;
      mutation.signatureDelta = 10;
      mutation.xpGain = 35;
      mutation.narrative = `${hudHeader}\n\nYou spend **1 Hero Point** (${sh.heroPoints} left) in true four-color style! Fatigue and Toughness Bruises vanish, Public Trust rises (+10), and you seize control of the scene at ${loc.name}!`;
    } else {
      mutation.narrative = `${hudHeader}\n\nYou have **0 Hero Points** right now—thwart supervillains or lean into your **${sh.complication}** Complication to earn more!`;
    }
  }
  // 2. EXTRA EFFORT / POWER STUNT
  else if (/(extra effort|power stunt|overdrive|push power)/.test(lower)) {
    sh.fatigued = true;
    sh.activePowerStunt = `PL ${sh.powerLevel + 1} Power Stunt`;
    mutation.energyDelta = 12;
    mutation.signatureDelta = 8;
    mutation.xpGain = 40;
    mutation.narrative = `${hudHeader}\n\nYou push beyond your Power Level limits using **Extra Effort**! You improvise a blazing **${sh.activePowerStunt}** (+3 combat Damage until the next encounter resolves)—leaving you **Fatigued** until you Recover or spend a Hero Point.`;
  }
  // 3. RECOVER ACTION (Clear Fatigue & Bruises)
  else if (/(recover|catch breath|rest|med-gel|freedom hall)/.test(lower)) {
    sh.fatigued = false;
    sh.bruises = 0;
    mutation.vitalityDelta = 22;
    mutation.energyDelta = 18;
    mutation.xpGain = 10;
    mutation.narrative = `${hudHeader}\n\nYou take a **Recover** action at ${loc.name}, shaking off Fatigue and clearing all Toughness Bruises (+22 Toughness, +18 Power Reserve).`;
  }
  // 4. PATROL / CRIME COMPUTER SCAN / INVESTIGATE
  else if (/(patrol|scan|crime computer|investigate|search|inspect|clue)/.test(lower)) {
    if (isSuccess) {
      const loot = pickRandom(genre.discovery.lootTemplates);
      mutation.newItemName = loot.name;
      mutation.signatureDelta = 6;
      mutation.narrative = `${hudHeader}\n\nYour sensors and heroic instincts sweep ${loc.name}. You secure **${loot.name}** from a villain stash and boost Freedom City Public Trust (+6).`;
    } else {
      sh.heroPoints = Math.min(5, sh.heroPoints + 1);
      mutation.triggerCombat = loc.danger >= 2 && Math.random() < 0.65;
      mutation.narrative = `${hudHeader}\n\n*COMPLICATION (${sh.complication})!* A sudden twist complicates your patrol—you earn **+1 Hero Point** (${sh.heroPoints} total)!${mutation.triggerCombat ? ' Costumed hostiles drop in to ambush you!' : ' You have to move fast before reporters arrive.'}`;
    }
  }
  // 5. SUPERHERO COMBAT / INTERVENE
  else if (/(stop|fight|attack|ambush|intervene|launch|confront|battle)/.test(lower)) {
    mutation.triggerCombat = true;
    mutation.signatureDelta = 5;
    mutation.narrative = `${hudHeader}\n\nYou drop into the middle of the crisis at ${loc.name} as civilians scatter to safety! Villains spin around with weapons hot—Roll for Initiative!`;
  }
  // 6. SOCIAL / PRESS / AEGIS
  else {
    const npc = context.presentNpcs[0];
    if (npc) {
      mutation.npcMemoryUpdates = [
        { npcName: npc.name, memory: `Spoke with PL ${sh.powerLevel} hero at ${loc.name}.`, dispositionDelta: isSuccess ? 12 : -4 },
      ];
      mutation.narrative = `${hudHeader}\n\n${npc.name} (${npc.role}) lowers their voice over the sirens. "${pickRandom(genre.discovery.rumorTemplates)}"`;
      if (isSuccess) mutation.signatureDelta = 6;
    } else {
      const fName = `${pickRandom(genre.discovery.npcFirstNames)} ${pickRandom(genre.discovery.npcLastNames)}`;
      const role = pickRandom(genre.discovery.npcRoles);
      mutation.newNpcs = [
        {
          name: fName,
          role,
          personality: `Dedicated ${role.toLowerCase()} who ${pickRandom(genre.discovery.npcQuirks)}.`,
          appearance: `Standing alert at ${loc.name}.`,
          disposition: 10,
          memory: `Met you on patrol in Freedom City.`,
        },
      ];
      mutation.narrative = `${hudHeader}\n\n**${fName}** (${role}) waves you down at ${loc.name}, urgently sharing a fresh lead on SHADOW and Crime League activity.`;
    }
  }

  mutation.suggestedActions = [
    'Patrol / Scan Crime Computer for villain activity',
    'Intervene and confront costumed hostiles',
    sh.heroPoints > 0 ? `Spend 1 Hero Point (${sh.heroPoints} ready)` : 'Use Extra Effort for a Power Stunt',
    sh.fatigued || sh.bruises > 0 ? 'Take a Recover action (clear Fatigue & Bruises)' : 'Check in with AEGIS or the Daily Herald',
  ];
  return mutation;
}
