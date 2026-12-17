import {
  CampaignState,
  DiscoveryState,
  DynamicContextSlice,
  GenrePack,
  GmPersonaId,
  LoreEntry,
  PlayerCharacter,
  WorldClock,
  WorldFaction,
  WorldLocation,
  WorldNpc,
  WorldQuest,
} from '../types/game';
import { clamp, makeId, pickRandom, randInt } from '../utils/id';
import { getClassById, getRaceById, getSubraceById } from './characterCatalog';
import { getXpToNextLevel } from './progression';
import { seedGenreModuleState } from './genreModules';

/**
 * Generates non-overlapping map coordinates near a parent node within [12, 88].
 */
function pickMapCoords(existing: WorldLocation[], anchor?: WorldLocation): { x: number; y: number } {
  for (let attempt = 0; attempt < 40; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = randInt(18, 30);
    const cx = anchor ? anchor.x + Math.cos(angle) * dist : randInt(25, 75);
    const cy = anchor ? anchor.y + Math.sin(angle) * dist : randInt(25, 75);
    const x = Math.round(clamp(cx, 12, 88));
    const y = Math.round(clamp(cy, 12, 88));
    const tooClose = existing.some((loc) => Math.hypot(loc.x - x, loc.y - y) < 15);
    if (!tooClose) return { x, y };
  }
  return { x: randInt(14, 86), y: randInt(14, 86) };
}

export function buildCharacterFromArchetype(
  name: string,
  genre: GenrePack,
  classId: string,
  backstory: string,
  customStats?: Record<string, number>,
  options?: {
    raceId?: string;
    subraceId?: string;
    customRaceName?: string;
    alignment?: string;
  }
): PlayerCharacter {
  const cls = getClassById(genre.id, classId);
  const race = getRaceById(genre.id, options?.raceId ?? '');
  const subrace = getSubraceById(genre.id, race.id, options?.subraceId);

  const stats: Record<string, number> = {};
  for (const s of genre.stats) {
    if (customStats && typeof customStats[s.key] === 'number') {
      stats[s.key] = customStats[s.key];
    } else {
      stats[s.key] =
        10 +
        (cls.statModifiers[s.key] ?? 0) +
        (race.statBonuses[s.key] ?? 0) +
        (subrace?.statBonuses[s.key] ?? 0);
    }
  }

  const signatureResource = genre.resources.find((r) => r.key === 'signature');
  const startSignature = signatureResource?.invertedDanger ? 0 : 50;
  const maxVitality =
    28 + cls.hitDie * 2 + (race.bonusVitality ?? 0) + (subrace?.bonusVitality ?? 0);
  const maxEnergy =
    (cls.hitDie === 6 ? 36 : cls.hitDie === 8 ? 30 : 26) +
    (race.bonusEnergy ?? 0) +
    (subrace?.bonusEnergy ?? 0);

  const combinedTraits = [...race.traits, ...(subrace?.trait ? [subrace.trait] : [])];
  const displayRace = options?.customRaceName?.trim() || race.name;

  return {
    name: name.trim() || 'Wanderer',
    raceId: race.id,
    raceName: displayRace,
    subraceId: subrace?.id,
    subraceName: subrace?.name,
    racialTraits: combinedTraits,
    archetypeId: cls.id,
    archetypeName: cls.name,
    hitDie: cls.hitDie,
    alignment: options?.alignment || 'True Neutral',
    backstory:
      backstory.trim() ||
      `${displayRace}${subrace ? ` (${subrace.name})` : ''} ${cls.name}. ${cls.description}`,
    level: 1,
    xp: 0,
    xpToNext: getXpToNextLevel(1), // 300 XP to reach Level 2 (D&D 5e curve)
    unspentStatPoints: 0,
    pendingSubclassChoice: false,
    unlockedFeatures: cls.features.filter((f) => f.level === 1),
    stats,
    vitality: maxVitality,
    maxVitality,
    energy: maxEnergy,
    maxEnergy,
    signature: startSignature,
    maxSignature: 100,
    currency: cls.startingCurrency,
    perks: [...cls.startingPerks],
    statusEffects: [],
    inventory: cls.startingItems.map((it) => ({
      ...it,
      id: makeId('item'),
    })),
  };
}

export function discoverNewLocation(
  locations: WorldLocation[],
  genre: GenrePack,
  fromLocationId: string,
  turn: number,
  opts?: {
    name?: string;
    locationType?: string;
    description?: string;
    danger?: number;
    state?: DiscoveryState;
    tags?: string[];
    secret?: string;
  }
): WorldLocation {
  const anchor = locations.find((l) => l.id === fromLocationId);
  const typeObj = pickRandom(genre.discovery.locationTypes);
  const adj = pickRandom(genre.discovery.locationAdjectives);
  const region =
    anchor?.region || `${pickRandom(genre.discovery.regionPrefixes)} ${pickRandom(genre.discovery.regionNouns)}`;

  const locName = opts?.name || `${adj} ${typeObj.name}`;
  const coords = pickMapCoords(locations, anchor);
  const danger = clamp(opts?.danger ?? randInt(typeObj.dangerRange[0], typeObj.dangerRange[1]), 1, 5);
  const secret =
    opts?.secret ||
    `A hidden cache or covert passage linked to ${pickRandom(genre.discovery.factionNames).name}.`;

  const newLoc: WorldLocation = {
    id: makeId('loc'),
    name: locName,
    region,
    locationType: opts?.locationType || typeObj.name,
    description:
      opts?.description ||
      `An uncharted ${typeObj.name.toLowerCase()} in ${region}, carrying signs of recent activity and latent danger.`,
    x: coords.x,
    y: coords.y,
    danger,
    state: opts?.state ?? 'rumored',
    connectedIds: anchor ? [anchor.id] : [],
    tags: opts?.tags && opts.tags.length > 0 ? opts.tags : [...typeObj.tags],
    secrets: [secret],
    discoveredSecrets: [],
    visitCount: opts?.state === 'explored' ? 1 : 0,
    discoveredAtTurn: turn,
  };

  if (anchor && !anchor.connectedIds.includes(newLoc.id)) {
    anchor.connectedIds.push(newLoc.id);
  }
  return newLoc;
}

export function discoverNewNpc(
  genre: GenrePack,
  locationId: string,
  factions: WorldFaction[],
  turn: number,
  opts?: {
    name?: string;
    role?: string;
    personality?: string;
    appearance?: string;
    disposition?: number;
    memory?: string;
  }
): WorldNpc {
  const first = pickRandom(genre.discovery.npcFirstNames);
  const last = pickRandom(genre.discovery.npcLastNames);
  const role = opts?.role || pickRandom(genre.discovery.npcRoles);
  const quirk = pickRandom(genre.discovery.npcQuirks);
  const faction = factions.length > 0 && Math.random() < 0.7 ? pickRandom(factions) : undefined;

  return {
    id: makeId('npc'),
    name: opts?.name || `${first} ${last}`,
    role,
    factionId: faction?.id,
    locationId,
    personality: opts?.personality || `Wary ${role.toLowerCase()} who ${quirk}.`,
    appearance: opts?.appearance || `Weathered ${role.toLowerCase()} bearing the marks of ${genre.name.toLowerCase()} survival.`,
    disposition: clamp(opts?.disposition ?? randInt(-10, 20), -100, 100),
    status: 'alive',
    memories: opts?.memory
      ? [{ turn, summary: opts.memory, sentiment: 'neutral' }]
      : [{ turn, summary: 'First crossed paths with you.', sentiment: 'neutral' }],
    discoveredAtTurn: turn,
  };
}

export function seedInitialCampaign(params: {
  title: string;
  genre: GenrePack;
  gmPersonaId: GmPersonaId;
  character: PlayerCharacter;
  customGenreConfig?: CampaignState['customGenreConfig'];
}): CampaignState {
  const { title, genre, gmPersonaId, character, customGenreConfig } = params;
  const now = Date.now();
  const regionName = `${pickRandom(genre.discovery.regionPrefixes)} ${pickRandom(genre.discovery.regionNouns)}`;
  const hubType = genre.discovery.locationTypes[0];

  const startLoc: WorldLocation = {
    id: makeId('loc'),
    name: `${pickRandom(genre.discovery.locationAdjectives)} ${hubType.name}`,
    region: regionName,
    locationType: hubType.name,
    description: genre.openingHook,
    x: 50,
    y: 50,
    danger: 1,
    state: 'explored',
    connectedIds: [],
    tags: [...hubType.tags, 'starting_hub'],
    secrets: ['A hidden backroom ledger listing local debts and secret passages.'],
    discoveredSecrets: [],
    visitCount: 1,
    discoveredAtTurn: 1,
  };

  const locations: WorldLocation[] = [startLoc];

  // Seed 3 dynamically rumored/discovered connected nodes around the hub
  const locA = discoverNewLocation(locations, genre, startLoc.id, 1, { state: 'discovered' });
  locations.push(locA);
  const locB = discoverNewLocation(locations, genre, startLoc.id, 1, { state: 'rumored' });
  locations.push(locB);
  const locC = discoverNewLocation(locations, genre, startLoc.id, 1, { state: 'rumored' });
  locations.push(locC);

  // Seed factions
  const factions: WorldFaction[] = genre.discovery.factionNames.slice(0, 3).map((f) => ({
    id: makeId('fac'),
    name: f.name,
    ethos: f.ethos,
    reputation: 0,
    influence: randInt(4, 8),
    discoveredAtTurn: 1,
  }));

  // Seed 2 initial NPCs at the starting hub
  const npc1 = discoverNewNpc(genre, startLoc.id, factions, 1, {
    disposition: 10,
    memory: 'Watched you walk in looking like trouble.',
  });
  const npc2 = discoverNewNpc(genre, startLoc.id, factions, 1, {
    disposition: -5,
    memory: 'Quietly sized up your gear from across the room.',
  });

  // Seed 1 initial quest tied to locA
  const startQuest: WorldQuest = {
    id: makeId('qst'),
    title: `Echoes at ${locA.name}`,
    giverNpcId: npc1.id,
    locationId: locA.id,
    description: `${npc1.name} hinted that answers—and profit—wait at ${locA.name}, though ${factions[0]?.name || 'rivals'} are already moving in.`,
    status: 'active',
    objectives: [
      { id: makeId('obj'), text: `Travel to ${locA.name}`, completed: false },
      { id: makeId('obj'), text: `Uncover what is hidden at ${locA.name}`, completed: false },
    ],
    rewardXp: 80,
    rewardCurrency: Math.max(35, Math.round(character.currency * 0.6)),
    discoveredAtTurn: 1,
  };

  // Seed 1 ticking World Clock
  const clockTpl = pickRandom(genre.discovery.clockTemplates);
  const startClock: WorldClock = {
    id: makeId('clk'),
    name: clockTpl.name,
    filled: 1,
    segments: clockTpl.segments,
    consequence: clockTpl.consequence,
    triggered: false,
    discoveredAtTurn: 1,
  };

  // Seed initial lore & rumor
  const lore: LoreEntry[] = [
    {
      id: makeId('lor'),
      title: `Chronicle of ${regionName}`,
      category: 'history',
      content: pickRandom(genre.discovery.loreTemplates),
      tags: [regionName.toLowerCase(), genre.id],
      discoveredAtTurn: 1,
    },
    {
      id: makeId('lor'),
      title: 'Word on the Street',
      category: 'rumor',
      content: pickRandom(genre.discovery.rumorTemplates),
      tags: ['rumor', startLoc.name.toLowerCase()],
      discoveredAtTurn: 1,
    },
  ];

  const introText = `${genre.openingHook}\n\nNearby, ${npc1.name} (${npc1.role}) eyes you closely, while ${npc2.name} (${npc2.role}) lingers near the shadows. Word already points toward ${locA.name} and rumors of ${locB.name}.`;

  const seeded: CampaignState = {
    id: makeId('cmp'),
    title: title.trim() || `${genre.name}: ${regionName}`,
    genreId: genre.id,
    customGenreConfig,
    gmPersonaId,
    turn: 1,
    day: 1,
    timeOfDay: 'Dusk',
    currentLocationId: startLoc.id,
    character,
    locations,
    npcs: [npc1, npc2],
    factions,
    quests: [startQuest],
    clocks: [startClock],
    lore,
    chronicle: [
      {
        id: makeId('chr'),
        turn: 1,
        day: 1,
        role: 'gm',
        text: introText,
        badges: [
          { type: 'location', label: `Explored: ${startLoc.name}` },
          { type: 'npc', label: `Met: ${npc1.name}` },
          { type: 'quest', label: `Quest: ${startQuest.title}` },
          { type: 'clock', label: `Clock: ${startClock.name} (1/${startClock.segments})` },
        ],
        suggestedActions: [
          `Talk to ${npc1.name} about the rumors`,
          `Inspect ${startLoc.name} for hidden clues`,
          `Head out toward ${locA.name}`,
          `Check what ${npc2.name} is hiding`,
        ],
        timestamp: now,
      },
    ],
    rollingSummary: `${character.name} (${character.archetypeName}) arrived at ${startLoc.name} in ${regionName}.`,
    activeCombat: null,
    createdAt: now,
    updatedAt: now,
  };

  seedGenreModuleState(seeded);
  return seeded;
}

/**
 * Dynamic Context Discovery:
 * Scores and retrieves ONLY the most relevant slice of world state for the current scene
 * and player action, keeping prompts tight and coherent for both 3B local models and cloud LLMs.
 */
export function retrieveDynamicContext(
  campaign: CampaignState,
  playerAction: string
): DynamicContextSlice {
  const lower = playerAction.toLowerCase();
  const tokens = lower.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);

  const currentLocation =
    campaign.locations.find((l) => l.id === campaign.currentLocationId) ?? campaign.locations[0];

  const connectedLocations = campaign.locations.filter((l) =>
    currentLocation.connectedIds.includes(l.id)
  );

  const presentNpcs = campaign.npcs.filter(
    (n) => n.locationId === currentLocation.id && n.status !== 'dead'
  );

  const relevantNpcs = campaign.npcs
    .filter((n) => n.locationId !== currentLocation.id)
    .filter((n) =>
      tokens.some(
        (t) => n.name.toLowerCase().includes(t) || n.role.toLowerCase().includes(t)
      )
    )
    .slice(0, 3);

  const activeQuests = campaign.quests.filter((q) => q.status === 'active').slice(0, 4);

  const relevantFactions = campaign.factions
    .filter(
      (f) =>
        f.reputation !== 0 ||
        tokens.some((t) => f.name.toLowerCase().includes(t)) ||
        presentNpcs.some((n) => n.factionId === f.id)
    )
    .slice(0, 4);

  const activeClocks = campaign.clocks.filter((c) => !c.triggered).slice(0, 3);

  const relevantLore = campaign.lore
    .map((entry) => {
      const hay = `${entry.title} ${entry.content} ${entry.tags.join(' ')}`.toLowerCase();
      const score = tokens.reduce((acc, t) => acc + (hay.includes(t) ? 2 : 0), 0);
      return { entry, score };
    })
    .sort((a, b) => b.score - a.score || b.entry.discoveredAtTurn - a.entry.discoveredAtTurn)
    .slice(0, 3)
    .map((x) => x.entry);

  const recentChronicle = campaign.chronicle.slice(-6);

  const roughChars =
    campaign.rollingSummary.length +
    currentLocation.description.length +
    presentNpcs.length * 140 +
    activeQuests.length * 110 +
    recentChronicle.reduce((sum, c) => sum + c.text.length, 0);

  return {
    currentLocation,
    connectedLocations,
    presentNpcs,
    relevantNpcs,
    activeQuests,
    relevantFactions,
    activeClocks,
    relevantLore,
    recentChronicle,
    rollingSummary: campaign.rollingSummary,
    estimatedTokens: Math.max(180, Math.round(roughChars / 4)),
  };
}

export function updateRollingSummary(campaign: CampaignState, latestBeat: string): string {
  const clean = latestBeat.replace(/\s+/g, ' ').trim().slice(0, 160);
  const combined = `${campaign.rollingSummary} [T${campaign.turn}] ${clean}`;
  if (combined.length <= 900) return combined;
  // Keep opening premise + most recent beats
  const head = combined.slice(0, 180);
  const tail = combined.slice(-680);
  return `${head} ... ${tail}`;
}
