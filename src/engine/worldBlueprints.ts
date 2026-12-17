import { GenreId, StoryArc, WorldLocation } from '../types/game';

export type CompassDir = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' | 'U' | 'D';

/**
 * Computes a TRUE, geographically consistent compass direction from `from` to `to`
 * based on their actual (x, y) map coordinates (and vertical 'elevated'/'underground' tags).
 */
export function getCompassDirection(from: WorldLocation, to: WorldLocation): CompassDir {
  if (to.tags.includes('elevated') && !from.tags.includes('elevated')) return 'U';
  if (from.tags.includes('elevated') && !to.tags.includes('elevated')) return 'D';
  if (to.tags.includes('underground') && !from.tags.includes('underground')) return 'D';
  if (from.tags.includes('underground') && !to.tags.includes('underground')) return 'U';

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

  if (angle >= -22.5 && angle < 22.5) return 'E';
  if (angle >= 22.5 && angle < 67.5) return 'SE';
  if (angle >= 67.5 && angle < 112.5) return 'S';
  if (angle >= 112.5 && angle < 157.5) return 'SW';
  if (angle >= 157.5 || angle < -157.5) return 'W';
  if (angle >= -157.5 && angle < -112.5) return 'NW';
  if (angle >= -112.5 && angle < -67.5) return 'N';
  return 'NE';
}

export interface StartingBlueprint {
  regionName: string;
  storyArc: StoryArc;
  hub: {
    name: string;
    locationType: string;
    description: string;
    secret: string;
    tags: string[];
  };
  neighbors: {
    name: string;
    locationType: string;
    description: string;
    dx: number;
    dy: number;
    danger: number;
    state: 'discovered' | 'rumored';
    tags: string[];
    secret: string;
    connectToNames?: string[];
  }[];
  npcs: {
    name: string;
    role: string;
    personality: string;
    appearance: string;
    disposition: number;
    memory: string;
  }[];
  quest: {
    title: string;
    description: string;
    objectives: string[];
  };
  openingNarrative: string;
  openingSuggestions: string[];
}

export const STARTING_BLUEPRINTS: Record<GenreId, StartingBlueprint> = {
  dark_fantasy: {
    regionName: 'Greenhollow & The Northern Frontier',
    storyArc: {
      act: 1,
      premise: 'You have arrived in the bustling frontier town of Greenhollow as a Tier 1 adventurer. Goblin raiders from Cragmaw Watchtower just ambushed a merchant supply wagon north of the stone bridge, and the town bailiff is offering Gold Pieces for bold heroes.',
      mainAntagonist: 'The Cragmaw Raiders and the shadowy necromancer stirring the Sunken Barrow Crypts',
      currentGoal: 'Take a contract at The Prancing Stag Inn, gear up at the smithy or temple, and investigate Northwatch Stone Bridge.',
      openThreads: [
        'Who is organizing the goblin raids out of Cragmaw Watchtower?',
        'What ancient seal was broken inside the Sunken Barrow Crypts?',
      ],
    },
    hub: {
      name: 'The Prancing Stag Inn',
      locationType: 'Tavern & Inn',
      description: 'A warm timber-beamed inn in the heart of Greenhollow smelling of hearth-smoke, roasted mutton, and spiced ale. An oak Adventurers’ Notice Board hangs beside the fireplace.',
      secret: 'A Harpers courier left a coded cipher chalked behind the notice board frame.',
      tags: ['hub', 'rest', 'rumors', 'social'],
    },
    neighbors: [
      {
        name: 'Northwatch Stone Bridge',
        locationType: 'Stone Bridge',
        description: 'An arched dwarven stone bridge north of Greenhollow spanning the Silverflow River. Splintered wagon crates and fresh goblin tracks mark the far bank.',
        dx: 0, dy: -24, danger: 2, state: 'discovered', tags: ['road', 'combat'],
        secret: 'A dropped merchant ledger beneath the arch points straight toward Cragmaw Watchtower.',
      },
      {
        name: 'Temple of the Dawn',
        locationType: 'Temple Sanctuary',
        description: 'A sunlit white-stone chapel east of the town square where clerics tend travelers, scribe Spell Scrolls, and keep records of the northern baronies.',
        dx: 26, dy: 0, danger: 1, state: 'discovered', tags: ['healing', 'lore', 'rest'],
        secret: 'The temple archives hold a map of the sealed vault inside the Sunken Barrow Crypts.',
      },
      {
        name: 'Greenhollow Smithy',
        locationType: 'Blacksmith & Outfitter',
        description: 'A ringing forge and outfitter’s yard west of the square stocked with PHB weapons, chain mail, backpacks, and Potions of Healing.',
        dx: -26, dy: 0, danger: 1, state: 'discovered', tags: ['trade', 'craft'],
        secret: 'Master smith Garrick has a single Mithral Ingot saved for a proven hero.',
      },
      {
        name: 'Cragmaw Watchtower',
        locationType: 'Ruined Keep',
        description: 'A crumbling hill-fort northwest of the bridge where goblin sentries peer down from cracked battlements.',
        dx: -24, dy: -24, danger: 2, state: 'discovered', tags: ['dungeon', 'combat', 'loot'],
        secret: 'A concealed cellar hatch beneath the courtyard leads straight to the raiders’ treasure chest.',
        connectToNames: ['Northwatch Stone Bridge', 'Greenhollow Smithy'],
      },
      {
        name: 'Whispering Woods',
        locationType: 'Elven Glade',
        description: 'Tall sunlit oaks and mossy glades northeast of the bridge, rich with Silverleaf Herbs and prowled by a territorial Owlbear.',
        dx: 24, dy: -24, danger: 2, state: 'discovered', tags: ['wild', 'herbs', 'explore'],
        secret: 'An ancient elven waystone hides a Cloak of Protection beneath its roots.',
        connectToNames: ['Northwatch Stone Bridge', 'Temple of the Dawn'],
      },
      {
        name: 'Dragon’s Spine Ridge',
        locationType: 'Mountain Crags',
        description: 'Jagged windswept peaks far north above the timberline. Scorched pines and massive claw marks hint at a Young Red Dragon’s hunting ground.',
        dx: 0, dy: -42, danger: 4, state: 'rumored', tags: ['boss', 'treasure', 'extreme'],
        secret: 'A narrow cavern ledge holds a gleaming hoard of Gold Pieces and magic rings.',
        connectToNames: ['Northwatch Stone Bridge', 'Cragmaw Watchtower', 'Whispering Woods'],
      },
      {
        name: 'Highroad Crossroads',
        locationType: 'Caravan Camp',
        description: 'A lively junction south of Greenhollow where merchant wagons, traveling bards, and Lords’ Alliance scouts swap news.',
        dx: 0, dy: 24, danger: 1, state: 'discovered', tags: ['road', 'trade', 'rumors'],
        secret: 'A traveling merchant is quietly looking for escorts past the Sunken Barrow Crypts.',
      },
      {
        name: 'Sunken Barrow Crypts',
        locationType: 'Barrow Crypt',
        description: 'Moss-covered stone steps descending into an ancient burial vault southwest of the Highroad. Rattling bones echo behind iron-bound doors.',
        dx: -26, dy: 24, danger: 3, state: 'rumored', tags: ['dungeon', 'undead', 'treasure'],
        secret: 'A dwarven rune lock guards a +1 Longsword and a cache of ancient gold.',
        connectToNames: ['Highroad Crossroads'],
      },
      {
        name: 'Old Wizard’s Spire',
        locationType: 'Wizard’s Tower',
        description: 'A leaning stone tower southeast of town crackling with dormant arcane wards and shelves of forgotten spellbooks.',
        dx: 26, dy: 24, danger: 3, state: 'rumored', tags: ['arcane', 'secret', 'loot'],
        secret: 'Speaking the password etched on the observatory lintel unlocks the archmage’s study.',
        connectToNames: ['Highroad Crossroads', 'Temple of the Dawn'],
      },
    ],
    npcs: [
      { name: 'Bram', role: 'Innkeeper', personality: 'Warm, shrewd, knows every rumor on the Northwatch Road.', appearance: 'Broad shoulders, rolled linen sleeves, polished tankard in hand.', disposition: 10, memory: 'Welcomed you to The Prancing Stag Inn with a mug of spiced cider.' },
      { name: 'Serena', role: 'Town Bailiff', personality: 'Principled, sharp-eyed veteran of the Lords’ Alliance.', appearance: 'Polished breastplate, blue frontier cloak, rolled bounty scroll.', disposition: 10, memory: 'Looking for capable adventurers to check Northwatch Stone Bridge.' },
    ],
    quest: {
      title: 'Trouble at Northwatch Bridge',
      description: 'Goblin raiders ambushed a merchant supply wagon north of Greenhollow. Speak with Bram or Bailiff Serena at The Prancing Stag Inn, then investigate Northwatch Stone Bridge.',
      objectives: ['Speak with Bram or Bailiff Serena at The Prancing Stag Inn', 'Investigate Northwatch Stone Bridge to the North'],
    },
    openingNarrative: 'Crackling firelight warms the timber hall of The Prancing Stag Inn in Greenhollow. A traveling bard tunes a lute near the hearth while farmers and caravan guards trade news over mugs of spiced ale.\n\nBehind the bar, innkeeper Bram slides a fresh mug across the oak counter with an easy grin. "New in town? You’ve got the look of an adventurer." Beside the Adventurers’ Notice Board, Town Bailiff Serena taps a freshly pinned parchment. "Goblin raiders hit a supply wagon at Northwatch Stone Bridge to the north at dawn. If you’re looking for honest gold and a real start, come talk."',
    openingSuggestions: [
      'Walk over to Bailiff Serena and ask about the Northwatch Bridge bounty',
      'Talk to Bram behind the bar about Greenhollow and local rumors',
      'Head West to Greenhollow Smithy or East to the Temple of the Dawn',
      'Gear up and travel North to Northwatch Stone Bridge',
    ],
  },

  dbz_mud: {
    regionName: 'South City & Earth',
    storyArc: {
      act: 1,
      premise: 'You are starting out on Main Street in South City with a modest Power Level. Train at the South City Dojo, gear up at the Mini-Mall, explore the sewers and desert highway, and seek out masters at Roshi’s Island, Capsule Corp, and Kami’s Lookout.',
      mainAntagonist: 'Rival fighters, Red Ribbon remnants, and off-world invaders as your Power Level rises',
      currentGoal: 'Build your Base Power Level through sparring and training, learn signature Ki techniques, and explore Earth.',
      openThreads: [
        'Train at South City Dojo to sharpen your martial arts',
        'Explore the grate under Friendship Square into South City Sewers',
        'Travel South down the highway toward Capsule Corp and Roshi’s Island',
      ],
    },
    hub: {
      name: 'Main Street (South City)',
      locationType: 'City Intersection',
      description: 'The main intersection of South City, lined with small single-story storefronts. To the west stands a large hall with a sign reading "South City Dojo." Friendship Square lies to the north, the South City Mini-Mall to the east, and the southern highway leads out toward the Western Desert.',
      secret: 'A posted flyer on the streetlamp advertises a secret underground sparring pit in the sewers.',
      tags: ['hub', 'rest', 'city'],
    },
    neighbors: [
      {
        name: 'South City Dojo',
        locationType: 'Martial Arts Dojo',
        description: 'Polished hardwood floors echo with kiais. Karate students drill in rows while a tall black-belt master watches over a battered Training Android in the back ring.',
        dx: -26, dy: 0, danger: 1, state: 'discovered', tags: ['training', 'sparring'],
        secret: 'The master teaches Energy Ball and Solar Flare to students who prove their focus.',
      },
      {
        name: 'South City Mini-Mall',
        locationType: 'Shopping District',
        description: 'Bright storefronts selling martial arts gis, weighted wristbands, scouters, and travel capsules. Shopkeepers call out deals along the arcade.',
        dx: 26, dy: 0, danger: 1, state: 'discovered', tags: ['trade', 'shop'],
        secret: 'A back-counter vendor trades rare weighted battle armor for Zeni.',
      },
      {
        name: 'Friendship Square',
        locationType: 'City Park',
        description: 'Main Street cuts straight through a sunny park with an ornate stone fountain and playground. Set into the curb near the fountain is a heavy iron grate leading down into the sewers.',
        dx: 0, dy: -22, danger: 1, state: 'discovered', tags: ['park', 'rumors'],
        secret: 'The iron grate opens down into the South City Sewers.',
      },
      {
        name: 'South City Hospital',
        locationType: 'Hospital',
        description: 'Clean white corridors smelling of antiseptic. Nurses and doctors patch up bruised martial artists after hard sparring sessions.',
        dx: 24, dy: -22, danger: 1, state: 'discovered', tags: ['healing', 'rest'],
        secret: 'An injured fighter in Ward 2 survived an ambush in the Western Desert.',
        connectToNames: ['Friendship Square'],
      },
      {
        name: 'South City Sewers',
        locationType: 'Underground Tunnels',
        description: 'Damp brick tunnels beneath Friendship Square. Stray Saibamen and street thugs lurk in the echoing dark—good hunting for raising your early Power Level.',
        dx: 0, dy: -38, danger: 2, state: 'rumored', tags: ['underground', 'combat', 'dungeon'],
        secret: 'A hidden Red Ribbon supply crate sits behind a rusted sluice gate.',
        connectToNames: ['Friendship Square'],
      },
      {
        name: 'Western Desert Highway',
        locationType: 'Desert Highway',
        description: 'Sun-baked asphalt stretching south out of South City into open red canyons. Roads branch west toward Capsule Corp, east toward the coast and Roshi’s Island, and south toward the sacred spire of Korin’s Tower.',
        dx: 0, dy: 22, danger: 2, state: 'discovered', tags: ['road', 'combat'],
        secret: 'Rabbit Gang bandits ambush travelers near the dry riverbed.',
      },
      {
        name: 'Capsule Corp Courtyard',
        locationType: 'Capsule Corp',
        description: 'Gleaming white dome buildings and manicured gardens. Inside sit high-gravity training chambers, Dr. Briefs’ lab, and a private launchpad for interplanetary spaceships.',
        dx: -26, dy: 22, danger: 1, state: 'discovered', tags: ['training', 'tech', 'spaceport'],
        secret: 'A spaceship on Pad 2 is prepped for long-range travel to Planet Namek.',
        connectToNames: ['Western Desert Highway'],
      },
      {
        name: 'Roshi’s Island',
        locationType: 'Island Sanctuary',
        description: 'A tiny tropical island out across the blue sea with a pink house reading "KAME HOUSE." Master Roshi naps in a beach chair while Turtle watches the waves.',
        dx: 26, dy: 22, danger: 1, state: 'rumored', tags: ['training', 'mystic', 'rest'],
        secret: 'Master Roshi teaches the Kamehameha to fighters who pass his beach training.',
        connectToNames: ['Western Desert Highway'],
      },
      {
        name: 'Kami’s Lookout',
        locationType: 'Sky Sanctuary',
        description: 'A vast white marble palace floating high above the clouds atop Korin’s Tower. Thin mountain air sharpens Ki control, and the door to the Hyperbolic Time Chamber stands quietly along the far terrace.',
        dx: 0, dy: 38, danger: 3, state: 'rumored', tags: ['elevated', 'training', 'healing'],
        secret: 'One day inside the Hyperbolic Time Chamber equals a full year of brutal training.',
        connectToNames: ['Western Desert Highway'],
      },
      {
        name: 'Dr. Gero’s Mountain Lab',
        locationType: 'Secret Bunker',
        description: 'A reinforced steel blast door hidden deep in the rocky cliffs west of the highway. Faint mechanical humming vibrates through the stone.',
        dx: -38, dy: 36, danger: 4, state: 'rumored', tags: ['dungeon', 'boss', 'secret'],
        secret: 'Stasis pods inside hold dormant Red Ribbon Android prototypes.',
        connectToNames: ['Capsule Corp Courtyard'],
      },
    ],
    npcs: [
      { name: 'Master Kenji', role: 'Dojo Black Belt', personality: 'Disciplined, blunt, respects anyone willing to sweat in the ring.', appearance: 'Crisp white karate gi, black belt frayed at the edges.', disposition: 10, memory: 'Welcomed you to South City.' },
      { name: 'Matilda', role: 'City Guide', personality: 'Friendly local who knows every shop, dojo, and rumor in South City.', appearance: 'Clipboard, casual jacket, scouter clipped to her belt.', disposition: 10, memory: 'Pointed out South City Dojo to the West and Friendship Square to the North.' },
    ],
    quest: {
      title: 'First Steps of a Fighter',
      description: 'Visit South City Dojo to the West to test your strength against the Training Android, or explore South City and the Western Desert Highway to build your Power Level.',
      objectives: ['Visit South City Dojo (West) and test your stance', 'Raise your Power Level and learn a new Ki technique'],
    },
    openingNarrative: 'You are standing at the main intersection of South City. Small single-story shops line the sunny street, and hover-cars hum past the crosswalk.\n\nTo the west stands a wide timber hall with a painted sign reading "South City Dojo." Friendship Square’s fountain park lies to the north, the South City Mini-Mall sits to the east, and the highway south leads out into the Western Desert. A local guide named Matilda glances up from her clipboard and nods toward the dojo. "Just getting started? Head west to test yourself on the Training Android—or grab gear at the Mini-Mall east before you hit the road."',
    openingSuggestions: [
      'Walk West into South City Dojo to train',
      'Browse gear and scouters at the Mini-Mall to the East',
      'Stroll North to Friendship Square and check out the park',
      'Ask Matilda about masters, Capsule Corp, and local rumors',
    ],
  },

  zoids: {
    regionName: 'Central Continent Delpoi',
    storyArc: {
      act: 1,
      premise: 'A century after the Death Saurer wars, Planet Zi is at peace and Zoid combat is a regulated sport run by the Zoid Battle Commission (ZBC). You have just registered your Zoid as a Class C competitor in New Helic City.',
      mainAntagonist: 'Backdraft syndicate operatives rigging frontier matches with illegal Dark Judge rigs',
      currentGoal: 'Tune your Zoid at the New Helic repair bay, earn Class C wins and Pilot Points on the Delpoi Battlefield, and climb toward the Royal Cup.',
      openThreads: ['Why have three Class C competitors suffered unexplained System Freezes near the Elemia Scrapyard?'],
    },
    hub: {
      name: 'New Helic City — ZBC Plaza',
      locationType: 'ZBC Registration Plaza',
      description: 'Wide sunlit concrete pads in the Helic Republic capital where Zoid pilots register for Class C, B, and A matches beneath the ZBC holographic standings board.',
      secret: 'An archived ZBC inspection log lists an unregistered Organoid signal southwest in the Elemia Desert.',
      tags: ['hub', 'zbc', 'rest', 'social'],
    },
    neighbors: [
      {
        name: 'Republic Zoid Outfitter',
        locationType: 'Repair & Outfitter Bay',
        description: 'Open-air corrugated hangars west of the plaza stocked with Light, Standard, and Heavy Armor plates, Zoid Tool Kits, and spare weapon mounts.',
        dx: -24, dy: 0, danger: 1, state: 'discovered', tags: ['repair', 'trade', 'craft'],
        secret: 'The chief mechanic keeps a secondhand Zoid Examination Suit locked in the back bay.',
      },
      {
        name: 'Hover Cargo Launchpad',
        locationType: 'Carrier Bay',
        description: 'A massive mobile Hover Cargo parked east of the plaza, its five Zoid bays, magnetic launch catapult, and CAS armor cranes humming softly.',
        dx: 24, dy: 0, danger: 1, state: 'discovered', tags: ['cas', 'transit', 'repair'],
        secret: 'A spare custom CAS rail mount sits uncalibrated on Crane 3.',
      },
      {
        name: 'Delpoi Sanctioned Battlefield',
        locationType: 'ZBC Arena',
        description: 'A wide flat plain north of the city marked off by ZBC boundary pylons. Judge Capsules drop from orbiting satellites whenever a sanctioned match is called.',
        dx: 0, dy: -22, danger: 2, state: 'discovered', tags: ['arena', 'zbc', 'combat'],
        secret: 'A buried signal jammer sits beneath the northern boundary pylon.',
      },
      {
        name: 'ZBC Ultrasaurus HQ',
        locationType: 'Mobile Command Carrier',
        description: 'The towering 150-Zoid Ultrasaurus headquarters of the Zoid Battle Commission, stationed northeast of Delpoi. Official Pilot Point rankings and Royal Cup brackets are managed here.',
        dx: 24, dy: -22, danger: 1, state: 'discovered', tags: ['zbc', 'royal_cup', 'faction'],
        secret: 'The Royal Cup registry is preparing to drop twenty Judge Androids across Delpoi and Elemia.',
        connectToNames: ['Delpoi Sanctioned Battlefield', 'Hover Cargo Launchpad'],
      },
      {
        name: 'Elemia Desert Highway',
        locationType: 'Desert Highway',
        description: 'A sun-baked freight road stretching south into the red sands of the Elemia Desert, lined with transport tracks and legal wagering posts.',
        dx: 0, dy: 22, danger: 2, state: 'discovered', tags: ['road', 'combat'],
        secret: 'Unsanctioned Backdraft scouts watch the highway from a ridge at dusk.',
      },
      {
        name: 'Europa Border Outpost',
        locationType: 'Frontier Outpost',
        description: 'A windswept relay station west of the Elemia Highway marking the overland approach toward the Western Continent of Europa.',
        dx: -26, dy: 22, danger: 2, state: 'rumored', tags: ['faction', 'trade', 'rumors'],
        secret: 'An old Zoid geneticist trades field notes on Energy Cocoon evolution here.',
        connectToNames: ['Elemia Desert Highway'],
      },
      {
        name: 'Buried Zoidian Ruins',
        locationType: 'Ancient Zoidian Ruin',
        description: 'Weathered metallic arches half-swallowed by red dunes southwest of Elemia. Your Zoid Core pulses steadily in response to the buried Zoid Eve resonance.',
        dx: -26, dy: 38, danger: 3, state: 'rumored', tags: ['organoid', 'lore', 'secret'],
        secret: 'A dormant Organoid cocoon rests inside the sealed lower chamber.',
        connectToNames: ['Europa Border Outpost', 'Elemia Desert Highway'],
      },
      {
        name: 'Elemia Scrapyard Basin',
        locationType: 'Scrapyard Canyon',
        description: 'A sprawling canyon east of the desert highway littered with century-old war wrecks, salvage cranes, and independent scavengers.',
        dx: 26, dy: 22, danger: 3, state: 'discovered', tags: ['salvage', 'combat', 'craft'],
        secret: 'An intact, faintly humming Zoid Core is wedged inside a wrecked Command Wolf.',
        connectToNames: ['Elemia Desert Highway'],
      },
      {
        name: 'Nyx Ferry Crossing',
        locationType: 'Sea Crossing',
        description: 'Heavy-lift transport docks on the Daras Sea coast southeast of Elemia, ferrying Zoid teams across toward the Dark Continent of Nyx.',
        dx: 26, dy: 38, danger: 4, state: 'rumored', tags: ['transit', 'boss', 'faction'],
        secret: 'An Imperial-era Geno Saurer is slated for an off-the-books transport tonight.',
        connectToNames: ['Elemia Scrapyard Basin'],
      },
    ],
    npcs: [
      { name: 'Jules', role: 'Zoid Mechanic', personality: 'Practical, blunt, listens to Zoid Cores before listening to pilots.', appearance: 'Grease-stained coveralls, Zoid Tool Kit slung over one shoulder.', disposition: 10, memory: 'Checked your Zoid Core heartbeat on the New Helic registration pad.' },
      { name: 'Marcus', role: 'ZBC Judge Liaison', personality: 'Fair, dry-humored veteran who enforces the No-Target-Zone cockpit rule strictly.', appearance: 'Crisp ZBC vest, datapad displaying Class C pairings.', disposition: 10, memory: 'Logged your Class C registration at New Helic City.' },
    ],
    quest: {
      title: 'Class C Debut',
      description: 'You are officially registered as a Class C pilot in New Helic City (1,000 Credits per win, 20 wins to reach Class B). Check your Zoid with Jules or head North to the Delpoi Sanctioned Battlefield.',
      objectives: ['Speak with Jules or Marcus at ZBC Plaza', 'Enter a Class C match at Delpoi Sanctioned Battlefield (North)'],
    },
    openingNarrative: 'Morning sun glints off the steel registration pads of New Helic City on Central Continent Delpoi. Your Zoid settles onto its haunches with a low metallic sigh, its living Zoid Core humming steadily behind the chest plating.\n\nTo the west stands the Republic Zoid Outfitter, to the east sits a massive Hover Cargo launchpad, and to the north stretch the boundary pylons of the Delpoi Sanctioned Battlefield. Mechanic Jules taps your Zoid’s leg strut with a wrench. "Core’s strong, armor’s serviceable," she calls up to your cockpit. Beside the standings board, ZBC Liaison Marcus checks his datapad. "Class C pays a thousand Credits a win—remember, cockpits are a strict No-Target Zone. Ready to take a match?"',
    openingSuggestions: [
      'Talk to Jules about armor tiers, Zoid Tool Kits, and tuning',
      'Ask Marcus about today’s Class C challengers and ZBC rules',
      'Head North to the Delpoi Sanctioned Battlefield for a Class C match',
      'Walk East to the Hover Cargo Launchpad to inspect CAS swap bays',
    ],
  },

  cyberpunk: {
    regionName: '2045 Night City (Time of the Red)',
    storyArc: {
      act: 1,
      premise: 'Rent on your cargo-container cube is due in three days, and the crimson skies of 2045 Night City are thick with dust. A Fixer just pinged your Agent to meet in a private booth at The Afterlife.',
      mainAntagonist: 'Militech black-ops cleaners and Maelstrom boosters fighting over a pre-DataKRASH data vault in the Hot Zone',
      currentGoal: 'Hear the Fixer’s contract at The Afterlife, check the Watson Night Market or Ripperdoc, and build your Eurobucks and Street Rep.',
      openThreads: [
        'What pre-war corporate cargo vanished off the Watson Industrial Docks?',
        'Why is Militech quietly paying scavengers to stay out of the Hot Zone?',
      ],
    },
    hub: {
      name: 'The Afterlife (Upper Marina)',
      locationType: 'Edgerunner Bar',
      description: 'Night City’s legendary edgerunner lounge tucked inside a converted morgue. Crimson neon bathes private Fixer booths while Solos and Netrunners trade rumors over synth-beer.',
      secret: 'The bartender keeps an encrypted dead-drop terminal behind the ice machine.',
      tags: ['hub', 'rumors', 'rest', 'social'],
    },
    neighbors: [
      {
        name: 'Watson Night Market',
        locationType: 'Night Market',
        description: 'A pop-up bazaar of tarp-covered stalls north of the Marina where Fixers hawk scarce weapons, Light Armorjack, kibble, and pre-war microchips.',
        dx: 0, dy: -22, danger: 2, state: 'discovered', tags: ['trade', 'fixer', 'rumors'],
        secret: 'A back-room stall carries a clean 9-slot Cyberdeck for anyone with Fixer cred.',
      },
      {
        name: 'Little Europe Clinic',
        locationType: 'Ripperdoc & Therapy Clinic',
        description: 'A clean, tile-lined clinic east in Little Europe run by a veteran Medtech who repairs ablated Armorjack, installs chrome, and runs Humanity Therapy.',
        dx: 24, dy: 0, danger: 1, state: 'discovered', tags: ['healing', 'chrome', 'therapy'],
        secret: 'Kenji treats edgerunners off Trauma Team’s radar—for the right Eurobucks.',
      },
      {
        name: 'Heywood Cargo Stacks',
        locationType: 'Container Housing',
        description: 'Towering stacks of converted shipping containers west of the Marina packed with street crews, Tech workshops, and Nomad mechanics.',
        dx: -24, dy: 0, danger: 2, state: 'discovered', tags: ['tech', 'craft', 'social'],
        secret: 'An Aldecaldos mechanic in Stack 4 upgrades vehicles and Armorjack quietly.',
      },
      {
        name: 'Watson Industrial Docks',
        locationType: 'Booster Gang Turf',
        description: 'Rusted cranes and flooded warehouses northwest along the bay, patrolled by heavily chromed Maelstrom boosters.',
        dx: -24, dy: -22, danger: 3, state: 'discovered', tags: ['combat', 'salvage', 'faction'],
        secret: 'A hijacked Militech shipping container sits wired to a local NET Access Point.',
        connectToNames: ['Watson Night Market', 'Heywood Cargo Stacks'],
      },
      {
        name: 'New Westbrook Executive Zone',
        locationType: 'Corp NET Architecture',
        description: 'Walled corporate towers and guarded checkpoints northeast of the Marina where Militech and Continental Brands house their elite.',
        dx: 24, dy: -22, danger: 4, state: 'rumored', tags: ['net', 'dungeon', 'loot'],
        secret: 'A maintenance relay in the parking garage gives Netrunners direct access to Floor 1.',
        connectToNames: ['Watson Night Market', 'Little Europe Clinic'],
      },
      {
        name: 'The Hot Zone (Arasaka Ruins)',
        locationType: 'Hot Zone Salvage Vault',
        description: 'The radiation-scarred rubble of the 2023 AHQ bombing south of the Marina. Scavengers and corporate recovery teams clash over buried pre-war vaults.',
        dx: 0, dy: 24, danger: 4, state: 'rumored', tags: ['secret', 'boss', 'loot'],
        secret: 'An intact pre-DataKRASH server bunker still hums beneath the collapsed plaza.',
      },
      {
        name: 'Old Combat Zone',
        locationType: 'Booster Gang Turf',
        description: 'Lawless, neon-scarred ruins in South Night City where NCPD rarely rolls without Max-Tac backup.',
        dx: -24, dy: 24, danger: 3, state: 'discovered', tags: ['combat', 'faction', 'salvage'],
        secret: 'A downed Trauma Team AV-4 beacon is still pinging inside a collapsed parking deck.',
        connectToNames: ['The Hot Zone (Arasaka Ruins)', 'Heywood Cargo Stacks'],
      },
      {
        name: 'University Trauma Pad',
        locationType: 'Trauma Pad & Media Hub',
        description: 'Rebuilt rooftops southeast of the Marina where Trauma Team AV-4s lift off and Media reporters broadcast onto the Night City Data Pool.',
        dx: 24, dy: 24, danger: 2, state: 'discovered', tags: ['healing', 'lore', 'rumors'],
        secret: 'A whistleblower from Militech is waiting near the Data Pool relay terminal.',
        connectToNames: ['The Hot Zone (Arasaka Ruins)', 'Little Europe Clinic'],
      },
      {
        name: 'The Badlands Highway',
        locationType: 'Nomad Motorpool',
        description: 'Sun-scorched red dust highway stretching far west outside Night City’s checkpoints, patrolled by Aldecaldos Nomad convoys.',
        dx: -42, dy: 0, danger: 3, state: 'rumored', tags: ['transit', 'trade', 'combat'],
        secret: 'A hidden Nomad supply cache sits buried beneath mile-marker 19.',
        connectToNames: ['Heywood Cargo Stacks'],
      },
    ],
    npcs: [
      { name: 'Nadia', role: 'Fixer', personality: 'Calm, sharp-eyed Operator who pays on time and expects zero sloppy Heat.', appearance: 'Armored trenchcoat, subtle silver Cybereye, encrypted Agent on the table.', disposition: 10, memory: 'Pinged your Agent to meet in Booth 3 at The Afterlife.' },
      { name: 'Kenji', role: 'Ripperdoc', personality: 'Dry, steady-handed Medtech who prefers clean chrome and sane patients.', appearance: 'Clean gray coat, cybernetic magnifying loupe, Trauma kit.', disposition: 10, memory: 'Drinking synth-coffee at the bar before his shift in Little Europe.' },
    ],
    quest: {
      title: 'Time of the Red — First Gig',
      description: 'Rent is due in three days. Hear Nadia’s contract in Booth 3 at The Afterlife, check the Watson Night Market to the North, or visit Kenji’s clinic to the East.',
      objectives: ['Speak with Nadia in Booth 3 at The Afterlife', 'Investigate the Watson Night Market or Industrial Docks'],
    },
    openingNarrative: 'Crimson twilight bleeds through the rain-streaked glass above The Afterlife’s subterranean entrance. Inside, bass thrums softly from the speakers while Solos, Netrunners, and Fixers cut deals over synth-beer.\n\nIn Booth 3, Fixer Nadia slides a burner datashard across the scratched table. "You made it. Good," she says smoothly, tapping her Agent. "A Militech crate went missing off the Watson Docks to the north—Maelstrom grabbed it before the corp cleaners showed up. Pull the drive inside and I’ll wire you five hundred Eurobucks, no questions asked. Or hit the Watson Night Market first if you need iron."',
    openingSuggestions: [
      'Ask Nadia for details on the Militech crate and Maelstrom crew',
      'Negotiate the Eurobuck payout or ask about Night Market contacts',
      'Head North to the Watson Night Market to gear up',
      'Talk to Ripperdoc Kenji at the bar about Armorjack and chrome',
    ],
  },

  scifi: {
    regionName: 'Kepler Outpost',
    storyArc: {
      act: 1,
      premise: 'Your ship is docked for refueling at a quiet rim station. The docking master just froze your departure clearance over an unpaid customs hold—unless you help sort out a missing cargo shuttle.',
      mainAntagonist: 'A ruthless rim salvage syndicate',
      currentGoal: 'Clear your docking hold, earn Solaris, and find out what happened to the overdue shuttle.',
      openThreads: ['Why did the shuttle lose comms near the outer asteroid ring?'],
    },
    hub: {
      name: 'Station Kestrel — Deck 4',
      locationType: 'Orbital Station',
      description: 'A cramped, practical transit concourse smelling of ozone, stale coffee, and machine oil. Viewports look out onto drifting ice asteroids.',
      secret: 'An old maintenance terminal still has unlocked station docking logs.',
      tags: ['hub', 'trade', 'rest'],
    },
    neighbors: [
      { name: 'Outer Asteroid Drift', locationType: 'Derelict Sector', description: 'Tumbling ice rocks north of the station where the overdue shuttle last pinged.', dx: 0, dy: -26, danger: 3, state: 'discovered', tags: ['salvage', 'combat'], secret: 'The shuttle’s black box is still broadcasting on a tight-beam frequency.' },
      { name: 'Refinery Dock B', locationType: 'Mining Dock', description: 'Heavy cargo bays east along the ring where ice-miners trade ore and fuel.', dx: 28, dy: 0, danger: 2, state: 'discovered', tags: ['faction', 'resources'], secret: 'A dockhand saw an unmarked gunship tailing the shuttle.' },
      { name: 'Customs Gate', locationType: 'Transit Gate', description: 'The main Concordat checkpoint west of the concourse.', dx: -28, dy: 0, danger: 2, state: 'rumored', tags: ['transit', 'faction'], secret: 'The shift supervisor takes quiet bribes for clean manifests.' },
    ],
    npcs: [
      { name: 'Elena', role: 'Docking Master', personality: 'Overworked, sharp, fair if you don’t lie to her.', appearance: 'Greasy utility vest, cracked tablet clipped to belt.', disposition: 0, memory: 'Put a temporary hold on your ship’s undocking clamps.' },
      { name: 'Dax', role: 'Cargo Pilot', personality: 'Relaxed, observant, knows every bar on the rim.', appearance: 'Worn flight jacket, mug of bitter synth-caf.', disposition: 10, memory: 'Sitting at the next table watching your argument with customs.' },
    ],
    quest: {
      title: 'Cleared for Departure',
      description: 'Get your docking hold lifted by earning credits or checking on an overdue mining shuttle near the asteroid drift.',
      objectives: ['Talk to Elena about the docking hold', 'Ask Dax what he knows about the outer drift'],
    },
    openingNarrative: 'The air recyclers hum overhead on Deck 4 of Station Kestrel. Through the thick viewport, ice asteroids turn slowly in the black.\n\nDocking Master Elena taps your ship’s manifest on her tablet and sighs. "Fuel bill’s paid, but customs flagged your transponder. I can clear it tonight if you run a quick check on an overdue ore shuttle North in the drift—otherwise you’re paying storage fees till Friday." At the next table, a pilot named Dax raises his mug quietly in your direction.',
    openingSuggestions: [
      'Ask Elena what the shuttle was carrying and what she’s paying',
      'Walk over to Dax and ask what is really going on in the drift',
      'Try to negotiate or bluff Elena into lifting the hold now',
      'Head East to Refinery Dock B to ask the miners about the shuttle',
    ],
  },

  cosmic_horror: {
    regionName: 'Blackwater Parish',
    storyArc: {
      act: 1,
      premise: 'You took the evening train to the foggy coastal village of Blackwater after receiving an unsigned letter about your missing colleague. The town is unusually quiet, and the harbor fog hasn’t lifted in four days.',
      mainAntagonist: 'A secretive maritime cult hiding behind respectable town elders',
      currentGoal: 'Trace your colleague’s last steps through Blackwater without drawing the wrong kind of attention.',
      openThreads: ['Where did your colleague stay before disappearing?'],
    },
    hub: {
      name: 'The Salt Lantern Inn',
      locationType: 'Boarding House',
      description: 'A quiet timber inn smelling of damp wool, coal smoke, and boiled fish. Rain ticks softly against leaded windows.',
      secret: 'The guestbook has a page cleanly sliced out from three nights ago.',
      tags: ['hub', 'rest', 'clues'],
    },
    neighbors: [
      { name: 'North Cliff Lighthouse', locationType: 'Lighthouse', description: 'A lonely gray stone tower north above the breakers.', dx: 0, dy: -26, danger: 3, state: 'discovered', tags: ['secret', 'combat'], secret: 'Strange chalk markings cover the basement stairs.' },
      { name: 'Old Timber Wharf', locationType: 'Wharf', description: 'Fog-wrapped fishing piers east of the village where trawlers creak in the dark.', dx: 28, dy: 0, danger: 2, state: 'discovered', tags: ['rumors', 'investigation'], secret: 'A locked bait-shed holds your colleague’s leather satchel.' },
      { name: 'Parish Archives', locationType: 'Old Library', description: 'A damp stone hall west of the square storing a century of shipping logs.', dx: -28, dy: 0, danger: 2, state: 'rumored', tags: ['lore', 'clues'], secret: 'Old parish records mention three identical disappearances in 1889.' },
    ],
    npcs: [
      { name: 'Agnes', role: 'Innkeeper', personality: 'Polite, guarded, nervous whenever outsiders ask about the harbor.', appearance: 'Dark wool dress, brass key ring at waist.', disposition: 5, memory: 'Checked you into room four tonight.' },
      { name: 'Arthur', role: 'Village Doctor', personality: 'Tired, sharp-minded, quietly worried about the town.', appearance: 'Tweed coat, spectacles, leather medical bag.', disposition: 5, memory: 'Having tea alone by the inn fireplace.' },
    ],
    quest: {
      title: 'The Missing Colleague',
      description: 'Find out where your colleague stayed and what they were looking for in Blackwater.',
      objectives: ['Ask Agnes about recent guests at the inn', 'Speak with Doctor Arthur by the fire'],
    },
    openingNarrative: 'Thick sea fog presses against the leaded glass of The Salt Lantern Inn. Your coat is still damp from the walk up from the train platform, and the coal fire barely keeps the chill off the parlor.\n\nBehind the desk, innkeeper Agnes closes the guest register a little too quickly as you approach. Across the room, an older man in a tweed coat—the local doctor, Arthur—lowers his newspaper and studies you quietly over his spectacles.',
    openingSuggestions: [
      'Ask Agnes politely if your colleague stayed here this week',
      'Sit near the fire and introduce yourself to Doctor Arthur',
      'Wait for Agnes to step away and glance at the guest register',
      'Head East into the fog to look around Old Timber Wharf',
    ],
  },

  post_apoc: {
    regionName: 'Rust Basin',
    storyArc: {
      act: 1,
      premise: 'You limped into Outpost Tanker on your last half-canteen of clean water. The settlement’s main pump is sputtering, and locals are offering good Caps for anyone willing to scavenge a replacement valve from the highway.',
      mainAntagonist: 'A motorized raider crew eyeing the outpost’s wells',
      currentGoal: 'Earn clean water, supplies, and trust in Outpost Tanker.',
      openThreads: ['Who cut the outpost’s perimeter alarm wire last night?'],
    },
    hub: {
      name: 'Outpost Tanker',
      locationType: 'Scrap Outpost',
      description: 'A sun-baked trading settlement built around the rusted hull of a dry-docked freighter. Corrugated awnings shade a dusty market strip.',
      secret: 'An old maintenance locker holds a working shortwave radio.',
      tags: ['hub', 'trade', 'rest'],
    },
    neighbors: [
      { name: 'Broken Overpass', locationType: 'Highway Wreckage', description: 'Collapsed concrete highway north of town dotted with sun-bleached trucks.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['salvage', 'ambush'], secret: 'An intact pump valve sits inside an overturned utility van.' },
      { name: 'Wellhouse #2', locationType: 'Water Cistern', description: 'The sputtering aquifer pump east of the hull, guarded by two tired locals.', dx: 28, dy: 0, danger: 1, state: 'discovered', tags: ['survival'], secret: 'The broken coupling wasn’t wear—it was pried loose.' },
      { name: 'Sunken Shelter', locationType: 'Sealed Bunker', description: 'A half-buried concrete hatch west in the dry wash.', dx: -28, dy: 0, danger: 3, state: 'rumored', tags: ['dungeon', 'loot'], secret: 'Backup batteries still hold a charge inside.' },
    ],
    npcs: [
      { name: 'Rhea', role: 'Scrap Mechanic', personality: 'Direct, dry-humored, respects people who keep their word.', appearance: 'Welding goggles, patched canvas vest, wrench in hand.', disposition: 10, memory: 'Saw you trade your last scrap for water at the gate.' },
      { name: 'Cole', role: 'Gate Guard', personality: 'Alert, cynical, tired of raider scouts.', appearance: 'Dusty scarf, bolt-action rifle slung over shoulder.', disposition: 0, memory: 'Checked your gear when you walked into town.' },
    ],
    quest: {
      title: 'Dry Wells',
      description: 'Rhea needs a heavy pressure valve from the Broken Overpass to keep the town’s water flowing.',
      objectives: ['Talk to Rhea about the broken pump', 'Scavenge the Broken Overpass to the North'],
    },
    openingNarrative: 'Dry wind rattles the corrugated metal awnings of Outpost Tanker. You lean against the shaded hull, rationing the last warm swallow from your canteen while the settlement’s water pump coughs and grinds in the distance.\n\nA mechanic named Rhea sets down a heavy wrench on her workbench and looks you over. "You look like you can walk a mile without keeling over," she says. "Need Caps and clean water? I’ve got a salvage job North on the overpass."',
    openingSuggestions: [
      'Ask Rhea what she needs from the overpass and what it pays',
      'Walk East to Wellhouse #2 to inspect the sputtering pump yourself',
      'Talk to gate guard Cole about raider movement nearby',
      'Head straight North to scavenge the Broken Overpass',
    ],
  },

  western: {
    regionName: 'Red Gulch',
    storyArc: {
      act: 1,
      premise: 'You rode into the dusty cattle town of Red Gulch with ten dollars in your pocket and a tired horse. The saloon is unusually tense—two hired riders just threatened the town sheriff on Main Street.',
      mainAntagonist: 'A ruthless land baron hiring gunmen to push out local ranchers',
      currentGoal: 'Decide which side of the fence you stand on in Red Gulch—or profit off both.',
      openThreads: ['Who hired the gunmen drinking at the back table?'],
    },
    hub: {
      name: 'The Copper Spur Saloon',
      locationType: 'Saloon',
      description: 'Creaking floorboards, warm whiskey, ceiling fans turning lazily above four poker tables.',
      secret: 'The back storeroom opens straight onto the livery alley.',
      tags: ['hub', 'rumors', 'rest'],
    },
    neighbors: [
      { name: 'Red Gulch Depot', locationType: 'Railroad Depot', description: 'A sun-bleached wooden train platform and telegraph office north of Main Street.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['faction', 'transit'], secret: 'A telegraph wire mentions a payroll shipment arriving tomorrow.' },
      { name: 'Old Silver Mine', locationType: 'Mine', description: 'Timber-shored tunnels east in the red hills, quiet since the vein dried up.', dx: 28, dy: 0, danger: 3, state: 'rumored', tags: ['dungeon', 'combat'], secret: 'Stolen cattle brands and fresh boot tracks lead inside.' },
      { name: 'Coyote Pass', locationType: 'Canyon Road', description: 'A narrow red-rock trail west out of town.', dx: -28, dy: 0, danger: 2, state: 'discovered', tags: ['road', 'ambush'], secret: 'Riders watch the road from the high ridge.' },
    ],
    npcs: [
      { name: 'Mae', role: 'Saloon Owner', personality: 'Cool-headed, sharp-tongued, misses nothing.', appearance: 'Rolled sleeves, brass apron clip, steady eyes.', disposition: 5, memory: 'Poured your whiskey when you stepped in from the dust.' },
      { name: 'Wyatt', role: 'Town Sheriff', personality: 'Stubborn, tired, outnumbered.', appearance: 'Worn leather vest, dented tin star, dusty hat.', disposition: 5, memory: 'Sitting near the front window watching the street.' },
    ],
    quest: {
      title: 'Trouble on Main Street',
      description: 'Red Gulch is a powder keg. Talk to Mae or Sheriff Wyatt to see who is paying—and who is looking for a fight.',
      objectives: ['Talk to Mae at the bar or Sheriff Wyatt', 'Check the Railroad Depot to the North'],
    },
    openingNarrative: 'Dust hangs in the afternoon light inside The Copper Spur Saloon. The floorboards creak under your boots as you step up to the mahogany bar.\n\nSaloon owner Mae slides a glass across the wood without asking. "Quiet afternoon—for now," she mutters, nodding toward the front window where Sheriff Wyatt sits alone with a cold cup of coffee. In the back corner, two dusty hired riders talk low over a deck of cards.',
    openingSuggestions: [
      'Ask Mae quietly who the two riders in the corner work for',
      'Walk over and introduce yourself to Sheriff Wyatt',
      'Pull up a chair at the back poker table and size up the riders',
      'Step outside and walk North to the Railroad Depot',
    ],
  },

  superhero: {
    regionName: 'Midtown — Apex City',
    storyArc: {
      act: 1,
      premise: 'Night patrol over Midtown is quiet until a low-band police call reports a silent alarm at a biotech warehouse three blocks north—no sirens, no backup yet.',
      mainAntagonist: 'A shadowy tech broker arming street crews with stolen prototypes',
      currentGoal: 'Respond to the silent alarm, keep your cover intact, and trace who is behind the break-ins.',
      openThreads: ['Why did someone cut the police dispatch feed on 5th Street?'],
    },
    hub: {
      name: 'Midtown Bell-Tower Loft',
      locationType: 'Rooftop Safehouse',
      description: 'A dim, rain-streaked rooftop loft overlooking neon avenues, stocked with a workbench and a crackling police scanner.',
      secret: 'An encrypted city frequency just picked up a local jamming signal.',
      tags: ['hub', 'rest', 'craft'],
    },
    neighbors: [
      { name: '5th Street Biotech Warehouse', locationType: 'Warehouse', description: 'A dark brick warehouse north of your tower with a shattered skylight.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['combat', 'clues'], secret: 'A dropped delivery manifest points to the harbor docks.' },
      { name: 'City Hall Plaza', locationType: 'Plaza', description: 'Floodlit marble steps east of Midtown where late-shift reporters hang around.', dx: 28, dy: 0, danger: 1, state: 'discovered', tags: ['public', 'rumors'], secret: 'Reporter Elena has been tracking the same string of break-ins.' },
      { name: 'Harbor Foundry', locationType: 'Industrial Dock', description: 'A quiet shipping pier west by the river.', dx: -28, dy: 0, danger: 3, state: 'rumored', tags: ['dungeon', 'tech'], secret: 'A black-market auction is scheduled here tomorrow night.' },
    ],
    npcs: [
      { name: 'Elena', role: 'Crime Reporter', personality: 'Sharp, fearless, always chasing the real story.', appearance: 'Dark raincoat, press badge, notebook in hand.', disposition: 10, memory: 'Left you a tip on your burner line earlier tonight.' },
      { name: 'Captain Cross', role: 'Police Captain', personality: 'Gruff, honest, tired of red tape.', appearance: 'Weathered uniform, radio mic on shoulder.', disposition: 5, memory: 'Knows you patrol Midtown.' },
    ],
    quest: {
      title: 'Silent Alarm on 5th',
      description: 'Someone tripped a silent alarm at the 5th Street Biotech Warehouse without drawing regular squad cars.',
      objectives: ['Check the 5th Street Warehouse to the North', 'Compare notes with Elena or Captain Cross'],
    },
    openingNarrative: 'Rain mists off the ledges outside your Midtown Bell-Tower Loft. Far below, yellow cabs streak across wet asphalt while your police scanner hisses softly on the workbench.\n\nA quiet dispatch clicks through: *"Silent alarm, 5th Street Biotech, three blocks North. Patrols are tied up downtown."* On your burner phone, a text from reporter Elena blinks once: *"Tell me you heard that. I’m heading to City Hall Plaza East if you want what I dug up on that building."*',
    openingSuggestions: [
      'Drop off the roof and head North to the 5th Street Warehouse',
      'Meet Elena at City Hall Plaza to the East first',
      'Tune your scanner to see why regular police patrols were pulled away',
      'Check your gear and prepare before moving out',
    ],
  },

  historical_intrigue: {
    regionName: 'The Grand Canal',
    storyArc: {
      act: 1,
      premise: 'Fog hangs thick over the Venetian canals as you arrive with a sealed letter of introduction—and a warning that your patron has vanished before dawn.',
      mainAntagonist: 'A rival noble house maneuvering for the senate seat',
      currentGoal: 'Find out what happened to your patron before his enemies notice you are in the city.',
      openThreads: ['Who intercepted your patron’s gondola last night?'],
    },
    hub: {
      name: 'Caffè della Maschera',
      locationType: 'Coffeehouse',
      description: 'A candlelit canal-side room smelling of roasted coffee, damp stone, and ink. Quiet conversations stop when strangers pass.',
      secret: 'The back door opens onto a narrow private canal landing.',
      tags: ['hub', 'rumors', 'social'],
    },
    neighbors: [
      { name: 'Palazzo Contarini', locationType: 'Noble Palazzo', description: 'A tall marble residence north along the canal, its windows lit for an evening reception.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['court', 'espionage'], secret: 'Your patron’s secretary is hiding in the courtyard.' },
      { name: 'San Marco Cloister', locationType: 'Cloister', description: 'Quiet stone arcades east of the square where clerks and priests trade letters.', dx: 28, dy: 0, danger: 2, state: 'rumored', tags: ['lore', 'secret'], secret: 'A forged shipping decree is locked in the sacristy.' },
      { name: 'Gondola Wharf', locationType: 'Wharf', description: 'Lantern-lit stone steps west by the water.', dx: -28, dy: 0, danger: 2, state: 'discovered', tags: ['transit'], secret: 'A boatman witnessed last night’s ambush.' },
    ],
    npcs: [
      { name: 'Bianca', role: 'Court Courier', personality: 'Witty, composed, always weighing what information is worth.', appearance: 'Dark velvet cloak, silver ring, watchful smile.', disposition: 5, memory: 'Noticed the wax seal on your letter.' },
      { name: 'Lorenzo', role: 'Fencing Instructor', personality: 'Proud, practical, loyal to coin and skill.', appearance: 'Scarred cheekbone, worn rapier at hip.', disposition: 5, memory: 'Drinking espresso near the window.' },
    ],
    quest: {
      title: 'The Missing Patron',
      description: 'Your patron vanished hours before your arrival. Gather quiet answers before the night watch starts asking names.',
      objectives: ['Speak with Bianca or Lorenzo at the coffeehouse', 'Visit Palazzo Contarini to the North'],
    },
    openingNarrative: 'Lantern light ripples across the dark water outside Caffè della Maschera. You sit near the back wall with a small cup of bitter coffee and an unopened letter of introduction tucked inside your coat.\n\nAt the next table, a sharp-eyed woman named Bianca glances at the wax seal peeking from your cuff. "If that letter is for Lord Contarini," she says softly, "you’re a few hours late. His gondola came back empty at dawn."',
    openingSuggestions: [
      'Ask Bianca quietly what she knows about Lord Contarini',
      'Keep your cards close and ask who else is looking for him',
      'Speak with the scarred swordsman Lorenzo by the window',
      'Finish your coffee and walk North toward Palazzo Contarini',
    ],
  },

  noir_mystery: {
    regionName: 'Rainy Row',
    storyArc: {
      act: 1,
      premise: 'Rain beats against your second-floor office window late on a Tuesday night. A woman in a soaked coat just knocked on your frosted glass door with a missing-person photo and fifty bucks.',
      mainAntagonist: 'A corrupt precinct captain covering for a local nightclub owner',
      currentGoal: 'Hear your client’s story and decide whether to take the case.',
      openThreads: ['Why did the police refuse to file a missing-person report?'],
    },
    hub: {
      name: 'Your P.I. Office',
      locationType: 'Detective Office',
      description: 'A cramped second-floor room with a squeaky ceiling fan, a battered oak desk, and neon blinking red through the venetian blinds.',
      secret: 'Your bottom drawer holds an old precinct phone directory.',
      tags: ['hub', 'rest', 'clues'],
    },
    neighbors: [
      { name: 'The Blue Note Lounge', locationType: 'Jazz Club', description: 'A smoky basement club north on 4th Street where the missing man was last seen.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['social', 'rumors'], secret: 'The bartender keeps an unclaimed brass key behind the register.' },
      { name: 'City Morgue', locationType: 'Morgue', description: 'Quiet brick basement east downtown where your old friend Arthur works the night shift.', dx: 28, dy: 0, danger: 1, state: 'discovered', tags: ['clues', 'lore'], secret: 'An unidentified John Doe came in from the docks last night.' },
      { name: '4th Street Warehouse', locationType: 'Warehouse', description: 'A dark brick freight depot west by the river.', dx: -28, dy: 0, danger: 3, state: 'rumored', tags: ['combat', 'secret'], secret: 'A black sedan with a dented fender is parked inside.' },
    ],
    npcs: [
      { name: 'Nora', role: 'Client', personality: 'Composed on the outside, terrified underneath.', appearance: 'Soaked wool coat, creased photograph in hand.', disposition: 10, memory: 'Knocked on your office door at midnight.' },
      { name: 'Arthur', role: 'Night Coroner', personality: 'Dry, honest, hates dirty cops.', appearance: 'Spectacles, rumpled collar.', disposition: 10, memory: 'Old friend from your precinct days.' },
    ],
    quest: {
      title: 'The Midnight Client',
      description: 'Nora’s brother vanished after leaving The Blue Note Lounge last night, and the precinct told her to stop asking questions.',
      objectives: ['Question Nora in your office', 'Check The Blue Note Lounge to the North'],
    },
    openingNarrative: 'Rain streaks the frosted glass of your office door at half past eleven. Your coffee went cold an hour ago and the neon sign across the street buzzes in the dark.\n\nA crisp knock breaks the quiet. A woman in a rain-soaked coat steps inside before you can stand up, setting a creased photograph and two crumpled twenties on your blotter. "My name’s Nora," she says, keeping her voice steady. "My brother walked into The Blue Note North of here last night and didn’t come home. The cops laughed me out of the precinct. Are you working, or am I wasting my time?"',
    openingSuggestions: [
      'Take a close look at the photograph and ask Nora about her brother',
      'Ask why the precinct brushed her off',
      'Pocket the retainer and head North to The Blue Note Lounge',
      'Call your friend Arthur at the City Morgue (East) first',
    ],
  },

  custom: {
    regionName: 'The Borderlands',
    storyArc: {
      act: 1,
      premise: 'You arrive at a quiet crossroads settlement at the edge of charted territory, looking for work, rumors, and your next move.',
      mainAntagonist: 'An ambitious rival faction moving into the region',
      currentGoal: 'Get your bearings at the Crossroads, meet the locals, and chart your own path.',
      openThreads: ['What is drawing travelers toward the Northern Ruins?'],
    },
    hub: {
      name: 'Frontier Crossroads',
      locationType: 'Crossroads Hub',
      description: 'A lively trading post and inn where travelers swap rumors, supplies, and stories.',
      secret: 'An old map carved into the cellar beam marks a hidden cellar room.',
      tags: ['hub', 'rumors', 'rest'],
    },
    neighbors: [
      { name: 'Northern Ruins', locationType: 'Ruins', description: 'Weathered stone structures north along the old trail.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['dungeon', 'secret'], secret: 'A sealed door responds to a local crest.' },
      { name: 'Eastern Outpost', locationType: 'Outpost', description: 'A small timber watchpost east along the trade road.', dx: 28, dy: 0, danger: 2, state: 'discovered', tags: ['faction', 'trade'], secret: 'The captain is short on scouts.' },
      { name: 'Western Wilds', locationType: 'Wilds', description: 'Untamed hills stretching west beyond the road.', dx: -28, dy: 0, danger: 3, state: 'rumored', tags: ['explore', 'combat'], secret: 'A hidden camp overlooks the trail.' },
    ],
    npcs: [
      { name: 'Rowan', role: 'Guide', personality: 'Calm, practical, knows the surrounding trails well.', appearance: 'Travel-worn cloak, brass compass.', disposition: 10, memory: 'Greeted you at the crossroads.' },
      { name: 'Talia', role: 'Merchant', personality: 'Clever, observant, always open to a deal.', appearance: 'Dark vest, worn ledger.', disposition: 5, memory: 'Sizing up new arrivals.' },
    ],
    quest: {
      title: 'First Steps',
      description: 'Get your bearings at Frontier Crossroads and decide which lead to follow.',
      objectives: ['Speak with Rowan or Talia at the Crossroads', 'Explore the Northern Ruins or Eastern Outpost'],
    },
    openingNarrative: 'Evening settles over Frontier Crossroads. Lanterns flicker along the porch of the trading post as travelers unload packs and trade quiet news.\n\nA local guide named Rowan leans against the railing with a rolled map under one arm, while merchant Talia tallies supplies by the door. No one is rushing you—the frontier is wide open.',
    openingSuggestions: [
      'Ask Rowan what lies along the Northern road',
      'Talk trade and local news with Talia',
      'Look around the trading post for posted jobs',
      'Head North toward the Northern Ruins',
    ],
  },
};
