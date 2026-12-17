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
    openingNarrative: 'Evening settles over Greenhollow. Inside The Prancing Stag Inn, firelight warms the timber hall and quiet chatter drifts from a few occupied tables.\n\nBehind the oak bar, innkeeper Bram slides a mug of spiced ale across to you with an easy nod. "Long road in?" he asks.',
    openingSuggestions: [
      'Answer Bram and chat for a minute',
      'Look around the tavern to see who else is here',
      'Order a hot meal and ask about rooms',
      'Step outside to explore Greenhollow',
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
    openingNarrative: 'Late morning sun warms the pavement of Main Street in South City. Hover-cars hum past the crosswalk, and the scent of street noodles drifts from a corner stand.\n\nYou stand near the intersection with your gear slung over your shoulder, taking in the quiet buzz of the city.',
    openingSuggestions: [
      'Look around the intersection and nearby storefronts',
      'Walk West toward South City Dojo',
      'Stop by a local shop or street stand',
      'Sense the Ki signatures in the area',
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
    openingNarrative: 'Morning sun glints off the concrete pads of New Helic City’s ZBC Plaza. You bring your Zoid to a halt on Bay 4 and pop the cockpit canopy, letting the warm Delpoi breeze in.\n\nDown on the tarmac, a grease-stained mechanic named Jules looks up from her toolbox and gives you a brief wave. "First time registering in New Helic?" she calls up.',
    openingSuggestions: [
      'Climb down and answer Jules',
      'Look around the plaza and check out the other bays',
      'Run a quick check on your Zoid’s cockpit diagnostics',
      'Walk over toward the registration desk',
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
    openingNarrative: 'Crimson dusk bleeds through the rain-streaked glass above The Afterlife’s entrance. Inside, low bass thrums through the dimly lit room and synth-smoke hangs over the booths.\n\nYou take a stool near the bar and order a drink while the bartender sets a cold glass in front of you.',
    openingSuggestions: [
      'Look around The Afterlife and see who’s in the booths',
      'Chat with the bartender about what’s going on tonight',
      'Check your Agent for messages',
      'Step outside into the Upper Marina',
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
    openingNarrative: 'The air recyclers hum steadily overhead on Deck 4 of Station Kestrel. Through the thick viewport, ice asteroids drift slowly across the black.\n\nYou step off the boarding ramp onto the transit concourse, your ship freshly refueled behind you.',
    openingSuggestions: [
      'Look around Deck 4 and check the station boards',
      'Walk over to the docking desk to check your clearance',
      'Grab a synth-caf at the concourse counter',
      'Check your ship’s comms log',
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
    openingNarrative: 'Thick sea fog presses against the leaded glass of The Salt Lantern Inn. Your coat is still damp from the walk up from the train platform, and a small coal fire crackles in the parlor.\n\nBehind the front desk, innkeeper Agnes looks up from her ledger as the bell over the door stops ringing. "Evening," she says quietly. "Just in on the coastal train?"',
    openingSuggestions: [
      'Answer Agnes and ask for a room',
      'Look around the parlor',
      'Ask Agnes how long the harbor fog has been this thick',
      'Step back outside into Blackwater Parish',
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
    openingNarrative: 'Dry wind rattles the corrugated awnings of Outpost Tanker. You pause in the shade of the rusted freighter hull, shaking dust from your boots as traders pack up around the yard.\n\nA few paces away, a mechanic named Rhea sets down her wrench and glances over. "Hot stretch out there today," she remarks.',
    openingSuggestions: [
      'Answer Rhea and ask how the settlement is holding up',
      'Look around the market strip',
      'Check your canteen and pack',
      'Walk toward the outpost gate',
    ],
  },

  superhero: {
    regionName: 'Freedom City (M&M 3e)',
    storyArc: {
      act: 1,
      premise: 'You are a Power Level 10 hero operating out of Freedom Hall in Centennial Park. An AEGIS priority dispatch just flagged a Crime League ambush on an ASTRO Labs armored convoy on 5th Street—while SHADOW agents quietly probe the docks.',
      mainAntagonist: 'Overshadow’s SHADOW cabal and the Crime League coordinating a citywide tech heist',
      currentGoal: 'Answer the AEGIS dispatch at 5th Street, protect Public Trust, and uncover what SHADOW is building.',
      openThreads: [
        'What quantum prototype was inside the ASTRO Labs convoy on 5th Street?',
        'Why did Blackstone Prison’s security grid flicker for six seconds last night?',
      ],
    },
    hub: {
      name: 'Freedom Hall (Centennial Park)',
      locationType: 'Hero Headquarters',
      description: 'The gleaming glass-and-steel headquarters overlooking Centennial Park, housing the Freedom League Crime Computer, training gym, and AEGIS priority dispatch link.',
      secret: 'An encrypted SHADOW transmission bounced off the hall’s satellite dish ten minutes ago.',
      tags: ['hub', 'rest', 'craft', 'social'],
    },
    neighbors: [
      {
        name: 'Downtown — 5th Street Vault',
        locationType: 'Crime Scene Plaza',
        description: 'Glass skyscrapers north of Centennial Park where an ASTRO Labs armored convoy sits frozen in a sudden burst of ice and smoke.',
        dx: 0, dy: -22, danger: 2, state: 'discovered', tags: ['combat', 'crisis', 'clues'],
        secret: 'A dropped SHADOW transceiver links the heist directly to Harborfront Docks.',
      },
      {
        name: 'City Hall & Daily Herald',
        locationType: 'Civic Plaza',
        description: 'Floodlit marble steps east of the park where Daily Herald reporters, Mayor’s aides, and FCPD officers gather.',
        dx: 24, dy: 0, danger: 1, state: 'discovered', tags: ['public', 'faction', 'rumors'],
        secret: 'Reporter Elena Vance traced three shell companies buying up ASTRO Labs surplus.',
      },
      {
        name: 'ASTRO Labs Campus',
        locationType: 'ASTRO Labs Facility',
        description: 'High-security physics and biotech towers west of the park humming with prototype reactors and clean-room vaults.',
        dx: -24, dy: 0, danger: 2, state: 'discovered', tags: ['tech', 'craft', 'secret'],
        secret: 'Dr. Sterling’s locked vault holds an experimental Omni-Alloy stabilizer.',
      },
      {
        name: 'Harborfront Docks & AEGIS Pier',
        locationType: 'AEGIS Security Pier',
        description: 'Foggy shipping piers northwest on Freedom Bay where AEGIS inspects incoming meta-tech cargo.',
        dx: -24, dy: -22, danger: 3, state: 'discovered', tags: ['combat', 'faction', 'loot'],
        secret: 'SHADOW troopers are loading nullifier crates onto a stealth hydrofoil in Pier 7.',
        connectToNames: ['Downtown — 5th Street Vault', 'ASTRO Labs Campus'],
      },
      {
        name: 'Riverside Park & Lantern Hill',
        locationType: 'Mystic & Civilian District',
        description: 'Tree-lined brownstones and quiet park walkways northeast of Centennial Park—sitting atop an ancient mystic ley-line nexus.',
        dx: 24, dy: -22, danger: 2, state: 'discovered', tags: ['mystic', 'rumors', 'rest'],
        secret: 'An astral rift shimmers faintly behind the old Lantern Hill observatory.',
        connectToNames: ['Downtown — 5th Street Vault', 'City Hall & Daily Herald'],
      },
      {
        name: 'The Southside Foundry',
        locationType: 'Industrial District',
        description: 'Gritty brick warehouses south of Centennial Park where the Crime League hides stolen gear and recruits muscle.',
        dx: 0, dy: 24, danger: 3, state: 'discovered', tags: ['combat', 'dungeon', 'clues'],
        secret: 'A hidden freight elevator descends to a fortified Crime League war room.',
      },
      {
        name: 'Blackstone Prison Island',
        locationType: 'Supervillain Penitentiary',
        description: 'A fortified island fortress southwest in Freedom Bay built by AEGIS to hold costumed supervillains.',
        dx: -24, dy: 24, danger: 4, state: 'rumored', tags: ['boss', 'crisis', 'combat'],
        secret: 'Someone planted a remote nullifier-killer inside Generator Block C.',
        connectToNames: ['The Southside Foundry', 'ASTRO Labs Campus'],
      },
      {
        name: 'Freedom University',
        locationType: 'University & Archives',
        description: 'Ivy-draped stone halls southeast of the park housing rare arcane libraries and cutting-edge robotics labs.',
        dx: 24, dy: 24, danger: 1, state: 'discovered', tags: ['lore', 'tech', 'social'],
        secret: 'Professor Kaine’s private archive holds schematics for Overshadow’s armor.',
        connectToNames: ['The Southside Foundry', 'City Hall & Daily Herald'],
      },
      {
        name: 'Orbital Watchtower (Low Orbit)',
        locationType: 'Orbital HQ',
        description: 'A gleaming satellite platform floating high above Earth’s atmosphere, scanning for cosmic heralds and SHADOW bases.',
        dx: 0, dy: -42, danger: 4, state: 'rumored', tags: ['elevated', 'boss', 'tech'],
        secret: 'Deep-space sensors just logged an unidentified cosmic energy spike approaching Earth.',
        connectToNames: ['Downtown — 5th Street Vault'],
      },
    ],
    npcs: [
      { name: 'Elena Vance', role: 'Daily Herald Reporter', personality: 'Sharp, fearless Pulitzer-chaser who respects heroes who protect civilians.', appearance: 'Press badge, trenchcoat, live comm earpiece.', disposition: 10, memory: 'Pinged Freedom Hall with a tip about the 5th Street ambush.' },
      { name: 'Captain Cross', role: 'FCPD Liaison', personality: 'Gruff, honest veteran who trusts proven Freedom City heroes.', appearance: 'Crisp FCPD uniform, encrypted AEGIS radio on shoulder.', disposition: 10, memory: 'Relayed the priority ASTRO Labs convoy alert to Freedom Hall.' },
    ],
    quest: {
      title: 'Ambush on 5th Street',
      description: 'Crime League supervillains just froze an ASTRO Labs armored convoy north on 5th Street. Check in with Elena or Captain Cross, or fly straight North to intervene!',
      objectives: ['Respond to the 5th Street Vault ambush (North)', 'Trace who funded the ASTRO Labs heist'],
    },
    openingNarrative: 'Evening light pours through the tall windows of Freedom Hall overlooking Centennial Park. The headquarters is quiet except for the soft hum of the Crime Computer along the far wall.\n\nYou stand near the observation deck looking out over the Freedom City skyline as the streetlights flicker on.',
    openingSuggestions: [
      'Check the Crime Computer for active city alerts',
      'Look around Freedom Hall',
      'Step onto the launch deck for an evening patrol',
      'Check your commlink messages',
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
    openingNarrative: 'Rain streaks the frosted glass of your office door at half past eleven. Your coffee went cold an hour ago and the neon sign across the street buzzes in the dark.\n\nA quiet knock breaks the silence outside your door.',
    openingSuggestions: [
      'Call out for them to come in',
      'Get up and open the door yourself',
      'Look through the frosted glass first',
      'Check your desk drawer before answering',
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
    openingNarrative: 'Evening settles over Frontier Crossroads. Lanterns flicker along the timber porch of the trading post as a cool breeze drifts in from the hills.\n\nYou step onto the porch with your pack slung over one shoulder, looking in through the open doorway.',
    openingSuggestions: [
      'Step inside and look around the trading post',
      'Talk to someone on the porch',
      'Check the road signs at the crossroads',
      'Rest for a moment and take in the town',
    ],
  },
};
