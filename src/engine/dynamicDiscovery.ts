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
import {
  CYBERMUD_START_VNUM,
  formatExactCyberMudRoom,
  getCyberMudRoom,
  getCyberMudSuggestions,
} from './cyberMudWorld';
import {
  DBZ_MUD_START_VNUM,
  formatExactMudRoom,
  getMudRoom,
  getMudRoomSuggestions,
} from './dbzMudWorld';
import {
  formatExactLuminariRoom,
  getLuminariRoom,
  getLuminariSuggestions,
  LUMINARI_START_VNUM,
} from './luminariMudWorld';
import {
  createInitialPokemonState,
  formatPokemonRoom,
  getPokemonRoom,
  getPokemonSuggestions,
} from './pokemonMudEngine';
import {
  createInitialZoidsPlayerState,
  formatZoidsRoom,
  getZoidsRoom,
  getZoidsSuggestions,
} from './zoidsMudEngine';
import { seedGenreModuleState } from './genreModules';
import { STARTING_BLUEPRINTS } from './worldBlueprints';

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
  // Avoid spawning the exact same locationType right next to anchor (e.g. Tavern -> Tavern)
  const nonDupTypes = genre.discovery.locationTypes.filter(
    (t) => !anchor || t.name.toLowerCase() !== anchor.locationType.toLowerCase()
  );
  const typeObj = pickRandom(nonDupTypes.length > 0 ? nonDupTypes : genre.discovery.locationTypes);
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
  const bp = STARTING_BLUEPRINTS[genre.id] ?? STARTING_BLUEPRINTS.custom;
  const regionName = bp.regionName;

  const startLoc: WorldLocation = {
    id: makeId('loc'),
    name: bp.hub.name,
    region: regionName,
    locationType: bp.hub.locationType,
    description:
      genre.id === 'custom' && customGenreConfig?.worldPremise
        ? customGenreConfig.worldPremise
        : bp.hub.description,
    x: 50,
    y: 50,
    danger: 1,
    state: 'explored',
    connectedIds: [],
    tags: [...bp.hub.tags, 'starting_hub'],
    secrets: [bp.hub.secret],
    discoveredSecrets: [],
    visitCount: 1,
    discoveredAtTurn: 1,
  };

  const locations: WorldLocation[] = [startLoc];

  // Build geographically coherent starting rooms (supports multi-hop graphs like DBS South City -> Highway -> Capsule Corp!)
  for (const nb of bp.neighbors) {
    const nbLoc: WorldLocation = {
      id: makeId('loc'),
      name: nb.name,
      region: regionName,
      locationType: nb.locationType,
      description: nb.description,
      x: clamp(50 + nb.dx, 8, 92),
      y: clamp(50 + nb.dy, 8, 92),
      danger: nb.danger,
      state: nb.state,
      connectedIds: [],
      tags: [...nb.tags],
      secrets: [nb.secret],
      discoveredSecrets: [],
      visitCount: 0,
      discoveredAtTurn: 1,
    };

    const parents =
      nb.connectToNames && nb.connectToNames.length > 0
        ? locations.filter((l) => nb.connectToNames!.includes(l.name))
        : [startLoc];

    for (const parent of parents.length > 0 ? parents : [startLoc]) {
      nbLoc.connectedIds.push(parent.id);
      if (!parent.connectedIds.includes(nbLoc.id)) {
        parent.connectedIds.push(nbLoc.id);
      }
    }
    locations.push(nbLoc);
  }

  // Pick a randomized safe starting location from the world (except dbz_mud, dark_fantasy & zoids, which start 1-for-1 at their exact MUD start rooms)
  const safeStarts = locations.filter((l) => l.danger <= 2 && l.state !== 'rumored');
  const chosenStart =
    genre.id === 'dbz_mud' || genre.id === 'dark_fantasy' || genre.id === 'zoids' || genre.id === 'cyberpunk' || genre.id === 'pokemon_mud'
      ? startLoc
      : safeStarts.length > 0
        ? pickRandom(safeStarts)
        : startLoc;
  chosenStart.state = 'explored';
  chosenStart.visitCount = 1;

  const startMudRoom = genre.id === 'dbz_mud' ? getMudRoom(DBZ_MUD_START_VNUM) : null;
  const startLumRoom = genre.id === 'dark_fantasy' ? getLuminariRoom(LUMINARI_START_VNUM) : null;
  const startZoidsState = genre.id === 'zoids' ? createInitialZoidsPlayerState(character.archetypeId) : null;
  const startZoidsRoom = startZoidsState ? getZoidsRoom(startZoidsState.current_room_id) : null;
  const startCyberRoom = genre.id === 'cyberpunk' ? getCyberMudRoom(CYBERMUD_START_VNUM) : null;
  const startPokeState = genre.id === 'pokemon_mud' ? createInitialPokemonState() : null;
  const startPokeRoom = startPokeState ? getPokemonRoom(startPokeState.current_room_id) : null;
  if (startMudRoom) {
    chosenStart.name = startMudRoom.name;
    chosenStart.region = startMudRoom.area;
    chosenStart.description = startMudRoom.desc;
  } else if (startLumRoom) {
    chosenStart.name = startLumRoom.name;
    chosenStart.region = startLumRoom.area;
    chosenStart.description = startLumRoom.desc;
  } else if (startZoidsRoom) {
    chosenStart.name = startZoidsRoom.name;
    chosenStart.region = startZoidsRoom.zone;
    chosenStart.description = startZoidsRoom.description;
  } else if (startCyberRoom) {
    chosenStart.name = startCyberRoom.name;
    chosenStart.region = startCyberRoom.area;
    chosenStart.description = startCyberRoom.desc;
  } else if (startPokeRoom) {
    chosenStart.name = startPokeRoom.name;
    chosenStart.region = startPokeRoom.region;
    chosenStart.description = startPokeRoom.description;
  }

  // Seed factions
  const factions: WorldFaction[] = genre.discovery.factionNames.slice(0, 3).map((f) => ({
    id: makeId('fac'),
    name: f.name,
    ethos: f.ethos,
    reputation: 0,
    influence: randInt(4, 8),
    discoveredAtTurn: 1,
  }));

  // Seed world NPCs (skip fake blueprint NPCs for 1-for-1 MUD genres — all real NPCs come from the exact MUD room data!)
  const isExactMudGenre =
    genre.id === 'dbz_mud' ||
    genre.id === 'dark_fantasy' ||
    genre.id === 'cyberpunk' ||
    genre.id === 'zoids' ||
    genre.id === 'pokemon_mud';
  const npcs: WorldNpc[] = isExactMudGenre
    ? []
    : bp.npcs.map((n, idx) => ({
        id: makeId('npc'),
        name: n.name,
        role: n.role,
        factionId: factions[idx % Math.max(1, factions.length)]?.id,
        locationId: startLoc.id,
        personality: n.personality,
        appearance: n.appearance,
        disposition: n.disposition,
        status: 'alive',
        memories: [{ turn: 1, summary: n.memory, sentiment: 'neutral' }],
        discoveredAtTurn: 1,
      }));

  if (chosenStart.id !== startLoc.id) {
    npcs.push(discoverNewNpc(genre, chosenStart.id, factions, 1));
  }

  // Open sandbox: no forced linear quest on Turn 1 (quests emerge organically from player choices!)
  const startQuests: WorldQuest[] = [];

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

  const lore: LoreEntry[] = [
    {
      id: makeId('lor'),
      title: `Chronicle of ${regionName}`,
      category: 'history',
      content: pickRandom(genre.discovery.loreTemplates) ?? bp.storyArc.premise,
      tags: [regionName.toLowerCase(), genre.id],
      discoveredAtTurn: 1,
    },
  ];

  const startTime = pickRandom(['Dawn', 'Day', 'Dusk', 'Night'] as const);
  const localNpc = npcs.find((n) => n.locationId === chosenStart.id);
  const introText = startMudRoom
    ? formatExactMudRoom(startMudRoom, true)
    : startLumRoom
      ? formatExactLuminariRoom(startLumRoom)
      : startZoidsState
        ? formatZoidsRoom(startZoidsState)
        : startCyberRoom
          ? formatExactCyberMudRoom(startCyberRoom)
          : startPokeState
            ? formatPokemonRoom(startPokeState)
            : chosenStart.id === startLoc.id
      ? genre.id === 'custom' && customGenreConfig?.worldPremise
        ? `${customGenreConfig.worldPremise}\n\n${bp.openingNarrative}`
        : bp.openingNarrative
      : `${startTime} settles over ${chosenStart.name}. ${chosenStart.description}\n\n${
          localNpc
            ? `Nearby, ${localNpc.name} (${localNpc.role.toLowerCase()}) glances your way with a quiet nod before returning to their work.`
            : 'No one is rushing you—the space is yours to take in.'
        }`;

  const storyArc =
    genre.id === 'custom' && customGenreConfig?.worldPremise
      ? { ...bp.storyArc, premise: customGenreConfig.worldPremise }
      : { ...bp.storyArc, openThreads: [...bp.storyArc.openThreads] };

  const seeded: CampaignState = {
    id: makeId('cmp'),
    title: title.trim() || `${genre.name}: ${regionName}`,
    genreId: genre.id,
    customGenreConfig,
    storyArc,
    gmPersonaId,
    turn: 1,
    day: 1,
    timeOfDay: startTime,
    currentLocationId: chosenStart.id,
    character,
    locations,
    npcs,
    factions,
    quests: startQuests,
    clocks: [startClock],
    lore,
    storyEvents: [],
    chronicle: [
      {
        id: makeId('chr'),
        turn: 1,
        day: 1,
        role: 'gm',
        text: introText,
        badges: [
          { type: 'location', label: `Explored: ${chosenStart.name}` },
        ],
        suggestedActions: startMudRoom
          ? getMudRoomSuggestions(startMudRoom)
          : startLumRoom
            ? getLuminariSuggestions(startLumRoom)
            : startZoidsState
              ? getZoidsSuggestions(startZoidsState)
              : startCyberRoom
                ? getCyberMudSuggestions(startCyberRoom)
                : startPokeState
                  ? getPokemonSuggestions(startPokeState)
                  : [...bp.openingSuggestions],
        timestamp: now,
      },
    ],
    rollingSummary: `${character.name} (${character.raceName} ${character.archetypeName}) began at ${chosenStart.name} in ${regionName}.`,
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

  const recentChronicle = campaign.chronicle.slice(-10);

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
