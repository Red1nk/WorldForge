export type GenreId =
  | 'dark_fantasy'
  | 'cyberpunk'
  | 'scifi'
  | 'cosmic_horror'
  | 'post_apoc'
  | 'superhero'
  | 'pokemon_mud'
  | 'dbz_mud'
  | 'zoids'
  | 'custom';

export type GmPersonaId =
  | 'irreverent_tavern'
  | 'grimdark_brutal'
  | 'epic_cinematic'
  | 'dry_noir'
  | 'chaotic_trickster';

export type AIProviderId =
  | 'offline_oracle'
  | 'gemini_free'
  | 'groq_free'
  | 'openrouter'
  | 'lan_ollama'
  | 'on_device_gguf';

export interface GenreTheme {
  bg: string;
  surface: string;
  surfaceElevated: string;
  accent: string;
  accentSoft: string;
  secondary: string;
  text: string;
  textMuted: string;
  border: string;
  danger: string;
  success: string;
  warning: string;
}

export interface StatDefinition {
  key: string;
  label: string;
  shortLabel: string;
  description: string;
}

export interface ResourceDefinition {
  key: 'vitality' | 'energy' | 'signature';
  label: string;
  shortLabel: string;
  color: string;
  invertedDanger?: boolean; // e.g. Heat or Radiation where higher = worse
}

export interface ItemRarityMeta {
  rarity: ItemRarity;
  color: string;
  label: string;
}

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'mythic';
export type ItemSlot = 'weapon' | 'armor' | 'accessory' | 'tool' | 'consumable' | 'material' | 'quest';

export interface InventoryItem {
  id: string;
  name: string;
  slot: ItemSlot;
  rarity: ItemRarity;
  description: string;
  quantity: number;
  equipped?: boolean;
  statBonuses?: Record<string, number>;
  healVitality?: number;
  healEnergy?: number;
  deltaSignature?: number;
  damageBonus?: number;
  armorBonus?: number;
  value: number;
  tags: string[];
}

export interface CraftingRecipe {
  id: string;
  name: string;
  description: string;
  ingredients: { materialName: string; count: number }[];
  result: Omit<InventoryItem, 'id' | 'quantity' | 'equipped'>;
}

export interface SubraceTemplate {
  id: string;
  name: string;
  tagline: string;
  statBonuses: Record<string, number>;
  trait: string;
  bonusVitality?: number;
  bonusEnergy?: number;
}

export interface RaceTemplate {
  id: string;
  name: string;
  tagline: string;
  description: string;
  statBonuses: Record<string, number>;
  traits: string[];
  bonusVitality?: number;
  bonusEnergy?: number;
  subraces: SubraceTemplate[];
}

export interface ClassFeature {
  level: number;
  name: string;
  description: string;
  isSubclassFeature?: boolean;
}

export interface SubclassTemplate {
  id: string;
  name: string;
  tagline: string;
  description: string;
  features: ClassFeature[]; // features unlocked at Lv 3, 7, 11, 15, 18
}

export interface ClassTemplate {
  id: string;
  name: string;
  tagline: string;
  description: string;
  hitDie: 6 | 8 | 10 | 12;
  primaryStats: string[];
  statModifiers: Record<string, number>;
  startingPerks: string[];
  startingItems: Omit<InventoryItem, 'id'>[];
  startingCurrency: number;
  features: ClassFeature[]; // Lv 1..20 core class roadmap
  subclasses: SubclassTemplate[]; // Unlocked at Level 3
}

export interface ArchetypeTemplate {
  id: string;
  name: string;
  tagline: string;
  description: string;
  statModifiers: Record<string, number>;
  startingPerks: string[];
  startingItems: Omit<InventoryItem, 'id'>[];
  startingCurrency: number;
}

export interface EnemyTemplate {
  id: string;
  name: string;
  tier: 1 | 2 | 3 | 4;
  description: string;
  maxHp: number;
  attack: number;
  defense: number;
  xpReward: number;
  currencyReward: number;
  abilities: string[];
  lootTable: string[];
}

export interface DiscoveryTables {
  regionPrefixes: string[];
  regionNouns: string[];
  locationTypes: { name: string; dangerRange: [number, number]; tags: string[] }[];
  locationAdjectives: string[];
  npcFirstNames: string[];
  npcLastNames: string[];
  npcRoles: string[];
  npcQuirks: string[];
  factionNames: { name: string; ethos: string }[];
  rumorTemplates: string[];
  loreTemplates: string[];
  clockTemplates: { name: string; segments: number; consequence: string }[];
  lootTemplates: Omit<InventoryItem, 'id' | 'quantity' | 'equipped'>[];
  craftingRecipes: CraftingRecipe[];
  enemies: EnemyTemplate[];
}

export interface GenrePack {
  id: GenreId;
  name: string;
  subtitle: string;
  icon: string; // Ionicons name
  currencyName: string;
  theme: GenreTheme;
  stats: StatDefinition[];
  resources: ResourceDefinition[];
  archetypes: ArchetypeTemplate[];
  defaultTone: string;
  openingHook: string;
  discovery: DiscoveryTables;
}

export interface GmPersona {
  id: GmPersonaId;
  name: string;
  tagline: string;
  systemDirective: string;
  icon: string;
}

export interface StatusEffect {
  id: string;
  name: string;
  type: 'buff' | 'debuff';
  description: string;
  turnsRemaining: number;
  statModifier?: Record<string, number>;
  vitalityPerTurn?: number;
}

export interface PlayerCharacter {
  name: string;
  raceId: string;
  raceName: string;
  subraceId?: string;
  subraceName?: string;
  racialTraits: string[];
  archetypeId: string;
  archetypeName: string;
  subclassId?: string;
  subclassName?: string;
  hitDie: 6 | 8 | 10 | 12;
  alignment?: string;
  backstory: string;
  level: number;
  xp: number;
  xpToNext: number;
  unspentStatPoints: number;
  pendingSubclassChoice: boolean;
  unlockedFeatures: ClassFeature[];
  stats: Record<string, number>;
  vitality: number;
  maxVitality: number;
  energy: number;
  maxEnergy: number;
  signature: number;
  maxSignature: number;
  currency: number;
  perks: string[];
  statusEffects: StatusEffect[];
  inventory: InventoryItem[];
}

export type DiscoveryState = 'rumored' | 'discovered' | 'explored';

export interface WorldLocation {
  id: string;
  name: string;
  region: string;
  locationType: string;
  description: string;
  x: number; // 0..100 normalized map coord
  y: number; // 0..100 normalized map coord
  danger: number; // 1..5
  state: DiscoveryState;
  connectedIds: string[];
  tags: string[];
  secrets: string[];
  discoveredSecrets: string[];
  visitCount: number;
  discoveredAtTurn: number;
}

export interface NpcMemory {
  turn: number;
  summary: string;
  sentiment: 'positive' | 'neutral' | 'negative';
}

export interface WorldNpc {
  id: string;
  name: string;
  role: string;
  factionId?: string;
  locationId: string;
  personality: string;
  appearance: string;
  disposition: number; // -100 to +100
  status: 'alive' | 'wounded' | 'missing' | 'dead';
  memories: NpcMemory[];
  discoveredAtTurn: number;
}

export interface WorldFaction {
  id: string;
  name: string;
  ethos: string;
  reputation: number; // -100 to +100
  influence: number; // 1..10
  discoveredAtTurn: number;
}

export interface QuestObjective {
  id: string;
  text: string;
  completed: boolean;
}

export interface WorldQuest {
  id: string;
  title: string;
  giverNpcId?: string;
  locationId?: string;
  description: string;
  status: 'active' | 'completed' | 'failed';
  objectives: QuestObjective[];
  rewardXp: number;
  rewardCurrency: number;
  discoveredAtTurn: number;
}

export interface WorldClock {
  id: string;
  name: string;
  filled: number;
  segments: number;
  consequence: string;
  triggered: boolean;
  discoveredAtTurn: number;
}

export interface LoreEntry {
  id: string;
  title: string;
  category: 'history' | 'rumor' | 'secret' | 'faction' | 'bestiary' | 'artifact';
  content: string;
  tags: string[];
  discoveredAtTurn: number;
}

export interface DiceRollResult {
  id: string;
  formula: string;
  statKey?: string;
  statLabel?: string;
  statModifier: number;
  rawRolls: number[];
  keptRoll: number;
  total: number;
  difficulty: number;
  advantage?: 'advantage' | 'disadvantage' | 'normal';
  outcome: 'crit_success' | 'success' | 'partial' | 'failure' | 'crit_failure';
}

export interface CombatEnemy {
  id: string;
  templateId: string;
  name: string;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  intent: string;
  abilities: string[];
  xpReward: number;
  currencyReward: number;
  lootTable: string[];
  stunnedTurns?: number;
}

export interface ActiveCombat {
  id: string;
  round: number;
  enemies: CombatEnemy[];
  playerDefending: boolean;
  log: string[];
  locationId: string;
}

export interface DiscoveryEventBadge {
  type:
    | 'location'
    | 'npc'
    | 'quest'
    | 'lore'
    | 'item'
    | 'clock'
    | 'reputation'
    | 'combat'
    | 'level_up'
    | 'secret';
  label: string;
}

export interface ChronicleEntry {
  id: string;
  turn: number;
  day: number;
  role: 'player' | 'gm' | 'system';
  text: string;
  roll?: DiceRollResult;
  badges?: DiscoveryEventBadge[];
  suggestedActions?: string[];
  timestamp: number;
}

export interface DbzMudState {
  powerLevel: number;
  gravitySetting: number;
  activeForm: string;
  unlockedForms: string[];
  learnedTechniques: string[];
  suppressed: boolean;
  dragonBallsFound: number[]; // star numbers 1..7
  wishesGranted: number;
  trainingSessions: number;
  currentVnum?: number; // Exact 1-for-1 Dragon Ball Saga MUD room VNUM (starts at #9000 Main Street)
  visitedVnums?: number[]; // Explored MUD room VNUMs
}

export type ZoidsCasMode = 'Zero' | 'Schneider' | 'Jager' | 'Panzer';
export type ZoidsRank = 'C' | 'B' | 'A' | 'S';
export type ZoidsArmorTier = 'None' | 'Light' | 'Standard' | 'Enhanced' | 'Heavy' | 'Maxis' | 'Polarity';
export type ZoidsOrganoidType = 'none' | 'standard' | 'integrated';

export type ZoidsLegacyRank = 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
export type ZoidsRangeState = 'Close' | 'Mid' | 'Long';

export interface ZoidsActiveBattle {
  enemyId: string;
  enemyName: string;
  enemyHp: number;
  enemyMaxHp: number;
  enemyArmor: number;
  enemySpeed: number;
  enemyPreferredRange: ZoidsRangeState;
  enemyWeaponName: string;
  enemyWeaponDamage: number;
  range: ZoidsRangeState;
  round: number;
}

export interface ZoidsPlayerState {
  act: 1 | 2 | 3 | 4;
  pilot_rank: ZoidsLegacyRank;
  rank_points: number;
  debt_remaining: number;
  current_room_id: string;
  visited_rooms: string[];
  quest_flags: string[];
  active_zoid_id: string;
  owned_zoids?: string[];
  upgrades?: { armor: number; core: number; weapons: number };
  zoid_hp: number;
  zoid_max_hp: number;
  zoid_en: number;
  zoid_max_en: number;
  salvage_inventory: Record<string, { count: number; unit_value: number }>;
  arena_wins: number;
  bounties_cleared: number;
  active_battle: ZoidsActiveBattle | null;
}

export interface ZoidsZiState {
  commissionRank: ZoidsRank;
  arenaWins: number; // Wins in current ZBC class (20W C->B, 30W B->A, Royal Cup A->S)
  totalWins: number;
  pilotPoints: number; // +10 per defeated opponent
  royalCupFiles: number; // 0..5 File Pieces in the Royal Cup
  zoidName: string;
  zoidEvolutionStage: 1 | 2 | 3;
  zoidPotential: number; // Str + Mob + Int
  zoidArmorTier: ZoidsArmorTier;
  activeCas: ZoidsCasMode;
  systemFrozen: boolean; // System Freeze when HP < 5 (1d4: 1-3 freezes)
  organoidType: ZoidsOrganoidType;
  organoidLevel: 1 | 2 | 3 | 4 | 5;
  organoidBonded: boolean;
  organoidName: string;
  organoidMerged: boolean;
  cpcCharge: number; // 0..3
  mudState?: ZoidsPlayerState; // Deterministic Evennia/Ranvier state machine
}

export interface StoryArc {
  act: 1 | 2 | 3;
  premise: string;
  mainAntagonist: string;
  currentGoal: string;
  openThreads: string[];
}

export interface FantasyDndState {
  proficiencyBonus: number; // +2 (Lv1-4), +3 (Lv5-8), +4 (Lv9-12), +5 (Lv13-16), +6 (Lv17-20)
  tierOfPlay: 1 | 2 | 3 | 4; // DMG Tiers: Local Heroes, Heroes of the Realm, Masters of the Realm, Masters of the World
  inspiration: boolean; // PHB/DMG Heroic Inspiration
  hitDiceRemaining: number; // PHB Short Rest Hit Dice
  shortRestsTaken: number;
  longRestsTaken: number;
  attunedItems: string[]; // DMG max 3 attuned magic items
  currentVnum?: number; // Exact 1-for-1 LuminariMUD room VNUM
  visitedVnums?: number[]; // Explored LuminariMUD room VNUMs
}

export interface CyberpunkRedState {
  roleAbilityName: string; // e.g. 'Combat Awareness', 'Interface', 'Maker', 'Operator'
  roleAbilityRank: number; // Starts at Rank 4 (RED standard), grows to 10
  humanity: number; // 0..maxHumanity; < 20 triggers Cyberpsychosis risk
  maxHumanity: number;
  luck: number; // Spendable RED Luck pool
  maxLuck: number;
  armorSp: number; // Stopping Power (SP); ablates -1 on penetrating hits
  maxArmorSp: number;
  reputation: number; // 0..10 Night City Street Rep
  cyberwareInstalled: string[];
  currentVnum?: number; // Exact 1-for-1 FLWFTW/cyberMUD room VNUM (starts at #1 Gravbus Station)
  visitedVnums?: number[]; // Explored cyberMUD room VNUMs
}

export interface PokemonInstance {
  dex: number; // National Dex #1..#251
  name: string;
  types: string[];
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  moves: { name: string; type: string; power: number }[];
}

export interface PokemonActiveBattle {
  kind: 'wild' | 'trainer' | 'gym' | 'rocket' | 'league' | 'red';
  trainerName?: string;
  rewardBadge?: string;
  rewardFlag?: string;
  rewardMoney: number;
  enemyTeam: PokemonInstance[];
  enemyIndex: number;
  activePartyIndex: number;
  round: number;
}

export interface PokemonMudState {
  region: 'Kanto' | 'Johto';
  current_room_id: string;
  visited_rooms: string[];
  badges: string[]; // All 8 Kanto + 8 Johto Badges
  story_flags: string[];
  party: PokemonInstance[];
  pc_box: PokemonInstance[];
  pokedex_caught: number[];
  items: {
    pokeball: number;
    greatball: number;
    ultraball: number;
    potion: number;
    super_potion: number;
  };
  active_battle: PokemonActiveBattle | null;
}

export interface SuperheroMnMState {
  powerLevel: number; // M&M 3e Power Level (starts PL 10, scales up to PL 15)
  powerPoints: number; // PL x 15
  heroPoints: number; // Spend for Recover, Reroll, Power Stunt, or Edit Scene
  bruises: number; // Cumulative Toughness damage penalties (cleared on Recover)
  fatigued: boolean; // Set by Extra Effort; cleared by Recover or 1 Hero Point
  complication: string; // e.g. 'Secret Identity', 'Responsibility', 'Enemy'
  activePowerStunt: string | null;
}

export interface StoryEventEntry {
  turn: number;
  day: number;
  location: string;
  summary: string;
}

export interface CampaignState {
  id: string;
  title: string;
  genreId: GenreId;
  customGenreConfig?: {
    name: string;
    subtitle: string;
    currencyName: string;
    signatureResourceName: string;
    worldPremise: string;
    accentColor: string;
  };
  storyArc?: StoryArc;
  fantasyState?: FantasyDndState;
  cyberpunkState?: CyberpunkRedState;
  superheroState?: SuperheroMnMState;
  dbzState?: DbzMudState;
  zoidsState?: ZoidsZiState;
  pokemonState?: PokemonMudState;
  gmPersonaId: GmPersonaId;
  turn: number;
  day: number;
  timeOfDay: 'Dawn' | 'Day' | 'Dusk' | 'Night';
  currentLocationId: string;
  character: PlayerCharacter;
  locations: WorldLocation[];
  npcs: WorldNpc[];
  factions: WorldFaction[];
  quests: WorldQuest[];
  clocks: WorldClock[];
  lore: LoreEntry[];
  chronicle: ChronicleEntry[];
  storyEvents?: StoryEventEntry[];
  rollingSummary: string;
  activeCombat: ActiveCombat | null;
  createdAt: number;
  updatedAt: number;
}

export interface AISettings {
  provider: AIProviderId;
  geminiApiKey: string;
  geminiModel: string;
  groqApiKey: string;
  groqModel: string;
  openRouterApiKey: string;
  openRouterModel: string;
  lanBaseUrl: string;
  lanModel: string;
  onDeviceModelId: string;
  downloadedModels: string[];
  difficulty: 'story' | 'balanced' | 'brutal';
  enableHaptics: boolean;
}

export interface LocalModelSpec {
  id: string;
  name: string;
  family: 'Gemma' | 'Qwen' | 'Llama' | 'Phi';
  params: string;
  sizeGb: number;
  minRamGb: number;
  quantization: string;
  tagline: string;
  huggingFaceRepo: string;
  recommended?: boolean;
}

export interface DynamicContextSlice {
  currentLocation: WorldLocation;
  connectedLocations: WorldLocation[];
  presentNpcs: WorldNpc[];
  relevantNpcs: WorldNpc[];
  activeQuests: WorldQuest[];
  relevantFactions: WorldFaction[];
  activeClocks: WorldClock[];
  relevantLore: LoreEntry[];
  recentChronicle: ChronicleEntry[];
  rollingSummary: string;
  estimatedTokens: number;
}

export interface TurnMutation {
  narrative: string;
  suggestedActions: string[];
  eventSummary?: string;
  vitalityDelta?: number;
  energyDelta?: number;
  signatureDelta?: number;
  currencyDelta?: number;
  xpGain?: number;
  newLocations?: {
    name: string;
    locationType: string;
    description: string;
    danger: number;
    state: DiscoveryState;
    tags?: string[];
    secret?: string;
  }[];
  newNpcs?: {
    name: string;
    role: string;
    personality: string;
    appearance: string;
    disposition?: number;
    memory?: string;
  }[];
  npcMemoryUpdates?: {
    npcName: string;
    memory: string;
    dispositionDelta: number;
  }[];
  newQuest?: {
    title: string;
    description: string;
    objectives: string[];
  };
  completeObjectiveText?: string;
  newLore?: {
    title: string;
    category: LoreEntry['category'];
    content: string;
  };
  newItemName?: string;
  factionDelta?: {
    factionName: string;
    delta: number;
  };
  clockTickName?: string;
  clockTickAmount?: number;
  newClock?: {
    name: string;
    segments: number;
    consequence: string;
  };
  triggerCombat?: boolean;
  revealSecret?: boolean;
}
