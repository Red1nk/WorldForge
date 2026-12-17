import { GenreId, StoryArc, WorldLocation } from '../types/game';

export type CompassDir = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' | 'U' | 'D';

/**
 * Computes a TRUE, geographically consistent compass direction from `from` to `to`
 * based on their actual (x, y) map coordinates (and vertical 'elevated'/'underground' tags).
 * Guaranteed bidirectional: if B is North of A, then A is South of B!
 */
export function getCompassDirection(from: WorldLocation, to: WorldLocation): CompassDir {
  if (to.tags.includes('elevated') && !from.tags.includes('elevated')) return 'U';
  if (from.tags.includes('elevated') && !to.tags.includes('elevated')) return 'D';
  if (to.tags.includes('underground') && !from.tags.includes('underground')) return 'D';
  if (from.tags.includes('underground') && !to.tags.includes('underground')) return 'U';

  const dx = to.x - from.x;
  const dy = to.y - from.y; // y increases going South on SVG map
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI; // -180..180, 0 = East, -90 = North, 90 = South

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
    dx: number; // offset from hub (50, 50)
    dy: number;
    danger: number;
    state: 'discovered' | 'rumored';
    tags: string[];
    secret: string;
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
    regionName: 'The Ashfen Marches',
    storyArc: {
      act: 1,
      premise: 'A dying royal courier collapsed at your feet inside the Drowned Crow Tavern, pressing a wax-sealed iron key into your hand—just as Iron Lantern enforcers kicked the doors open looking for it.',
      mainAntagonist: 'Captain Garrick Vane of the Iron Lanterns',
      currentGoal: 'Survive the tavern shakedown and learn what the courier’s iron key unlocks.',
      openThreads: ['Who killed the courier?', 'What lies inside the Sunken Mill Vault?', 'Why are the barrows waking up?'],
    },
    hub: {
      name: 'The Drowned Crow Tavern',
      locationType: 'Tavern',
      description: 'A rain-lashed timber tavern smelling of peat smoke, wet wool, and cheap ale. Every patron keeps one hand near a blade.',
      secret: 'A loose hearthstone behind the bar hides a smuggler’s ledger naming corrupt Iron Lantern captains.',
      tags: ['hub', 'rest', 'rumors'],
    },
    neighbors: [
      { name: 'Old Millbridge', locationType: 'Toll Bridge', description: 'A fog-choked stone bridge north of town where Iron Lantern guards collect blood-tolls.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['road', 'faction'], secret: 'A flooded vault door sits beneath the northern bridge arch.' },
      { name: 'Smuggler’s Wharf', locationType: 'Wharf', description: 'Rotting river docks east of the tavern where the Red Ledger moves contraband by night.', dx: 28, dy: 0, danger: 2, state: 'discovered', tags: ['trade', 'crime'], secret: 'A river-barge captain knows who hired the courier.' },
      { name: 'Weeping Barrows', locationType: 'Barrow Crypt', description: 'Ancient moss-choked burial mounds west of town where cold blue lights have been seen.', dx: -28, dy: 0, danger: 3, state: 'rumored', tags: ['undead', 'dungeon'], secret: 'One of the seven oath-stones has been pried from its altar.' },
    ],
    npcs: [
      { name: 'Maren Ashford', role: 'Tavern Keeper', personality: 'Blunt, sharp-eyed veteran who cleans mugs with a rag and keeps a crossbow under the bar.', appearance: 'Gray-streaked hair, burned forearm, leather apron.', disposition: 10, memory: 'Saw the dying courier hand you the iron key.' },
      { name: 'Bram Dusk', role: 'Red Ledger Fence', personality: 'Sly, darkly funny smuggler who always knows who is paying for what.', appearance: 'Worn wool cloak, missing ring finger, crooked grin.', disposition: 0, memory: 'Noticed the wax seal on the key you took.' },
    ],
    quest: {
      title: 'The Dead Courier’s Key',
      description: 'The courier died whispering about a vault beneath Old Millbridge—and the Iron Lanterns want that key badly.',
      objectives: ['Question Maren or Bram about the wax-sealed key', 'Investigate Old Millbridge to the North'],
    },
    openingNarrative: 'Rain hammers the slate roof of The Drowned Crow Tavern. A mud-soaked courier just collapsed at your boots, pressing a cold, wax-sealed iron key into your palm. "Don’t let Vane take it—the vault under Millbridge—" he gasps before going still.\n\nBehind the bar, Maren Ashford quietly cocks a heavy crossbow. Across the room, a smuggler named Bram Dusk lowers his mug, eyeing the key with sudden greed. Outside, iron-shod boots splash toward the front door.',
    openingSuggestions: ['Hide the key and talk to Maren behind the bar', 'Ask Bram Dusk what the wax seal means', 'Inspect the dead courier’s satchel before the guards enter', 'Slip out the back toward Smuggler’s Wharf'],
  },

  dbz_mud: {
    regionName: 'West Sector (Earth)',
    storyArc: {
      act: 1,
      premise: 'Three high-speed pods tore through Earth’s atmosphere and slammed into the Northern Wasteland Crater. Scouters are spiking across the sector—and a Dragon Radar ping is pulsing right in the middle of the blast zone.',
      mainAntagonist: 'Commander Zora of the Galactic Tyrant Force',
      currentGoal: 'Check the Capsule Gravity Lab or head North to the Wasteland Crater before the Galactic Force secures the Dragon Ball.',
      openThreads: ['Who landed in the Northern Crater?', 'Gather the 7 Dragon Balls before the Galactic Force', 'Unlock higher Transformations through Gravity Training'],
    },
    hub: {
      name: 'West City — Capsule Plaza',
      locationType: 'Capsule Plaza',
      description: 'Gleaming dome skyscrapers, hover-cars, and Capsule Corp’s central courtyard. Fighters gather here to trade Zeni, tune scouters, and check Dragon Radars.',
      secret: 'An encrypted Capsule Corp terminal holds coordinates to a buried Red Ribbon lab.',
      tags: ['hub', 'rest', 'trade'],
    },
    neighbors: [
      { name: 'Northern Wasteland Crater', locationType: 'Wasteland Crater', description: 'A smoking canyon north of West City where three alien attack pods just touched down.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['combat', 'dragonball'], secret: 'A glowing Dragon Ball lies half-buried near the central crater rim.' },
      { name: 'World Martial Arts Grounds', locationType: 'Tournament Arena', description: 'The famed white-tiled tournament pavilion east of the city, buzzing with sparring fighters.', dx: 28, dy: 0, danger: 2, state: 'discovered', tags: ['arena', 'sparring'], secret: 'An old martial arts master tests worthy challengers in the back dojo.' },
      { name: 'Capsule Gravity Lab', locationType: 'Gravity Training Room', description: 'A reinforced training dome west of the plaza equipped with adjustable 10x–500x gravity plating.', dx: -28, dy: 0, danger: 1, state: 'discovered', tags: ['training', 'xp'], secret: 'Prototype weighted armor schematics sit on the workbench.' },
      { name: 'Korin’s Tower & Lookout', locationType: 'Lookout', description: 'A towering white pillar piercing the clouds high above the sacred land, home to Senzu Beans and ancient masters.', dx: 0, dy: 26, danger: 2, state: 'rumored', tags: ['elevated', 'training', 'healing'], secret: 'A hidden pouch of fresh Senzu Beans is guarded near the summit.' },
    ],
    npcs: [
      { name: 'Dr. Taro Brief', role: 'Capsule Engineer', personality: 'Fast-talking tech genius who tinkers with Dragon Radars while drinking espresso.', appearance: 'White lab coat over oil-stained jumpsuit, scouter on forehead.', disposition: 15, memory: 'Alerted you to the Dragon Radar ping in the Northern Crater.' },
      { name: 'Master Kori', role: 'Martial Arts Instructor', personality: 'Grinning old-school brawler who tests every stranger’s stance.', appearance: 'Sunburned veteran in a faded orange gi and weighted wristbands.', disposition: 10, memory: 'Noticed your rising Ki in Capsule Plaza.' },
    ],
    quest: {
      title: 'Pods in the Northern Crater',
      description: 'Alien scouts landed North of West City—and Dr. Taro’s Dragon Radar shows a Dragon Ball right near their crash site.',
      objectives: ['Scan or train to prepare your Power Level', 'Head North to the Northern Wasteland Crater'],
    },
    openingNarrative: 'Sirens wail across West City — Capsule Plaza as three crimson meteor trails slam into the badlands to the North. Your scouter crackles wildly—multiple hostile Power Levels just stepped out of the crater.\n\nDr. Taro Brief rushes out of the lab waving a beeping Dragon Radar. "Bad news—there’s a Dragon Ball signal right in the middle of that crash zone!" Beside him, Master Kori cracks his knuckles and grins at you. "Better warm up in the Gravity Lab to the West, or fly straight North before they grab it."',
    openingSuggestions: ['Head North to the Wasteland Crater', 'Train in the Capsule Gravity Lab to the West', 'Ask Dr. Taro for details on the alien Power Levels', 'Spar with Master Kori to test your stance'],
  },

  zoids: {
    regionName: 'Delpoi Desert Frontier',
    storyArc: {
      act: 1,
      premise: 'A rogue Backdraft squad just challenged your team outside Desert Outpost Alpha—while your Zoid Core suddenly hummed in resonance with an Ancient Zoidian signal buried west in the Ruins of Eve.',
      mainAntagonist: 'Vega Vance of the Backdraft Group',
      currentGoal: 'Win your opening Battle Commission sanction or investigate the Organoid resonance in the Desert Ruins of Eve.',
      openThreads: ['What is humming inside the Desert Ruins of Eve?', 'Climb the Battle Commission ranks toward the Royal Cup', 'Uncover why Backdraft is hunting your Zoid Core'],
    },
    hub: {
      name: 'Desert Outpost Alpha',
      locationType: 'Hover Cargo Dock',
      description: 'A bustling frontier oasis where mobile Hover Cargos refuel, mechanics weld scorched Zoid armor, and teams sign Battle Commission contracts.',
      secret: 'A locked hangar bay holds black-market CAS armor blueprints.',
      tags: ['hub', 'repair', 'trade'],
    },
    neighbors: [
      { name: 'Delpoi Battle Arena', locationType: 'Battle Commission Arena', description: 'A vast canyon floor north of the outpost ringed by Judge Satellite beacons.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['arena', 'combat'], secret: 'Backdraft spotters are rigging the northern rock ridge.' },
      { name: 'Scrapyard Canyon', locationType: 'Scrapyard Canyon', description: 'A sun-bleached graveyard of fallen Republic and Imperial Zoids east of the outpost.', dx: 28, dy: 0, danger: 2, state: 'discovered', tags: ['salvage', 'craft'], secret: 'An intact CP-10 Beam Cannon is buried inside a wrecked Command Wolf.' },
      { name: 'Desert Ruins of Eve', locationType: 'Ancient Zoidian Ruin', description: 'Half-buried monoliths west of the dunes emitting a strange cyan Core resonance.', dx: -28, dy: 0, danger: 3, state: 'rumored', tags: ['organoid', 'lore', 'secret'], secret: 'A dormant Organoid cocoon waits inside the inner chamber.' },
    ],
    npcs: [
      { name: 'Toros Vance', role: 'Chief Zoid Mechanic', personality: 'Loud, grease-covered tinkerer who treats Zoids like family and complains about repair bills.', appearance: 'Heavy tool belt, welding goggles, oil-smudged cap.', disposition: 15, memory: 'Just finished tuning your Zoid Core at Outpost Alpha.' },
      { name: 'Fiona', role: 'Organoid Researcher', personality: 'Quiet, intense young woman who senses Zoid Cores before radar ever picks them up.', appearance: 'Desert cloak, silver pendant, watchful eyes.', disposition: 10, memory: 'Heard your Zoid Core resonate toward the Western Ruins.' },
    ],
    quest: {
      title: 'Resonance in the Dunes',
      description: 'A Judge Satellite just logged a Backdraft challenge at the Northern Arena, while Fiona swears an Ancient Organoid is waking in the Western Ruins.',
      objectives: ['Talk to Toros or Fiona at Outpost Alpha', 'Travel North to Delpoi Arena or West to the Ruins of Eve'],
    },
    openingNarrative: 'Red desert dust whips around your Hover Cargo ramp at Desert Outpost Alpha. Inside the bay, your Zoid lets out a deep, metallic growl—its living Core pulsing bright cyan toward the western horizon.\n\nChief Mechanic Toros bangs a wrench against the railing. "Heads up, pilot! A Backdraft team just dropped a Judge Satellite North at Delpoi Arena calling you out!" Nearby, a cloaked researcher named Fiona steps closer, staring at your Zoid’s glowing cockpit. "Don’t ignore that pulse—something ancient just woke up in the Ruins of Eve to the West."',
    openingSuggestions: ['Ask Fiona about the signal in the Ruins of Eve', 'Check CAS armor & weapons with Toros', 'Roll out North to Delpoi Battle Arena', 'Scout Scrapyard Canyon to the East for parts'],
  },

  cyberpunk: {
    regionName: 'Sector 9 (Neon Sprawl)',
    storyArc: {
      act: 1,
      premise: 'An encrypted Helios Dynamics courier chip went dark two blocks from Noodle Bar 44. Three rival crews are already racing for it—and your fixer just wired you the last known ping.',
      mainAntagonist: 'Director Mercer of Helios Dynamics',
      currentGoal: 'Track down the missing Helios courier chip before the Neon Jackals or corp cleaners flatline the witness.',
      openThreads: ['What is stored on the Helios courier chip?', 'Who leaked the drop location?', 'Keep Corp Heat low while building street cred'],
    },
    hub: {
      name: 'Noodle Bar 44',
      locationType: 'Noodle Bar',
      description: 'Steam, synth-broth, and flickering cyan neon beneath an elevated maglev track. Neutral ground where fixers trade jobs in the rain.',
      secret: 'The vending machine in the back conceals a hardwired Ghost Net access jack.',
      tags: ['hub', 'rumors', 'rest'],
    },
    neighbors: [
      { name: 'Maglev Overpass', locationType: 'Maglev Station', description: 'Rain-slicked concrete platform north of the bar where the Helios courier’s tracker went dead.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['transit', 'clues'], secret: 'A bloodstained datashard is wedged behind a vending kiosk.' },
      { name: 'Doc Kurosawa’s Clinic', locationType: 'Ripperdoc Clinic', description: 'A neon-lit back-alley cyber-clinic east of the bar smelling of antiseptic and ozone.', dx: 28, dy: 0, danger: 1, state: 'discovered', tags: ['healing', 'chrome'], secret: 'The doc patched up a wounded corp defector an hour ago.' },
      { name: 'Jackal Scrapyard', locationType: 'Drone Scrapyard', description: 'A fenced chop-shop west of the tracks controlled by the Neon Jackals booster gang.', dx: -28, dy: 0, danger: 3, state: 'rumored', tags: ['combat', 'salvage'], secret: 'Stolen Helios hunter-drones are being stripped for parts here.' },
    ],
    npcs: [
      { name: 'Sora Chen', role: 'Street Fixer', personality: 'Razor-sharp broker who talks fast, pays fair, and never forgets a double-cross.', appearance: 'Mirror-shades, holographic collar, three burner phones.', disposition: 10, memory: 'Tipped you off to the Helios courier chip.' },
      { name: 'Doc Kurosawa', role: 'Ripperdoc', personality: 'Dry, cynical cyber-surgeon with four articulated surgical optics.', appearance: 'Stained lab coat, glowing cyan cyber-eye.', disposition: 5, memory: 'Knows your chrome specs.' },
    ],
    quest: {
      title: 'Zero-Day Courier',
      description: 'Find the downed Helios courier chip at the Maglev Overpass before the Neon Jackals or corp strike teams grab it.',
      objectives: ['Get intel from Sora Chen at Noodle Bar 44', 'Investigate the Maglev Overpass to the North'],
    },
    openingNarrative: 'Acid rain hisses across the neon awning of Noodle Bar 44. Your burner phone vibrates on the counter—a live ping from fixer Sora Chen: *"Helios courier chip just flatlined at the Maglev Overpass North of here. Jackals are already rolling out. Beat ’em to it."*\n\nSora slides onto the stool beside you, swirling chopsticks in synth-ramen. "You want the payout, move fast—or hit Doc Kurosawa’s clinic East if you want a lead on who shot the runner."',
    openingSuggestions: ['Ask Sora who wants the Helios chip', 'Head North to the Maglev Overpass', 'Check Doc Kurosawa’s Clinic to the East', 'Scan the local subnet for Helios drone patrols'],
  },

  scifi: {
    regionName: 'Kepler Drift Sector',
    storyArc: {
      act: 1,
      premise: 'A distress beacon from an uncharted Precursor hulk just echoed into Drift Station Kestrel—transmitting in a dead alien cipher that matches an artifact in your possession.',
      mainAntagonist: 'Commodore Draven of the Concordat',
      currentGoal: 'Secure fuel and intel at Drift Station Kestrel, then reach the Derelict Freighter before the Concordat quarantines the sector.',
      openThreads: ['What is broadcasting from the Precursor hulk?', 'Why is the Concordat locking down the jump-gate?', 'Who else can translate the dead cipher?'],
    },
    hub: {
      name: 'Drift Station Kestrel',
      locationType: 'Orbital Station',
      description: 'A battered rim-world docking ring smelling of recycled air, weld-smoke, and spiced coffee. Smugglers and scientists rub elbows on Deck 4.',
      secret: 'An unlicensed relay antenna on Deck 4 is intercepting Concordat fleet orders.',
      tags: ['hub', 'trade', 'rest'],
    },
    neighbors: [
      { name: 'Derelict Freighter Erebus', locationType: 'Derelict Freighter', description: 'A dark, tumbling cargo hulk north of the station broadcasting the dead Precursor cipher.', dx: 0, dy: -26, danger: 3, state: 'discovered', tags: ['salvage', 'combat', 'secret'], secret: 'A live stasis pod holds a surviving xeno-linguist.' },
      { name: 'Ice-Ring Mining Dock', locationType: 'Asteroid Mine', description: 'A bustling Free Salvagers Guild refinery east of Kestrel.', dx: 28, dy: 0, danger: 2, state: 'discovered', tags: ['faction', 'resources'], secret: 'Guild brokers are hiding illegal jump-gate override codes.' },
      { name: 'Jump-Gate Buoy 7', locationType: 'Jump-Gate Buoy', description: 'The main Concordat transit checkpoint west of the station, currently flashing amber quarantine lights.', dx: -28, dy: 0, danger: 2, state: 'rumored', tags: ['transit', 'faction'], secret: 'A maintenance hatch bypasses customs scanners.' },
    ],
    npcs: [
      { name: 'Lyra Vell', role: 'Xeno-Linguist', personality: 'Brilliant, caffeinated scholar obsessed with Precursor ruins.', appearance: 'Cracked holo-visor, dusty flight jacket.', disposition: 15, memory: 'Recognized the Precursor cipher on your comms.' },
      { name: 'Korr Solari', role: 'Salvage Broker', personality: 'Gruff veteran trader who charges for everything except bad jokes.', appearance: 'Cybernetic left arm, grease-stained vest.', disposition: 5, memory: 'Offered fuel credits for salvage from the Erebus.' },
    ],
    quest: {
      title: 'Signal from the Erebus',
      description: 'Investigate the dead-language distress beacon broadcasting from Derelict Freighter Erebus before the Concordat blows it out of orbit.',
      objectives: ['Consult Lyra Vell about the Precursor signal', 'Fly North to Derelict Freighter Erebus'],
    },
    openingNarrative: 'Docking clamps hiss shut at Drift Station Kestrel. Across your wrist-comm, a ghostly distress beacon repeats in a dead Precursor tongue—matching the strange cipher you’ve carried for years.\n\nXeno-linguist Lyra Vell nearly drops her datapad beside you. "That’s coming from the Derelict Freighter Erebus, North of the ring! If the Concordat hears it first, they’ll vaporize the whole hulk." Down the deck, salvage broker Korr Solari grins. "Need extra gear before you board? Come talk."',
    openingSuggestions: ['Decode the beacon with Lyra Vell', 'Trade for salvage intel with Korr Solari', 'Undock and fly North to the Derelict Freighter', 'Check the Ice-Ring Mining Dock to the East'],
  },

  cosmic_horror: {
    regionName: 'Blackwater Point',
    storyArc: {
      act: 1,
      premise: 'At 12:07 AM every clock in Blackwater Point stopped, the lighthouse beam turned sickly pale green, and wet footprints appeared outside your boarding-house door.',
      mainAntagonist: 'High Canticle Silas Marsh of the Pale Choir',
      currentGoal: 'Uncover what happened at Blackwater Lighthouse before the Pale Tide engulfs the harbor.',
      openThreads: ['Why did the lighthouse beam turn green?', 'What did the fishermen pull up from the harbor?', 'Who in town belongs to the Pale Choir?'],
    },
    hub: {
      name: 'Harborview Boarding House',
      locationType: 'Boarding House',
      description: 'A creaking salt-worn inn overlooking the fog-bound cove. Oil lamps flicker against damp wallpaper.',
      secret: 'The guest register shows three previous boarders vanished on the exact same tide.',
      tags: ['hub', 'rest', 'clues'],
    },
    neighbors: [
      { name: 'Blackwater Lighthouse', locationType: 'Coastal Lighthouse', description: 'A jagged stone tower north on the cliffs, casting an unnatural pale-green beam through the fog.', dx: 0, dy: -26, danger: 3, state: 'discovered', tags: ['ritual', 'secret', 'combat'], secret: 'An elder bronze bell is chained inside the lantern room.' },
      { name: 'Foggy Wharf', locationType: 'Wharf', description: 'Slick timber piers east of town where trawlers creak in pitch-black water.', dx: 28, dy: 0, danger: 2, state: 'discovered', tags: ['rumors', 'investigation'], secret: 'A fishing boat logbook names the cult’s midnight meeting spot.' },
      { name: 'Marrow Sanitarium', locationType: 'Old Sanitarium', description: 'A locked brick asylum west on the moor whose east wing went silent last week.', dx: -28, dy: 0, danger: 4, state: 'rumored', tags: ['horror', 'secret'], secret: 'Patient sketches reveal the exact geometry to seal the lighthouse breach.' },
    ],
    npcs: [
      { name: 'Agnes Whitmore', role: 'Innkeeper', personality: 'Sharp-nerved widow who keeps a double-barrel shotgun behind the desk.', appearance: 'Shawl pulled tight, pale watchful eyes.', disposition: 10, memory: 'Heard the wet footsteps outside your door at 12:07.' },
      { name: 'Dr. Arthur Hargrave', role: 'Town Coroner', personality: 'Exhausted rationalist whose hands tremble whenever the lighthouse beam sweeps past.', appearance: 'Tweed coat, brass spectacles, ink-stained fingers.', disposition: 5, memory: 'Wants someone brave enough to inspect the wharf.' },
    ],
    quest: {
      title: 'The Green Beacon',
      description: 'Find out what turned Blackwater Lighthouse pale green at 12:07 AM before the fog swallows the parish.',
      objectives: ['Question Agnes or Dr. Hargrave at the Boarding House', 'Investigate Foggy Wharf or Blackwater Lighthouse'],
    },
    openingNarrative: 'Salt fog presses against the windowpanes of Harborview Boarding House. At 12:07 AM every clock in the parlor stopped dead—and outside, the beam of Blackwater Lighthouse turned a sickly, luminescent green.\n\nDownstairs, innkeeper Agnes Whitmore clutches a brass lantern, staring at wet, briny footprints leading down the hall. Beside the fireplace, Coroner Arthur Hargrave whispers, "Something came up from Foggy Wharf to the East. Don’t go North to the Lighthouse unarmed."',
    openingSuggestions: ['Examine the wet footprints in the hallway', 'Question Dr. Hargrave about the wharf', 'Head East into the fog toward Foggy Wharf', 'Walk North up the cliffs to Blackwater Lighthouse'],
  },

  post_apoc: {
    regionName: 'The Rust Belt Basin',
    storyArc: {
      act: 1,
      premise: 'A dying caravan scout staggered into Outpost Tanker clutching a pre-war Shelter 19 keycard—just as Chrome Vulture raider engines roared over the northern ridge.',
      mainAntagonist: 'Warlord Kade of the Chrome Vultures',
      currentGoal: 'Protect Outpost Tanker or reach Sealed Bunker 19 before the Vulture warband cracks it open.',
      openThreads: ['What is locked inside Shelter 19?', 'Who sabotaged the Cistern Guild water pump?', 'Survive the coming Rad-Storm'],
    },
    hub: {
      name: 'Outpost Tanker',
      locationType: 'Scrap Outpost',
      description: 'A fortified desert town built around the rusted hull of a beached oil tanker. Clean water sells by the cup.',
      secret: 'A welded floor hatch in the hull hides a working pre-war radio.',
      tags: ['hub', 'trade', 'rest'],
    },
    neighbors: [
      { name: 'Collapsed Interstate', locationType: 'Highway Wreckage', description: 'Sun-bleached concrete overpass north of town littered with pre-war wrecks and raider scouts.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['salvage', 'ambush'], secret: 'A medical convoy truck still holds intact rad-chew and batteries.' },
      { name: 'Cistern Pump Station', locationType: 'Water Cistern', description: 'The rusty aquifer tower east of Tanker supplying clean water to the basin.', dx: 28, dy: 0, danger: 2, state: 'discovered', tags: ['faction', 'survival'], secret: 'Someone cut the main pressure valve from the inside.' },
      { name: 'Sealed Bunker 19', locationType: 'Sealed Bunker', description: 'A blast-door vault buried west in the crater rocks—matching your keycard.', dx: -28, dy: 0, danger: 3, state: 'rumored', tags: ['dungeon', 'loot', 'tech'], secret: 'The bunker AI still controls an intact water-purifier core.' },
    ],
    npcs: [
      { name: 'Rhea Walker', role: 'Scrap Mechanic', personality: 'Tough, sarcastic tinkerer who trades ammo for clean batteries.', appearance: 'Cracked goggles, grease-stained tanker vest.', disposition: 10, memory: 'Saw you catch the dying scout’s keycard.' },
      { name: 'Boone Mercer', role: 'Water Baron', personality: 'Calculating merchant who controls the Cistern Guild’s guard contracts.', appearance: 'Dusty duster, silver canteen, sawed-off strapped to hip.', disposition: 0, memory: 'Wants the Cistern Pump fixed before sunset.' },
    ],
    quest: {
      title: 'Keycard to Bunker 19',
      description: 'The scout died warning that Chrome Vultures are racing for Sealed Bunker 19—and the Cistern pump is failing fast.',
      objectives: ['Talk to Rhea or Boone at Outpost Tanker', 'Scout the Collapsed Interstate or Sealed Bunker 19'],
    },
    openingNarrative: 'Hot dust rattles the corrugated iron walls of Outpost Tanker. A bloodied caravan scout just collapsed inside the gate, slapping a scarred blue Shelter 19 keycard into your palm: *"Vultures... heading for the bunker... don’t let ’em take the water core..."*\n\nMechanic Rhea Walker whistles low as she eyes the card. "Bunker 19’s West in the badlands—but you’ll want extra scrap or a look at Boone’s Cistern pump to the East before dark."',
    openingSuggestions: ['Ask Rhea about Bunker 19 and the Vultures', 'Talk to Water Baron Boone about a contract', 'Head North to scavenge the Collapsed Interstate', 'Strike out West toward Sealed Bunker 19'],
  },

  western: {
    regionName: 'Red Gulch Territory',
    storyArc: {
      act: 1,
      premise: 'A riderless stagecoach just rolled down Main Street with bullet holes stitching the door and an Ironhorse Rail Co. strongbox chained inside—while the Red Mesa Gang is already riding back to claim it.',
      mainAntagonist: 'Black Jack Calhoun of the Red Mesa Gang',
      currentGoal: 'Decide who gets the strongbox—the Sheriff, Ironhorse Rail, or yourself—before High Noon.',
      openThreads: ['What is inside the chained strongbox?', 'Why did the stagecoach driver vanish?', 'The Friday payroll train rolls through in two days'],
    },
    hub: {
      name: 'The Copper Spur Saloon',
      locationType: 'Saloon',
      description: 'Swinging batwing doors, warm whiskey, poker tables, and a bullet-scarred piano right on Red Gulch Main Street.',
      secret: 'A trapdoor behind the piano leads into an old silver-smuggler tunnel.',
      tags: ['hub', 'rumors', 'rest'],
    },
    neighbors: [
      { name: 'Red Gulch Rail Depot', locationType: 'Railroad Depot', description: 'Ironhorse Rail’s telegraph station and freight yard north of Main Street.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['faction', 'heist'], secret: 'The telegraph clerk intercepted a Pinkerton wire.' },
      { name: 'Calhoun’s Silver Mine', locationType: 'Abandoned Silver Mine', description: 'Timber-propped mine shafts east in the red hills where outlaws stash loot.', dx: 28, dy: 0, danger: 3, state: 'rumored', tags: ['dungeon', 'loot', 'combat'], secret: 'A dynamite crate sits right beside the gang’s stolen gold.' },
      { name: 'Coyote Crossing', locationType: 'Outlaw Canyon', description: 'A narrow red-rock pass west of town favored by ambushers.', dx: -28, dy: 0, danger: 3, state: 'discovered', tags: ['combat', 'bounty'], secret: 'Fresh hoofprints lead to a hidden lookout ledge.' },
    ],
    npcs: [
      { name: 'Mae Callahan', role: 'Saloon Owner', personality: 'Fearless, dry-witted frontier woman with a coach gun under the bar.', appearance: 'Rolled sleeves, silver brooch, steady glare.', disposition: 10, memory: 'Watched you step out to inspect the bullet-riddled stagecoach.' },
      { name: 'Sheriff Wyatt Boone', role: 'Town Sheriff', personality: 'Tired, honest lawman outnumbered five to one.', appearance: 'Dented tin star, dusty Stetson, worn Peacemaker.', disposition: 5, memory: 'Needs backup before the Red Mesa Gang rides in.' },
    ],
    quest: {
      title: 'The Bullet-Riddled Stagecoach',
      description: 'Uncover what is inside the chained strongbox and deal with the Red Mesa Gang closing in on Red Gulch.',
      objectives: ['Inspect the stagecoach or talk to Sheriff Boone', 'Check the Rail Depot North or Coyote Crossing West'],
    },
    openingNarrative: 'Heat shimmers off the boardwalk outside The Copper Spur Saloon. The piano dies mid-chord as a riderless stagecoach rolls to a halt in the dust—bullet holes stitched across the door and a heavy iron strongbox still chained inside.\n\nSaloon owner Mae Callahan leans over the porch rail with a sawed-off cradled in her arm. "That’s Ironhorse Rail’s payroll coach." Beside her, Sheriff Wyatt Boone squints West toward Coyote Crossing. "Red Mesa Gang’s dust plume is five miles out. You gonna help me hold this street, or crack that box yourself?"',
    openingSuggestions: ['Inspect the chained strongbox on the stagecoach', 'Talk to Sheriff Boone about the Red Mesa Gang', 'Head North to the Rail Depot to check the telegraph', 'Ride West to Coyote Crossing to scout the gang'],
  },

  superhero: {
    regionName: 'Apex City — Midtown',
    storyArc: {
      act: 1,
      premise: 'A meta-human heist crew led by Frostbite just froze an Aegis Bureau armored convoy on 5th Avenue—stealing experimental power-dampener cores while live news choppers circle overhead.',
      mainAntagonist: 'Frostbite & the Obsidian Syndicate',
      currentGoal: 'Stop the heist or track the stolen power-dampeners before the Obsidian Syndicate blacks out Apex City.',
      openThreads: ['Where is Frostbite taking the dampener cores?', 'Reporter Elena Vance suspects your civilian identity', 'Aegis Bureau is demanding hero registration'],
    },
    hub: {
      name: 'Midtown Rooftop Safehouse',
      locationType: 'Rooftop Safehouse',
      description: 'A hidden bell-tower loft overlooking Apex City’s skyline, wired with police scanners and workbench gear.',
      secret: 'An encrypted Aegis frequency just pinged from your scanner.',
      tags: ['hub', 'rest', 'craft'],
    },
    neighbors: [
      { name: '5th Avenue Convoy Ambush', locationType: 'Crisis Scene', description: 'Jagged ice encases an overturned Aegis armored truck north of your tower.', dx: 0, dy: -26, danger: 3, state: 'discovered', tags: ['combat', 'crisis'], secret: 'A dropped Syndicate comm-badge reveals their dockside drop.' },
      { name: 'City Hall Plaza', locationType: 'City Hall Plaza', description: 'Crowds, press vans, and Aegis agents gathering east of Midtown.', dx: 28, dy: 0, danger: 1, state: 'discovered', tags: ['public', 'faction'], secret: 'Reporter Elena Vance has photos linking a city councilman to the Syndicate.' },
      { name: 'Foundry Docks Lab', locationType: 'Abandoned Lab', description: 'A dark waterfront warehouse west of Midtown humming with illegal power-dampeners.', dx: -28, dy: 0, danger: 3, state: 'rumored', tags: ['dungeon', 'tech', 'secret'], secret: 'The Obsidian Syndicate is building a citywide null-field.' },
    ],
    npcs: [
      { name: 'Elena Vance', role: 'Investigative Reporter', personality: 'Fearless, razor-sharp journalist always first on the crime scene.', appearance: 'Press badge, trench jacket, live earpiece.', disposition: 10, memory: 'Caught sight of your silhouette on the Midtown skyline.' },
      { name: 'Captain Marcus Cross', role: 'Police Captain', personality: 'Gruff veteran cop who grudgingly trusts masked vigilantes over bureaucrats.', appearance: 'Weathered uniform, cold coffee, radio mic.', disposition: 5, memory: 'Radioed for meta-human backup on 5th Avenue.' },
    ],
    quest: {
      title: 'Cold Snap on 5th Avenue',
      description: 'Respond to Frostbite’s armored convoy ambush and trace the stolen Aegis power-dampeners.',
      objectives: ['Drop into the 5th Avenue Ambush to the North', 'Trace the Obsidian Syndicate’s dampener plot'],
    },
    openingNarrative: 'Police sirens wail forty stories below your Midtown Rooftop Safehouse. On your scanner, Captain Marcus Cross shouts over gunfire: *"Meta-crew just froze the Aegis convoy on 5th Avenue! They’re cracking the dampener vault!"*\n\nAcross the skyline, searchlights sweep the avenues to the North, while live press vans swarm City Hall Plaza to the East.',
    openingSuggestions: ['Leap North to the 5th Avenue Convoy Ambush', 'Check in with Captain Cross on the scanner', 'Meet reporter Elena Vance at City Hall Plaza (East)', 'Scan frequencies for the Syndicate’s Foundry Docks signal (West)'],
  },

  historical_intrigue: {
    regionName: 'The Grand Canal Republic',
    storyArc: {
      act: 1,
      premise: 'Bells toll across the Grand Canal for the Doge’s sudden death. Tucked inside your cloak is a forged will—and both House Contarini and the Council of Ten just realized it’s missing.',
      mainAntagonist: 'Cardinal Cesare Sforza',
      currentGoal: 'Decide whose claim to back—or expose the Doge’s true poisoner—before the Conclave Election closes.',
      openThreads: ['Who actually poisoned the Doge?', 'What is the Cardinal hiding in the Cathedral Crypt?', 'Keep your name off the Council of Ten’s execution list'],
    },
    hub: {
      name: 'Caffè della Maschera',
      locationType: 'Coffeehouse',
      description: 'A candlelit canal-side coffeehouse where masked nobles, spies, and fencing masters trade whispers over bitter espresso.',
      secret: 'The wall mirror behind the corner booth swings open onto a private gondola slip.',
      tags: ['hub', 'rumors', 'social'],
    },
    neighbors: [
      { name: 'Palazzo Contarini', locationType: 'Noble Palazzo', description: 'Gilded marble halls north along the canal hosting tonight’s tense masquerade.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['court', 'espionage'], secret: 'The Doge’s real physician is locked in the upper study.' },
      { name: 'San Marco Crypts', locationType: 'Cathedral Crypt', description: 'Echoing vaulted tombs east beneath the bell-tower where Cardinal Sforza’s agents meet.', dx: 28, dy: 0, danger: 3, state: 'rumored', tags: ['lore', 'secret', 'combat'], secret: 'A cipher key hidden in the bell-room exposes the assassination.' },
      { name: 'Gondola Wharf', locationType: 'Wharf', description: 'Misty stone steps west of the square where bravos and smugglers wait in the dark.', dx: -28, dy: 0, danger: 2, state: 'discovered', tags: ['transit', 'ambush'], secret: 'A Venetian apothecary sells antidotes from a black-lantern boat.' },
    ],
    npcs: [
      { name: 'Bianca Rinaldi', role: 'Velvet Mask Spy', personality: 'Witty, dangerous courtier who masks every warning behind a warm smile.', appearance: 'Crimson velvet domino mask, silver stiletto pin.', disposition: 10, memory: 'Knows you stole the forged will.' },
      { name: 'Lorenzo Moretti', role: 'Fencing Master', personality: 'Proud, cynical duelist who sells steel and secrets alike.', appearance: 'Scarred cheek, Toledo rapier, feathered cloak.', disposition: 5, memory: 'Offered to watch your back on the canal.' },
    ],
    quest: {
      title: 'The Doge’s Forged Will',
      description: 'Navigate the masquerade at Palazzo Contarini and uncover who poisoned the Doge before the Council of Ten hunts you down.',
      objectives: ['Speak with Bianca Rinaldi at the Coffeehouse', 'Infiltrate Palazzo Contarini to the North'],
    },
    openingNarrative: 'Bronze bells toll across the misty Grand Canal for the Doge’s sudden death. Inside your velvet doublet rests the stolen, forged will—and every lantern on the water seems to be searching for you.\n\nAcross your table at Caffè della Maschera, Velvet Mask spy Bianca Rinaldi taps a silver snuffbox. "Sforza’s inquisitors are already sealing the bridges. If you want to survive till dawn, get North into Palazzo Contarini’s masquerade—or hire Lorenzo’s blade first."',
    openingSuggestions: ['Ask Bianca who really poisoned the Doge', 'Slip North into Palazzo Contarini’s masquerade', 'Recruit fencing master Lorenzo Moretti', 'Head West to Gondola Wharf for an escape route'],
  },

  noir_mystery: {
    regionName: 'Midtown — Rainy Row',
    storyArc: {
      act: 1,
      premise: 'At 11:40 PM a jazz singer in a torn emerald dress dropped a brass coat-check ticket on your desk: they pinned the Senator’s murder on her brother, and the real killer owns Precinct 9.',
      mainAntagonist: 'Mob Boss Frankie Moretti & Capt. Lou Vance',
      currentGoal: 'Claim the coat-check locker at the Blue Note Jazz Club and break the precinct cover-up.',
      openThreads: ['What is inside the Blue Note coat-check locker?', 'Who was at the Senator’s penthouse at 10 PM?', 'Expose the dirty cops in Precinct 9'],
    },
    hub: {
      name: 'Your P.I. Office (Rainy Row)',
      locationType: 'Detective Office',
      description: 'Frosted glass door, humming neon outside, stale black coffee, and a desk piled with unpaid bills and fresh trouble.',
      secret: 'Your filing cabinet holds an old photo linking Captain Vance to Moretti’s docks.',
      tags: ['hub', 'rest', 'clues'],
    },
    neighbors: [
      { name: 'The Blue Note Jazz Club', locationType: 'Jazz Club', description: 'Smoky basement lounge north down 4th Street where Moretti’s outfit drinks and deals.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['social', 'rumors'], secret: 'Locker #14 holds a reel of blackmail film from the penthouse.' },
      { name: 'City Morgue', locationType: 'City Morgue', description: 'Cold tiled basement east of downtown where the Senator’s body just arrived.', dx: 28, dy: 0, danger: 1, state: 'discovered', tags: ['clues', 'lore'], secret: 'The fatal bullet doesn’t match the brother’s gun.' },
      { name: 'Moretti’s Dock Warehouse', locationType: 'Mob Warehouse', description: 'Rain-slicked brick freight depot west by the river guarded by pinstripe torpedoes.', dx: -28, dy: 0, danger: 3, state: 'rumored', tags: ['combat', 'secret'], secret: 'The real murder weapon is locked in Moretti’s office safe.' },
    ],
    npcs: [
      { name: 'Delilah Sinclair', role: 'Jazz Singer', personality: 'Desperate, sharp-tongued chanteuse hiding one crucial detail.', appearance: 'Torn emerald dress, wet fur stole, steady eyes.', disposition: 15, memory: 'Hired you to clear her brother’s name.' },
      { name: 'Doc Arthur Kowalski', role: 'Night Coroner', personality: 'Dry, unflappable morgue doctor who hates crooked cops.', appearance: 'Cigarette ash on lab coat, brass spectacles.', disposition: 10, memory: 'Owes you a favor from last winter’s case.' },
    ],
    quest: {
      title: 'The Emerald Coat-Check Ticket',
      description: 'Use Delilah’s brass ticket at the Blue Note Jazz Club and prove who really killed the Senator.',
      objectives: ['Question Delilah Sinclair about what she’s hiding', 'Check Locker #14 at the Blue Note Club (North)'],
    },
    openingNarrative: 'Rain streaks your frosted office window at 11:40 PM. Jazz singer Delilah Sinclair drops a brass coat-check ticket — #14, Blue Note Club — onto your desk, her emerald dress torn at the hem.\n\n"They pinned the Senator’s murder on my brother, pal—and Captain Vance is burying the autopsy," she says, glancing down at the wet street. "Check the Blue Note North of here, or see your pal at the City Morgue to the East before the body disappears."',
    openingSuggestions: ['Press Delilah on what she isn’t telling you', 'Walk North to the Blue Note Jazz Club', 'Head East to the City Morgue to check the body', 'Search your desk files for dirt on Captain Vance'],
  },

  custom: {
    regionName: 'The Uncharted Frontier',
    storyArc: {
      act: 1,
      premise: 'You stand at the crossroads of your custom realm as a sudden crisis—and an extraordinary opportunity—erupts just beyond the border.',
      mainAntagonist: 'The Iron Pact Envoy',
      currentGoal: 'Gather allies and intel at the Crossroads Hub, then venture into the frontier to uncover the hidden truth.',
      openThreads: ['What stirred beyond the northern border?', 'Who can you trust among the local factions?'],
    },
    hub: {
      name: 'Frontier Crossroads',
      locationType: 'Crossroads Hub',
      description: 'A lively trading post and tavern at the edge of the known world, where travelers swap rumors and gear.',
      secret: 'An old map carved into the cellar beam marks a hidden vault.',
      tags: ['hub', 'rumors', 'rest'],
    },
    neighbors: [
      { name: 'Northern Ruins', locationType: 'Uncharted Ruin', description: 'Ancient weathered structures north of the crossroads humming with mystery.', dx: 0, dy: -26, danger: 2, state: 'discovered', tags: ['dungeon', 'secret'], secret: 'A dormant relic reacts to your presence.' },
      { name: 'Eastern Outpost', locationType: 'Faction Outpost', description: 'A fortified watchtower east along the trade road.', dx: 28, dy: 0, danger: 2, state: 'discovered', tags: ['faction', 'trade'], secret: 'The commander is hiding an urgent dispatch.' },
      { name: 'Western Wilds', locationType: 'Wild Frontier', description: 'Untamed territory stretching west beyond the border markers.', dx: -28, dy: 0, danger: 3, state: 'rumored', tags: ['explore', 'combat'], secret: 'A rare cache lies hidden in the ridge.' },
    ],
    npcs: [
      { name: 'Rowan Kestrel', role: 'Frontier Guide', personality: 'Sharp-eyed pathfinder with a weathered map covered in red ink.', appearance: 'Travel-stained cloak, compass at belt.', disposition: 15, memory: 'Welcomed you to the Frontier Crossroads.' },
      { name: 'Talia Vane', role: 'Broker', personality: 'Clever trader who always asks what you’re willing to risk.', appearance: 'Dark coat, brass ledger.', disposition: 5, memory: 'Noticed your arrival at the crossroads.' },
    ],
    quest: {
      title: 'Beyond the Border',
      description: 'Investigate the strange disturbance reported at the Northern Ruins.',
      objectives: ['Speak with Rowan Kestrel at the Crossroads', 'Travel North to the Northern Ruins'],
    },
    openingNarrative: 'You stand at the threshold of Frontier Crossroads as word spreads of a sudden disturbance to the North. Pathfinder Rowan Kestrel unrolls a red-inked map across the table. "Something just woke up at the Northern Ruins—and the Eastern Outpost is already mobilizing."',
    openingSuggestions: ['Ask Rowan Kestrel about the Northern Ruins', 'Travel North to investigate the ruins', 'Talk trade and rumors with Talia Vane', 'Scout the Eastern Outpost'],
  },
};
