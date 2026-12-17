import { GenreId, RaceTemplate, SubraceTemplate } from '../types/game';

function sr(
  id: string,
  name: string,
  tagline: string,
  statBonuses: Record<string, number>,
  trait: string,
  bonusVitality?: number,
  bonusEnergy?: number
): SubraceTemplate {
  return { id, name, tagline, statBonuses, trait, bonusVitality, bonusEnergy };
}

export const RACES_BY_GENRE: Record<GenreId, RaceTemplate[]> = {
  dark_fantasy: [
    {
      id: 'df_human', name: 'Human', tagline: 'Adaptable, ambitious, and diverse across every realm.',
      description: 'The most widespread folk of the realms—innovators, pioneers, and heroes of every calling.',
      statBonuses: { might: 1, wits: 1 }, traits: ['Versatile Ambition'], bonusVitality: 4,
      subraces: [
        sr('df_hu_std', 'Standard Human', 'Balanced across all six ability scores.', { agility: 1, guile: 1 }, 'Well-Rounded'),
        sr('df_hu_var', 'Variant Human', 'Starts with a specialized combat or skill feat.', { might: 1, grit: 1 }, 'Bonus Feat', 4),
      ],
    },
    {
      id: 'df_elf', name: 'Elf', tagline: 'Graceful, long-lived, attuned to magic and nature.',
      description: 'Keen-sensed people of ancient woodlands, gleaming spires, and the Underdark.',
      statBonuses: { agility: 2 }, traits: ['Darkvision', 'Fey Ancestry', 'Trance'], bonusEnergy: 4,
      subraces: [
        sr('df_el_high', 'High Elf', 'Keen intellect and innate arcane cantrip training.', { arcana: 2 }, 'Cantrip Mastery', 0, 4),
        sr('df_el_wood', 'Wood Elf', 'Fleet-footed guardians of ancient forests.', { wits: 2 }, 'Mask of the Wild'),
        sr('df_el_drow', 'Dark Elf (Drow)', 'Keen-eyed dwellers of the Underdark.', { guile: 2 }, 'Superior Darkvision'),
      ],
    },
    {
      id: 'df_dwarf', name: 'Dwarf', tagline: 'Bold, hardy, master smiths of mountain holds.',
      description: 'Stout, poison-resistant warriors and artisans shaped by stone and anvil.',
      statBonuses: { grit: 2 }, traits: ['Dwarven Resilience', 'Stonecunning', 'Darkvision'], bonusVitality: 6,
      subraces: [
        sr('df_dw_hill', 'Hill Dwarf', 'Sharp intuition and legendary endurance.', { wits: 2 }, 'Dwarven Toughness', 8),
        sr('df_dw_mtn', 'Mountain Dwarf', 'Strong, armored defenders of mountain halls.', { might: 2 }, 'Dwarven Armor Training', 4),
        sr('df_dw_duer', 'Duergar', 'Grim subterranean smiths with innate magic.', { might: 1, arcana: 1 }, 'Duergar Resilience'),
      ],
    },
    {
      id: 'df_halfling', name: 'Halfling', tagline: 'Lucky, nimble, and surprisingly brave.',
      description: 'Cheerful, resourceful wanderers who slip past giants and defy bad luck.',
      statBonuses: { agility: 2 }, traits: ['Lucky', 'Brave', 'Halfling Nimbleness'],
      subraces: [
        sr('df_hl_light', 'Lightfoot', 'Naturally stealthy and charming in any tavern.', { guile: 2 }, 'Naturally Stealthy'),
        sr('df_hl_stout', 'Stout', 'Hardier folk with dwarven-like poison resilience.', { grit: 2 }, 'Stout Resilience', 6),
      ],
    },
    {
      id: 'df_dragonborn', name: 'Dragonborn', tagline: 'Proud draconic heritage and elemental breath.',
      description: 'Honor-bound kin of dragons wielding devastating Breath Weapons and elemental resistance.',
      statBonuses: { might: 2 }, traits: ['Breath Weapon', 'Draconic Resistance'], bonusVitality: 6,
      subraces: [
        sr('df_db_red', 'Red (Fire)', 'Fiery breath and fierce draconic presence.', { guile: 2 }, 'Fire Resistance'),
        sr('df_db_gold', 'Gold (Radiant Flame)', 'Noble flame-breathing champions.', { guile: 1, grit: 1 }, 'Fire Resistance', 4),
        sr('df_db_blue', 'Blue (Lightning)', 'Crackling lightning breath and sharp tactics.', { arcana: 1, guile: 1 }, 'Lightning Resistance'),
        sr('df_db_silv', 'Silver (Cold)', 'Frost breath and stalwart honor.', { grit: 2 }, 'Cold Resistance', 4),
      ],
    },
    {
      id: 'df_gnome', name: 'Gnome', tagline: 'Inventive minds, sparkling curiosity, fey wit.',
      description: 'Clever illusionists, alchemists, and clockwork tinkerers with uncanny magic resistance.',
      statBonuses: { arcana: 2 }, traits: ['Gnome Cunning', 'Darkvision'], bonusEnergy: 5,
      subraces: [
        sr('df_gn_for', 'Forest Gnome', 'Natural illusionists who speak with small beasts.', { agility: 2 }, 'Natural Illusionist'),
        sr('df_gn_rock', 'Rock Gnome', 'Brilliant tinkerers of clockwork gadgets.', { grit: 2 }, 'Artificer’s Lore'),
        sr('df_gn_deep', 'Deep Gnome', 'Stealthy stone-camouflaged cavern delvers.', { agility: 1, wits: 1 }, 'Stone Camouflage'),
      ],
    },
    {
      id: 'df_halfelf', name: 'Half-Elf', tagline: 'Walking in two worlds with effortless grace.',
      description: 'Charismatic diplomats, bards, and wanderers uniting human ambition with elven heritage.',
      statBonuses: { guile: 2 }, traits: ['Fey Ancestry', 'Darkvision', 'Skill Versatility'], bonusEnergy: 4,
      subraces: [
        sr('df_he_high', 'High-Born', 'Refined arcane education and sharp wit.', { arcana: 1, wits: 1 }, 'Cantrip Training'),
        sr('df_he_wood', 'Wood-Born', 'Fleet-footed woodland scout.', { agility: 1, wits: 1 }, 'Fleet of Foot'),
        sr('df_he_drow', 'Drow-Born', 'Cunning charm and innate faerie fire.', { agility: 1, guile: 1 }, 'Drow Magic'),
      ],
    },
    {
      id: 'df_halforc', name: 'Half-Orc', tagline: 'Unrelenting strength and fierce endurance.',
      description: 'Towering warriors who refuse to fall in battle and strike with savage force.',
      statBonuses: { might: 2 }, traits: ['Relentless Endurance', 'Savage Attacks', 'Darkvision'], bonusVitality: 8,
      subraces: [
        sr('df_ho_tusk', 'Frontier Clan', 'Relentless frontline champions.', { grit: 2 }, 'Menacing', 4),
        sr('df_ho_oath', 'Shield-Kin', 'Disciplined veterans of frontier militias.', { wits: 1, grit: 1 }, 'Steadfast Resolve'),
      ],
    },
    {
      id: 'df_tiefling', name: 'Tiefling', tagline: 'Infernal bloodline, sharp wit, arcane fire.',
      description: 'Self-reliant adventurers carrying an ancient fiendish heritage and innate infernal spells.',
      statBonuses: { guile: 2 }, traits: ['Hellish Resistance', 'Darkvision', 'Infernal Legacy'], bonusEnergy: 4,
      subraces: [
        sr('df_tf_asmo', 'Asmodeus Lineage', 'Classic infernal sorcery and keen intellect.', { arcana: 2 }, 'Thaumaturgy & Hellish Rebuke'),
        sr('df_tf_zari', 'Zariel Lineage', 'Martial fire and smiting conviction.', { might: 2 }, 'Searing Smite', 4),
        sr('df_tf_feral', 'Feral Lineage', 'Razor reflexes and acrobatic grace.', { agility: 2 }, 'Quick Reflex'),
      ],
    },
    {
      id: 'df_aasimar', name: 'Aasimar', tagline: 'Touched by the Upper Planes and radiant light.',
      description: 'Mortals bearing a celestial spark, able to heal wounds and unleash radiant wings.',
      statBonuses: { guile: 2 }, traits: ['Healing Hands', 'Celestial Resistance', 'Darkvision'], bonusEnergy: 4,
      subraces: [
        sr('df_aa_prot', 'Protector', 'Radiant wings and steadfast defense.', { wits: 2 }, 'Radiant Soul', 4),
        sr('df_aa_scour', 'Scourge', 'Blazing inner light against evil.', { grit: 2 }, 'Radiant Consumption'),
        sr('df_aa_fall', 'Fallen', 'Shadowed halo and intimidating aura.', { might: 2 }, 'Necrotic Shroud'),
      ],
    },
    {
      id: 'df_goliath', name: 'Goliath', tagline: 'Mountain-born titans shrugging off mortal blows.',
      description: 'Competitive, towering folk of the high peaks who endure cold and steel alike.',
      statBonuses: { might: 2 }, traits: ['Stone’s Endurance', 'Mountain Born'], bonusVitality: 8,
      subraces: [
        sr('df_gl_stn', 'Stone-Kin', 'Unmovable mountain guardians.', { grit: 2 }, 'Powerful Build', 4),
        sr('df_gl_stm', 'Storm-Kin', 'Swift climbers of lightning peaks.', { agility: 1, wits: 1 }, 'High-Peak Stride'),
      ],
    },
    {
      id: 'df_warforged', name: 'Warforged', tagline: 'Living constructs forged of steel and runewood.',
      description: 'Sentient armored guardians who need no sleep and seek their own destiny.',
      statBonuses: { grit: 2 }, traits: ['Constructed Resilience', 'Sentry’s Rest'], bonusVitality: 8,
      subraces: [
        sr('df_wf_jug', 'Juggernaut', 'Heavy armor plating and iron strength.', { might: 2 }, 'Integrated Plating', 6),
        sr('df_wf_skir', 'Skirmisher', 'Agile alloy frame built for speed.', { agility: 2 }, 'Swift Stride'),
        sr('df_wf_env', 'Envoy', 'Integrated artisan tools and sharp intellect.', { arcana: 1, guile: 1 }, 'Specialized Design'),
      ],
    },
  ],

  cyberpunk: [
    {
      id: 'cp_human', name: 'Night City Native', tagline: 'Raised under crimson skies in 2045 Night City.',
      description: 'Street-smart survivor who knows every Night Market, cube hotel, and gang border.',
      statBonuses: { cool: 2 }, traits: ['Local Expert (Night City)'], bonusVitality: 4,
      subraces: [
        sr('cp_hu_str', 'Watson / Heywood Kid', 'Knows every fixer, kibble stand, and alley.', { sense: 2 }, 'Streetwise'),
        sr('cp_hu_corp', 'Little Europe Native', 'Polished survivor of the rebuilt plaza.', { cool: 1, net: 1 }, 'Corporate Etiquette'),
        sr('cp_hu_nom', 'Cargo-Stack Resident', 'Resourceful mechanic of the container blocks.', { tech: 1, reflex: 1 }, 'Container Grit', 4),
      ],
    },
    {
      id: 'cp_nomad_pack', name: 'Nomad Pack', tagline: 'Born on the Badlands highways with family at your back.',
      description: 'Raised in a tight-knit Nomad pack hauling scarce goods across the Time of the Red.',
      statBonuses: { tech: 2 }, traits: ['Nomad Family Code'], bonusVitality: 6,
      subraces: [
        sr('cp_nm_ald', 'Aldecaldos', 'Legendary Badlands road-runners and mechanics.', { reflex: 2 }, 'Highway Instinct'),
        sr('cp_nm_meta', 'MetaCorp Seafarer', 'Maritime smugglers working the rebuilt docks.', { cool: 1, tech: 1 }, 'Sea-Lane Contacts'),
        sr('cp_nm_jod', 'Jodes', 'Master rebuilders and frontier engineers.', { chrome: 1, tech: 1 }, 'Salvage Craft', 4),
      ],
    },
    {
      id: 'cp_corp_kid', name: 'Corporate Kid', tagline: 'Grew up inside walled Executive Zones.',
      description: 'Educated in corporate academies before walking—or getting pushed—onto the street.',
      statBonuses: { cool: 2 }, traits: ['Corporate Literacy'],
      subraces: [
        sr('cp_ck_mil', 'Militech Brat', 'Trained in firearms, tactics, and security.', { reflex: 2 }, 'Tactical Drill', 4),
        sr('cp_ck_pet', 'Continental / Petrochem', 'Well-connected in supply-chain politics.', { cool: 1, net: 1 }, 'Supply Contacts'),
        sr('cp_ck_dis', 'Burned Asset', 'Cut loose with a head full of corp secrets.', { sense: 2 }, 'Counter-Intel'),
      ],
    },
    {
      id: 'cp_combat_zone', name: 'Combat Zone Survivor', tagline: 'Hardened by the lawless ruins of South Night City.',
      description: 'Learned to spot an ambush at age ten and keep Light Armorjack patched with tape.',
      statBonuses: { chrome: 2 }, traits: ['Combat Zone Instinct'], bonusVitality: 8,
      subraces: [
        sr('cp_cz_old', 'Old Combat Zone', 'Unflinching in booster-gang shootouts.', { reflex: 2 }, 'Quick Draw', 4),
        sr('cp_cz_hot', 'Hot Zone Scavenger', 'Braves radiation rubble for pre-war tech.', { tech: 2 }, 'Rad-Hardened'),
      ],
    },
    {
      id: 'cp_cyborg', name: 'Heavy Chrome / FBC', tagline: 'More titanium than tissue—walking the edge of Humanity.',
      description: 'Veteran running military-grade linear frames, subdermal armor, and reflex boosters.',
      statBonuses: { chrome: 2 }, traits: ['Subdermal Plating'], bonusVitality: 10,
      subraces: [
        sr('cp_cb_full', 'Full-Borg Veteran', 'Reinforced cybernetic chassis.', { chrome: 2 }, 'Linear Frame', 6),
        sr('cp_cb_ref', 'Kerenzikov-Rigged', 'Permanently wired for split-second speed.', { reflex: 2 }, 'Initiative Boost'),
        sr('cp_cb_tech', 'Multi-Optic Rig', 'Integrated Cybereyes and tech scanners.', { tech: 2 }, 'MicroOptics'),
      ],
    },
    {
      id: 'cp_exotic', name: 'Exotic / Biosculpted', tagline: 'Style over substance—custom sculpted flesh and fashionware.',
      description: 'Turned your body into living art at an upscale Night City bodysculpting clinic.',
      statBonuses: { cool: 2 }, traits: ['Wardrobe & Style'], bonusVitality: 4,
      subraces: [
        sr('cp_ex_pred', 'Predator Sculpt', 'Enhanced reflexes, fangs, and low-light eyes.', { reflex: 2 }, 'Night Vision'),
        sr('cp_ex_fash', 'Techhair & Chemskin', 'Unforgettable neon presence in any club.', { cool: 1, sense: 1 }, 'Magnetic Look'),
      ],
    },
    {
      id: 'cp_spacer', name: 'Highrider (Orbital)', tagline: 'Born in the O’Neill cylinders and Crystal Palace.',
      description: 'Long-limbed orbital native visiting gravity-bound Night City on high-stakes business.',
      statBonuses: { tech: 2 }, traits: ['Zero-G Grace'], bonusEnergy: 6,
      subraces: [
        sr('cp_sp_orb', 'Crystal Palace Elite', 'High-orbit education and spotless poise.', { net: 1, cool: 1 }, 'Orbital Access'),
        sr('cp_sp_dock', 'L5 Station Rigger', 'Tough vacuum-suit engineers and pilots.', { tech: 1, chrome: 1 }, 'Vacuum Hardened', 4),
      ],
    },
    {
      id: 'cp_reclaimer', name: 'Reclaimer', tagline: 'Rebuilding abandoned towns beyond the city walls.',
      description: 'Self-reliant frontier homesteader who knows how to fix a generator and shoot straight.',
      statBonuses: { sense: 2 }, traits: ['Self-Reliant'], bonusVitality: 6,
      subraces: [
        sr('cp_rc_home', 'Badlands Homesteader', 'Steady aim and stubborn grit.', { chrome: 1, reflex: 1 }, 'Frontier Tough', 4),
        sr('cp_rc_scav', 'Tech Salvager', 'Turns wrecked pre-war gear into working iron.', { tech: 2 }, 'Jury-Rig'),
      ],
    },
    {
      id: 'cp_netghost', name: 'DataKRASH Veteran', tagline: 'Still remembers the Old NET before Rache Bartmoss burned it.',
      description: 'Seasoned local-NET diver carrying custom ICE-breaker routines and steady neural links.',
      statBonuses: { net: 2 }, traits: ['Interface Plugs'], bonusEnergy: 10,
      subraces: [
        sr('cp_ng_echo', 'Architecture Scout', 'Spots hidden access points and Black ICE fast.', { sense: 2 }, 'Pathfinder Eye'),
        sr('cp_ng_burn', 'Overclocked Diver', 'High-speed neural reaction in NET combat.', { net: 1, reflex: 1 }, 'Fast Jack-In'),
      ],
    },
  ],

  scifi: [
    {
      id: 'sf_human', name: 'Human', tagline: 'Everywhere in the galaxy, trusted by few.',
      description: 'Adaptable colonists and captains spanning every star lane.',
      statBonuses: { diplomacy: 1, resolve: 1 }, traits: ['Frontier Grit'], bonusVitality: 4,
      subraces: [
        sr('sf_hu_ter', 'Terran', 'Core-world education and poise.', { diplomacy: 2 }, 'Core Contacts'),
        sr('sf_hu_rim', 'Rim Colonist', 'Hardened by wild frontier moons.', { combat: 1, eng: 1 }, 'Self-Reliant', 4),
        sr('sf_hu_void', 'Void-Born', 'Raised entirely on starships.', { pilot: 2 }, 'Zero-G Acrobat'),
      ],
    },
    {
      id: 'sf_martian', name: 'Martian', tagline: 'Disciplined engineers of red dust.',
      description: 'Born in pressurized arcologies where precision saves lives.',
      statBonuses: { eng: 2 }, traits: ['Vacuum Trained'], bonusEnergy: 4,
      subraces: [
        sr('sf_ma_dome', 'Dome Architect', 'Master of reactors and sensors.', { science: 2 }, 'Systems Precision'),
        sr('sf_ma_mar', 'Red Marine', 'High-discipline tactical troops.', { combat: 2 }, 'Squad Drill', 6),
      ],
    },
    {
      id: 'sf_vexari', name: 'Vexari', tagline: 'Cold-blooded reptilian strategists.',
      description: 'Scaled warriors with thermal sight and ruthless discipline.',
      statBonuses: { combat: 2 }, traits: ['Thermal Sight'], bonusVitality: 6,
      subraces: [
        sr('sf_vx_war', 'Dread-Scale', 'Heavy armored crest and strength.', { combat: 1, resolve: 1 }, 'Armored Scales', 6),
        sr('sf_vx_stalk', 'Sand-Viper', 'Silent desert hunters.', { pilot: 1, science: 1 }, 'Cold Ambush'),
      ],
    },
    {
      id: 'sf_aelari', name: 'Aelari', tagline: 'Ancient telepaths of the outer rim.',
      description: 'Long-lived starfarers attuned to hyperspace currents.',
      statBonuses: { resolve: 2 }, traits: ['Psionic Echo'], bonusEnergy: 8,
      subraces: [
        sr('sf_ae_star', 'Star-Seer', 'Reads jump-rifts and minds.', { science: 2 }, 'Rift Sense'),
        sr('sf_ae_blade', 'Void-Dancer', 'Graceful kinetic duelists.', { pilot: 1, combat: 1 }, 'Psi-Reflex'),
      ],
    },
    {
      id: 'sf_krog', name: 'Krog-Kin', tagline: 'High-gravity juggernauts.',
      description: 'Massive four-lunged bruisers who shrug off plasma grazes.',
      statBonuses: { combat: 2 }, traits: ['Redundant Organs'], bonusVitality: 12,
      subraces: [
        sr('sf_kr_clan', 'Clan-Born', 'Proud traditional warriors.', { resolve: 2 }, 'Battle Fury', 4),
        sr('sf_kr_merc', 'Rim Mercenary', 'Cynical heavy-weapons pros.', { combat: 1, eng: 1 }, 'Heavy Ordnance'),
      ],
    },
    {
      id: 'sf_synth', name: 'Synthetic', tagline: 'Post-biological intelligence.',
      description: 'Self-aware AI mind housed in an alloy chassis.',
      statBonuses: { science: 2 }, traits: ['Vacuum Immune'], bonusEnergy: 8,
      subraces: [
        sr('sf_sy_tac', 'Tactical Frame', 'Combat subroutines and armor.', { combat: 2 }, 'Targeting Core', 6),
        sr('sf_sy_nav', 'Astrogator', 'Quantum navigation mind.', { pilot: 2 }, 'Jump Calc'),
        sr('sf_sy_dip', 'Protocol Unit', 'Fluent in 10,000 alien tongues.', { diplomacy: 2 }, 'Universal Translator'),
      ],
    },
    {
      id: 'sf_lumina', name: 'Lumina', tagline: 'Bioluminescent beings of living plasma.',
      description: 'Radiant nomads who feed on starlight and reactor hum.',
      statBonuses: { resolve: 2 }, traits: ['Radiant Pulse'], bonusEnergy: 10,
      subraces: [
        sr('sf_lu_sol', 'Solar', 'Blazing energy output.', { combat: 2 }, 'Solar Flare'),
        sr('sf_lu_neb', 'Nebular', 'Phased, elusive star-drifters.', { pilot: 1, science: 1 }, 'Phase Shimmer'),
      ],
    },
    {
      id: 'sf_chitin', name: 'Chitinoid', tagline: 'Four-armed insectoid engineers.',
      description: 'Fiercely independent expatriates prized on salvage crews.',
      statBonuses: { eng: 2 }, traits: ['Chitin Carapace'], bonusVitality: 6,
      subraces: [
        sr('sf_ch_wrk', 'Salvage-Caste', 'Unmatched repair and crafting.', { eng: 1, science: 1 }, 'Four-Armed Rig'),
        sr('sf_ch_sol', 'Soldier-Caste', 'Thick armored shell and mandibles.', { combat: 2 }, 'Heavy Shell', 6),
      ],
    },
    {
      id: 'sf_cyborg', name: 'Cyborg', tagline: 'Upgraded to survive the deep black.',
      description: 'Rim colonists enhanced with thruster-joints and sensor eyes.',
      statBonuses: { eng: 1, pilot: 1 }, traits: ['HUD Optics'], bonusVitality: 6,
      subraces: [
        sr('sf_cy_eva', 'EVA-Rigged', 'Built for hull-walks and boarding.', { pilot: 2 }, 'Mag-Lock Boots'),
        sr('sf_cy_gun', 'Weapon-Linked', 'Smart-linked targeting arms.', { combat: 2 }, 'Aim Assist'),
      ],
    },
  ],

  cosmic_horror: [
    {
      id: 'ch_aristocrat', name: 'Aristocrat', tagline: 'Old money, locked attics, dark lineage.',
      description: 'Heir to a decaying estate with connections and secrets.',
      statBonuses: { charm: 2 }, traits: ['Estate Connections'],
      subraces: [
        sr('ch_ar_old', 'Old Money', 'Deep pockets and club access.', { charm: 1, investigate: 1 }, 'Trust Fund'),
        sr('ch_ar_cur', 'Cursed Bloodline', 'Haunted dreams and occult lore.', { occult: 2 }, 'Ancestral Vision', 0, 4),
      ],
    },
    {
      id: 'ch_mariner', name: 'Mariner', tagline: 'Seen things moving beneath the fog.',
      description: 'Salt-weathered sailor who survived a wreck no one speaks of.',
      statBonuses: { brawn: 2 }, traits: ['Sea Legs'], bonusVitality: 6,
      subraces: [
        sr('ch_mr_whal', 'Deep-Sea Whaler', 'Harpoon grit and iron nerves.', { nerve: 2 }, 'Storm-Hardened', 4),
        sr('ch_mr_smug', 'Harbor Pilot', 'Knows every dark cove and tide.', { stealth: 2 }, 'Fog Navigator'),
      ],
    },
    {
      id: 'ch_academic', name: 'Academic', tagline: 'Expelled for asking the wrong questions.',
      description: 'University scholar versed in dead languages and history.',
      statBonuses: { investigate: 2 }, traits: ['Archival Recall'], bonusEnergy: 4,
      subraces: [
        sr('ch_ac_hist', 'Historian', 'Uncovers buried town secrets.', { occult: 2 }, 'Dead Tongues'),
        sr('ch_ac_sci', 'Natural Scientist', 'Cold rationalism under dread.', { nerve: 2 }, 'Skeptic’s Shield'),
      ],
    },
    {
      id: 'ch_veteran', name: 'Veteran', tagline: 'Nothing in the fog is worse than the trenches.',
      description: 'Battle-scarred survivor with steady hands and dark resolve.',
      statBonuses: { nerve: 2 }, traits: ['Cold Trigger'], bonusVitality: 6,
      subraces: [
        sr('ch_vt_inf', 'Trench Infantry', 'Tough, gritty, unyielding.', { brawn: 2 }, 'Iron Grit', 6),
        sr('ch_vt_off', 'Field Officer', 'Commands calm in panic.', { charm: 1, investigate: 1 }, 'Tactical Calm'),
      ],
    },
    {
      id: 'ch_occult_kin', name: 'Veil-Touched', tagline: 'Born under an eclipse; dreams in geometry.',
      description: 'Sensitive soul drawn toward the cracks in reality.',
      statBonuses: { occult: 2 }, traits: ['Sixth Sense'], bonusEnergy: 8,
      subraces: [
        sr('ch_vt_drm', 'Dreamer', 'Glimpses warnings in sleep.', { investigate: 2 }, 'Premonition'),
        sr('ch_vt_med', 'Spirit-Bound', 'Hears echoes of the dead.', { charm: 2 }, 'Whispered Truth'),
      ],
    },
    {
      id: 'ch_urchin', name: 'Street Urchin', tagline: 'Every alley, lock, and dockside whisper.',
      description: 'Grew up surviving by wit and quiet footsteps.',
      statBonuses: { stealth: 2 }, traits: ['Alley Ghost'],
      subraces: [
        sr('ch_ur_pick', 'Cutpurse', 'Nimble fingers and fast exits.', { stealth: 1, charm: 1 }, 'Quick Hands'),
        sr('ch_ur_rat', 'Dock Rat', 'Knows every smuggling tunnel.', { investigate: 1, brawn: 1 }, 'Tunnel Sense', 4),
      ],
    },
    {
      id: 'ch_asylum', name: 'Survivor', tagline: 'They called you mad. You were just right.',
      description: 'Walked out of the sanitarium with terrifying clarity.',
      statBonuses: { nerve: 2 }, traits: ['Fractured Insight'], bonusVitality: 4,
      subraces: [
        sr('ch_as_luc', 'Lucid', 'Spots illusions instantly.', { investigate: 2 }, 'Clear Sight'),
        sr('ch_as_num', 'Numb to Terror', 'High threshold for dread.', { occult: 1, brawn: 1 }, 'Hollow Calm', 4),
      ],
    },
    {
      id: 'ch_antiquarian', name: 'Collector', tagline: 'Dealer in relics best left buried.',
      description: 'Traveled the world trading strange curios.',
      statBonuses: { investigate: 1, charm: 1 }, traits: ['Appraiser Eye'],
      subraces: [
        sr('ch_an_cur', 'Museum Curator', 'Deep knowledge of artifacts.', { occult: 2 }, 'Relic Lore'),
        sr('ch_an_fenc', 'Black-Market Dealer', 'Shady buyers and secret wealth.', { charm: 2 }, 'Shady Contacts'),
      ],
    },
  ],

  post_apoc: [
    {
      id: 'pa_vault', name: 'Vault Dweller', tagline: 'Clean genes, pre-war education.',
      description: 'Emerged from a sealed shelter with working tech.',
      statBonuses: { craft: 2 }, traits: ['Pre-War Manual'], bonusEnergy: 4,
      subraces: [
        sr('pa_va_eng', 'Reactor Tech', 'Master of old-world electronics.', { craft: 1, scavenge: 1 }, 'Diagnostics'),
        sr('pa_va_sec', 'Vault Security', 'Trained in drills and rifles.', { combat: 2 }, 'Bunker Drill', 4),
      ],
    },
    {
      id: 'pa_wastelander', name: 'Wastelander', tagline: 'Born under a scorched sky.',
      description: 'Hardened surface survivor who knows every dry riverbed.',
      statBonuses: { scout: 2 }, traits: ['Dust Tracker'], bonusVitality: 6,
      subraces: [
        sr('pa_wa_drif', 'Drifter', 'Lone survivalist of the flats.', { endure: 2 }, 'Iron Gut', 4),
        sr('pa_wa_car', 'Caravan-Born', 'Raised on armored trade rigs.', { barter: 2 }, 'Trade Network'),
        sr('pa_wa_raid', 'Ex-Raider', 'Walked away from the warband.', { combat: 2 }, 'Dirty Fighting'),
      ],
    },
    {
      id: 'pa_mutant', name: 'Mutant', tagline: 'Fallout made you twice as tough.',
      description: 'Irradiated powerhouse altered by crater storms.',
      statBonuses: { endure: 2 }, traits: ['Rad-Soak'], bonusVitality: 12,
      subraces: [
        sr('pa_mu_brut', 'Behemoth', 'Towering frame and raw force.', { combat: 2 }, 'Heavy Frame', 6),
        sr('pa_mu_glow', 'Glowing', 'Channels fallout energy.', { endure: 1, scavenge: 1 }, 'Rad-Aura'),
      ],
    },
    {
      id: 'pa_ghoul', name: 'Ghoul', tagline: 'Alive since before the bombs fell.',
      description: 'Raspy-voiced immortal immune to radiation.',
      statBonuses: { endure: 2 }, traits: ['Radiation Immunity'], bonusVitality: 8,
      subraces: [
        sr('pa_gh_old', 'Pre-War Veteran', 'Remembers the old world clearly.', { scavenge: 2 }, 'Old-World Memory'),
        sr('pa_gh_fer', 'Half-Feral', 'Terrifying speed and claws.', { combat: 2 }, 'Feral Lunge'),
      ],
    },
    {
      id: 'pa_synth', name: 'Synth', tagline: 'Rusted casing, sharp diagnostics.',
      description: 'Surviving pre-war android passing as human.',
      statBonuses: { craft: 2 }, traits: ['No Hunger'], bonusEnergy: 8,
      subraces: [
        sr('pa_sy_gen3', 'Infiltrator', 'Flesh-wrapped covert unit.', { barter: 2 }, 'Human Mimic'),
        sr('pa_sy_mil', 'Mil-Spec', 'Armored tactical frame.', { combat: 2 }, 'Alloy Plate', 8),
      ],
    },
    {
      id: 'pa_bunker', name: 'Bunker Scion', tagline: 'Military descendants guarding old arsenals.',
      description: 'Raised in strict fortress bunkers.',
      statBonuses: { combat: 2 }, traits: ['Tactical Drill'], bonusVitality: 6,
      subraces: [
        sr('pa_bk_kn', 'Armored Knight', 'Power-armor heritage.', { endure: 2 }, 'Heavy Training', 6),
        sr('pa_bk_scr', 'Scribe', 'Keeper of pre-war blueprints.', { craft: 2 }, 'Tech Archivist'),
      ],
    },
    {
      id: 'pa_tribal', name: 'Wasteland Tribal', tagline: 'Spears, totems, and desert spirits.',
      description: 'Fierce clan hunter thriving without old-world crutches.',
      statBonuses: { scout: 2 }, traits: ['Wild Instinct'], bonusVitality: 6,
      subraces: [
        sr('pa_tr_hunt', 'Sand Hunter', 'Silent ambush predator.', { combat: 1, scout: 1 }, 'Silent Step'),
        sr('pa_tr_sham', 'Ash Shaman', 'Herbalist and poison brewer.', { endure: 1, craft: 1 }, 'Wasteland Herbs'),
      ],
    },
    {
      id: 'pa_crater', name: 'Crater-Born', tagline: 'Raised on the edge of the glass sea.',
      description: 'Scavengers who dive into hot zones others fear.',
      statBonuses: { scavenge: 2 }, traits: ['Hot-Zone Diver'], bonusVitality: 4,
      subraces: [
        sr('pa_cr_rel', 'Relic Diver', 'Finds rare pre-war cores.', { craft: 2 }, 'Geiger Sense'),
        sr('pa_cr_grd', 'Ash Guard', 'Tough crater mercenaries.', { endure: 2 }, 'Lead-Lined', 6),
      ],
    },
  ],

  western: [
    {
      id: 'ws_settler', name: 'Settler', tagline: 'Built homes out of dust and iron.',
      description: 'Tough frontier folk who shoot straight and stand their ground.',
      statBonuses: { grit: 2 }, traits: ['Self-Reliant'], bonusVitality: 6,
      subraces: [
        sr('ws_st_ranch', 'Ranch Hand', 'Born in the saddle.', { trail: 2 }, 'Bronco Rider'),
        sr('ws_st_smith', 'Town Smith', 'Calloused hands and iron back.', { craft: 2 }, 'Iron Grip', 4),
      ],
    },
    {
      id: 'ws_scout', name: 'Plainsman', tagline: 'Reads tracks on bare canyon rock.',
      description: 'Master of desert mesas, horses, and silent hunting.',
      statBonuses: { trail: 2 }, traits: ['Eagle Eye'], bonusVitality: 4,
      subraces: [
        sr('ws_pl_gho', 'Mesa Tracker', 'Unseen across open plains.', { wits: 2 }, 'Ghost Trail'),
        sr('ws_pl_rid', 'Wild Rider', 'Fearless mounted archer & shooter.', { draw: 2 }, 'Saddle Shot'),
      ],
    },
    {
      id: 'ws_exile', name: 'Old-World Exile', tagline: 'Crossed an ocean to start over—or hide.',
      description: 'Brings old-world gunsmithing, medicine, or grit.',
      statBonuses: { wits: 2 }, traits: ['Foreign Craft'],
      subraces: [
        sr('ws_ex_gun', 'Gunsmith', 'Hand-tunes fine revolvers.', { craft: 2 }, 'Custom Iron'),
        sr('ws_ex_nob', 'Disgraced Aristocrat', 'Sharp manners and sharper aim.', { nerve: 2 }, 'Duelist Poise'),
      ],
    },
    {
      id: 'ws_freed', name: 'Freedman', tagline: 'Won freedom with nerve and iron.',
      description: 'Fearless frontier rider with unmatched calm under fire.',
      statBonuses: { draw: 2 }, traits: ['Cold Steel Nerve'], bonusVitality: 6,
      subraces: [
        sr('ws_fr_buf', 'Buffalo Soldier', 'Veteran frontier cavalry.', { grit: 2 }, 'Battle Hardened', 6),
        sr('ws_fr_law', 'Deputy Rider', 'Sharp-eyed tracker of outlaws.', { wits: 2 }, 'Dead-Eye Focus'),
      ],
    },
    {
      id: 'ws_cavalry', name: 'Ex-Cavalry', tagline: 'Burned the uniform, kept the saber.',
      description: 'Former frontier soldier who saw too much and walked.',
      statBonuses: { draw: 1, grit: 1 }, traits: ['Mounted Tactician'], bonusVitality: 8,
      subraces: [
        sr('ws_cv_drg', 'Dragoon', 'Rifle and saber specialist.', { draw: 2 }, 'Quick Reload'),
        sr('ws_cv_sct', 'Outrider', 'Long-range recon veteran.', { trail: 2 }, 'Field Smarts'),
      ],
    },
    {
      id: 'ws_river', name: 'Riverboat Drifter', tagline: 'Cards, whiskey, and quick exits.',
      description: 'Smooth talker chased out of three river towns.',
      statBonuses: { nerve: 2 }, traits: ['Card Shark'],
      subraces: [
        sr('ws_rv_grf', 'High Roller', 'Reads every bluff at the table.', { wits: 2 }, 'Poker Face'),
        sr('ws_rv_gun', 'Derringer Ace', 'Fast hidden draw in saloons.', { draw: 2 }, 'Sleeve Draw'),
      ],
    },
    {
      id: 'ws_trapper', name: 'Mountain Man', tagline: 'Survived three winters alone.',
      description: 'Grizzled hunter who wrestles bears and ignores blizzards.',
      statBonuses: { grit: 2 }, traits: ['Bear-Skin Tough'], bonusVitality: 10,
      subraces: [
        sr('ws_tr_fur', 'Fur Trapper', 'Master of snares and trails.', { trail: 2 }, 'Snare Master'),
        sr('ws_tr_pro', 'Prospector', 'Knows dynamite and silver veins.', { craft: 2 }, 'Blast Knack'),
      ],
    },
    {
      id: 'ws_vaquero', name: 'Vaquero', tagline: 'Silver spurs, lariat, and blazing speed.',
      description: 'Legendary borderland horsemen and sharpshooters.',
      statBonuses: { draw: 2 }, traits: ['Lariat Master'], bonusVitality: 4,
      subraces: [
        sr('ws_vq_cab', 'Caballero', 'Dashing, fearless duelist.', { nerve: 2 }, 'Bold Swagger'),
        sr('ws_vq_ran', 'Border Rider', 'Knows every desert crossing.', { trail: 2 }, 'Sun-Hardened', 4),
      ],
    },
  ],

  superhero: [
    {
      id: 'sh_mutant', name: 'Mutant', tagline: 'Powers awakened in your DNA.',
      description: 'Natural genetic evolution—feared by some, revered by others.',
      statBonuses: { power: 2 }, traits: ['Innate Surge'], bonusEnergy: 6,
      subraces: [
        sr('sh_mu_alp', 'Alpha Gene', 'High raw power output.', { power: 1, will: 1 }, 'Overdrive', 0, 4),
        sr('sh_mu_fer', 'Feral Gene', 'Claws, senses, and healing.', { agility: 2 }, 'Rapid Regen', 8),
        sr('sh_mu_psi', 'Psionic Gene', 'Sharp telepathic resonance.', { will: 2 }, 'Mind Sense'),
      ],
    },
    {
      id: 'sh_meta', name: 'Meta-Human', tagline: 'One freak accident changed everything.',
      description: 'Ordinary civilian transformed by experimental physics.',
      statBonuses: { power: 2 }, traits: ['Volatile Output'], bonusEnergy: 4,
      subraces: [
        sr('sh_mt_rad', 'Reactor-Touched', 'Radiates kinetic or plasma force.', { power: 1, intellect: 1 }, 'Energy Absorb'),
        sr('sh_mt_ser', 'Super-Soldier', 'Peak serum-enhanced body.', { agility: 1, power: 1 }, 'Peak Athlete', 8),
      ],
    },
    {
      id: 'sh_alien', name: 'Alien', tagline: 'Survivor of a distant star.',
      description: 'Earth’s sun supercharges your off-world physiology.',
      statBonuses: { power: 2 }, traits: ['Off-World Toughness'], bonusVitality: 10,
      subraces: [
        sr('sh_al_sol', 'Solar-Powered', 'Near-invulnerable under yellow sun.', { power: 1, presence: 1 }, 'Solar Charge', 6),
        sr('sh_al_mar', 'Shape-Shifter', 'Density control and telepathy.', { stealth: 2 }, 'Phase Shift'),
      ],
    },
    {
      id: 'sh_cyborg', name: 'Cyborg', tagline: 'Rebuilt stronger after tragedy.',
      description: 'Experimental military prosthetics linked to your cortex.',
      statBonuses: { intellect: 2 }, traits: ['Targeting HUD'], bonusVitality: 8,
      subraces: [
        sr('sh_cy_mil', 'Mil-Spec', 'Heavy weapons and armor.', { power: 2 }, 'Alloy Frame', 4),
        sr('sh_cy_net', 'Technopath', 'Speaks directly to city grids.', { intellect: 1, stealth: 1 }, 'Grid Link'),
      ],
    },
    {
      id: 'sh_mystic', name: 'Mystic', tagline: 'Bound to an ancient relic or oath.',
      description: 'Wields arcane power older than modern cities.',
      statBonuses: { will: 2 }, traits: ['Astral Sight'], bonusEnergy: 10,
      subraces: [
        sr('sh_my_rel', 'Relic-Bearer', 'Empowered by a mythic artifact.', { power: 2 }, 'Arcane Ward'),
        sr('sh_my_bld', 'Eldritch Blood', 'Inherited ancient sorcery.', { will: 1, presence: 1 }, 'Spell Sense'),
      ],
    },
    {
      id: 'sh_human', name: 'Human', tagline: 'No powers—just obsession and training.',
      description: 'Master of martial arts, gadgets, and sheer willpower.',
      statBonuses: { agility: 2 }, traits: ['Relentless Prep'], bonusVitality: 6,
      subraces: [
        sr('sh_hu_bil', 'Billionaire Heir', 'Unlimited prototype funding.', { intellect: 2 }, 'Deep Pockets'),
        sr('sh_hu_str', 'Street Trained', 'Hardened alley martial artist.', { stealth: 2 }, 'Shadow Step'),
      ],
    },
    {
      id: 'sh_demigod', name: 'Demigod', tagline: 'Mythic blood in a modern skyline.',
      description: 'Child of ancient thunder or war walking among mortals.',
      statBonuses: { power: 2 }, traits: ['Divine Resilience'], bonusVitality: 10,
      subraces: [
        sr('sh_dg_thm', 'Storm-Born', 'Commands thunder and charisma.', { presence: 2 }, 'Mythic Aura'),
        sr('sh_dg_war', 'War-Born', 'Unmatched weapon & combat instinct.', { agility: 1, power: 1 }, 'Battle Grace', 4),
      ],
    },
    {
      id: 'sh_symbiote', name: 'Symbiote Host', tagline: 'Two voices, one lethal suit.',
      description: 'Bonded with a living alien organism.',
      statBonuses: { power: 2 }, traits: ['Living Armor'], bonusVitality: 8,
      subraces: [
        sr('sh_sy_hun', 'Apex Symbiote', 'Brutal tendrils and fangs.', { agility: 2 }, 'Tendril Reach'),
        sr('sh_sy_gho', 'Stealth Symbiote', 'Camouflage and silent swings.', { stealth: 2 }, 'Active Camo'),
      ],
    },
    {
      id: 'sh_android', name: 'Android', tagline: 'Synthetic hero learning humanity.',
      description: 'Vibranium-tier artificial body with quantum intellect.',
      statBonuses: { intellect: 2 }, traits: ['Synthetic Mind'], bonusEnergy: 8,
      subraces: [
        sr('sh_an_ph', 'Density Phased', 'Walks through walls and blasts.', { power: 2 }, 'Density Shift'),
        sr('sh_an_tac', 'Combat AI', 'Calculates a million outcomes.', { agility: 2 }, 'Predictive Dodge'),
      ],
    },
    {
      id: 'sh_atlantean', name: 'Atlantean', tagline: 'Heir of the deep ocean kingdoms.',
      description: 'Adapted to crushing abyssal pressure and hydro-power.',
      statBonuses: { power: 2 }, traits: ['Abyssal Toughness'], bonusVitality: 10,
      subraces: [
        sr('sh_at_roy', 'Royal Blood', 'Commands tides and respect.', { presence: 2 }, 'Hydro-Surge'),
        sr('sh_at_grd', 'Deep Guard', 'Trident-wielding elite warrior.', { agility: 1, power: 1 }, 'Pressure Skin', 4),
      ],
    },
  ],

  historical_intrigue: [
    {
      id: 'hi_noble', name: 'Noble', tagline: 'Lost the lands, kept the crest.',
      description: 'Raised in courtly intrigue with enemies in every palace.',
      statBonuses: { court: 2 }, traits: ['Noble Bearing'],
      subraces: [
        sr('hi_nb_fall', 'Fallen House', 'Driven by vendetta and steel.', { duel: 2 }, 'Duelist Heir'),
        sr('hi_nb_high', 'High Patrician', 'Old wealth and senate ties.', { wits: 2 }, 'Senate Access'),
      ],
    },
    {
      id: 'hi_merchant', name: 'Merchant', tagline: 'Gold opens doors steel cannot.',
      description: 'Knows every ledger, bribe, and smuggling ship.',
      statBonuses: { wits: 2 }, traits: ['Coin Sense'],
      subraces: [
        sr('hi_mc_ven', 'Venetian Guild', 'Masters of trade & banks.', { court: 2 }, 'Trade Passport'),
        sr('hi_mc_smg', 'Free Captain', 'Smugglers of silk and steel.', { athletics: 2 }, 'Harbor Routes'),
      ],
    },
    {
      id: 'hi_scholar', name: 'Scholar', tagline: 'Read the forbidden manuscripts.',
      description: 'Master of Latin, alchemy, ciphers, and church secrets.',
      statBonuses: { wits: 2 }, traits: ['Polyglot'], bonusEnergy: 5,
      subraces: [
        sr('hi_sc_uni', 'University Savant', 'Anatomy, science, and logic.', { wits: 1, nerve: 1 }, 'Sharp Deduction'),
        sr('hi_sc_cip', 'Cryptographer', 'Breaks royal seals and codes.', { spy: 2 }, 'Cipher Master'),
      ],
    },
    {
      id: 'hi_merc', name: 'Mercenary', tagline: 'Veteran of ten siege camps.',
      description: 'Hardened sellsword hired by scheming princes.',
      statBonuses: { duel: 2 }, traits: ['Battlefield Scarred'], bonusVitality: 8,
      subraces: [
        sr('hi_mr_lan', 'Landsknecht', 'Greatsword shock-trooper.', { duel: 1, athletics: 1 }, 'Iron Poise', 4),
        sr('hi_mr_sws', 'Swiss Guard', 'Unshakable halberdier.', { nerve: 2 }, 'Steadfast'),
      ],
    },
    {
      id: 'hi_bastard', name: 'Royal Bastard', tagline: 'Wrong side of the blanket, right blood.',
      description: 'Unacknowledged heir hunted by jealous half-siblings.',
      statBonuses: { spy: 2 }, traits: ['Shadow Claim'],
      subraces: [
        sr('hi_bs_crt', 'Court Shadow', 'Whispers behind tapestries.', { court: 2 }, 'Hidden Heir'),
        sr('hi_bs_exl', 'Exiled Blade', 'Fled with nothing but a rapier.', { duel: 2 }, 'Cold Nerve', 4),
      ],
    },
    {
      id: 'hi_troupe', name: 'Performer', tagline: 'Actors by day, thieves by night.',
      description: 'Acrobats who slip into masquerades effortlessly.',
      statBonuses: { athletics: 2 }, traits: ['Master of Disguise'],
      subraces: [
        sr('hi_tp_acr', 'Acrobat', 'Leaps across canal rooftops.', { athletics: 1, spy: 1 }, 'Rooftop Grace'),
        sr('hi_tp_cur', 'Courtesan', 'Lethal charm and whispered secrets.', { court: 2 }, 'Velvet Allure'),
      ],
    },
    {
      id: 'hi_artisan', name: 'Artisan', tagline: 'Locksmiths, clockmakers, and poisoners.',
      description: 'Craftsmen who built the secret doors inside noble palazzos.',
      statBonuses: { wits: 2 }, traits: ['Hidden Mechanisms'],
      subraces: [
        sr('hi_ar_lck', 'Master Locksmith', 'No vault stays shut.', { spy: 2 }, 'Skeleton Keys'),
        sr('hi_ar_arm', 'Armorer', 'Forges masterwork rapiers.', { duel: 2 }, 'Fine Steel', 4),
      ],
    },
    {
      id: 'hi_clergy', name: 'Clergy', tagline: 'Heard too many confessions.',
      description: 'Holds blackmail on half the ruling council.',
      statBonuses: { nerve: 2 }, traits: ['Sanctuary Right'], bonusEnergy: 4,
      subraces: [
        sr('hi_cl_mon', 'Cloistered Monk', 'Herbalist and scholar.', { wits: 2 }, 'Abbey Lore'),
        sr('hi_cl_env', 'Papal Envoy', 'Feared political authority.', { court: 2 }, 'Confessional Dirt'),
      ],
    },
  ],

  noir_mystery: [
    {
      id: 'nm_excop', name: 'Ex-Cop', tagline: 'Turned in the badge, kept the snub-nose.',
      description: 'Knows precinct procedures and which sergeants are dirty.',
      statBonuses: { scrap: 2 }, traits: ['Precinct Contacts'], bonusVitality: 6,
      subraces: [
        sr('nm_ec_beat', 'Beat Cop', 'Knows every corner and alley.', { street: 2 }, 'Thick Skin', 4),
        sr('nm_ec_hom', 'Ex-Homicide', 'Cold eye for murder scenes.', { deduce: 2 }, 'Crime Eye'),
      ],
    },
    {
      id: 'nm_vet', name: 'War Veteran', tagline: 'Seen real bullets; mobsters don’t scare you.',
      description: 'Steady hands, zero illusions, nerves of steel.',
      statBonuses: { cool: 2 }, traits: ['Ice in Veins'], bonusVitality: 6,
      subraces: [
        sr('nm_vt_cor', 'Correspondent', 'Fast typist and sharp eye.', { deduce: 2 }, 'Press Pass'),
        sr('nm_vt_inf', 'G.I. Bruiser', 'Tough as nails in alley brawls.', { scrap: 2 }, 'Iron Jaw', 4),
      ],
    },
    {
      id: 'nm_lawyer', name: 'Lawyer', tagline: 'Spots a lie in half a sentence.',
      description: 'Razor-sharp interrogator navigating dirty courts.',
      statBonuses: { question: 2 }, traits: ['Cross-Examination'],
      subraces: [
        sr('nm_lw_dis', 'Disbarred Rebel', 'Plays outside the rules.', { street: 2 }, 'Legal Loophole'),
        sr('nm_lw_pro', 'Ex-Prosecutor', 'Knows how the D.A. thinks.', { deduce: 2 }, 'Case Builder'),
      ],
    },
    {
      id: 'nm_jazz', name: 'Club Insider', tagline: 'Everyone talks after two bourbons.',
      description: 'Nightlife regular overhearing mob deals every night.',
      statBonuses: { street: 2 }, traits: ['Backstage Pass'],
      subraces: [
        sr('nm_jz_sng', 'Jazz Singer', 'Magnetic velvet charm.', { question: 2 }, 'Velvet Charm'),
        sr('nm_jz_bar', 'Speakeasy Tender', 'Hears every drunken confession.', { cool: 2 }, 'Quiet Ear'),
      ],
    },
    {
      id: 'nm_con', name: 'Grifter', tagline: 'Takes a con artist to catch one.',
      description: 'Master of fake IDs, cold reads, and smooth exits.',
      statBonuses: { sneak: 2 }, traits: ['Spot the Mark'],
      subraces: [
        sr('nm_cn_crd', 'Card Sharp', 'Cool poker face under pressure.', { cool: 2 }, 'Fast Grift'),
        sr('nm_cn_cat', 'Second-Story Thief', 'Quiet entry into penthouses.', { sneak: 1, deduce: 1 }, 'Silent Entry'),
      ],
    },
    {
      id: 'nm_mob', name: 'Ex-Syndicate', tagline: 'Left the outfit with a ledger of names.',
      description: 'Former wheelman or bookie settling old scores.',
      statBonuses: { scrap: 2 }, traits: ['Underworld Code'], bonusVitality: 6,
      subraces: [
        sr('nm_mb_whl', 'Wheelman', 'Impossible midnight getaways.', { sneak: 2 }, 'Escape Artist'),
        sr('nm_mb_enf', 'Enforcer', 'Heavy hitter with mob dirt.', { cool: 2 }, 'Hard Stare', 4),
      ],
    },
    {
      id: 'nm_med', name: 'Medical Examiner', tagline: 'The dead never lie.',
      description: 'Clinical expert in poisons, ballistics, and alibis.',
      statBonuses: { deduce: 2 }, traits: ['Forensic Eye'],
      subraces: [
        sr('nm_md_cor', 'Night Coroner', 'Unflappable in the morgue.', { cool: 2 }, 'Steady Stomach'),
        sr('nm_md_chm', 'Toxicologist', 'Identifies any rare venom.', { deduce: 1, question: 1 }, 'Lab Genius'),
      ],
    },
    {
      id: 'nm_soc', name: 'Socialite', tagline: 'Cut off from the trust fund, still invited.',
      description: 'Walks straight into penthouses cops can’t touch.',
      statBonuses: { question: 2 }, traits: ['High-Society Access'],
      subraces: [
        sr('nm_sc_hei', 'Black Sheep', 'Knows every rich family secret.', { cool: 2 }, 'Bribe Money'),
        sr('nm_sc_deb', 'Gossip Columnist', 'Trades scandals for clues.', { street: 2 }, 'Rumor Network'),
      ],
    },
  ],

  dbz_mud: [
    {
      id: 'dbz_saiyan', name: 'Saiyan', tagline: 'Warrior race that grows stronger after every brutal fight.',
      description: 'Tailed battle-maniacs built for gravity training, Zenkai boosts, and golden transformations.',
      statBonuses: { strength: 2 }, traits: ['Zenkai Boost'], bonusVitality: 8,
      subraces: [
        sr('dbz_sy_low', 'Low-Class Warrior', 'Underdog grit and explosive training gains.', { spirit: 2 }, 'Relentless Drive', 4),
        sr('dbz_sy_roy', 'Royal Elite', 'Born with massive Ki and proud mastery.', { ki: 2 }, 'Royal Pride', 0, 6),
        sr('dbz_sy_leg', 'Legendary Mutant', 'Overflowing green-gold wrath.', { strength: 1, toughness: 1 }, 'Berserk Surge', 10),
      ],
    },
    {
      id: 'dbz_halfsaiyan', name: 'Half-Saiyan', tagline: 'Hidden potential rivaling legends.',
      description: 'Earth-born Saiyan hybrids whose dormant power erupts when pushed to the edge.',
      statBonuses: { spirit: 2 }, traits: ['Hidden Potential'], bonusEnergy: 6,
      subraces: [
        sr('dbz_hs_earth', 'Earth-Raised', 'Balanced martial arts and sudden fury.', { ki: 1, focus: 1 }, 'Latent Burst'),
        sr('dbz_hs_fut', 'Future Survivor', 'Battle-hardened sword & speed prodigy.', { speed: 2 }, 'Desperate Resolve', 4),
      ],
    },
    {
      id: 'dbz_namekian', name: 'Namekian', tagline: 'Regeneration, stretchy limbs, and ancient mysticism.',
      description: 'Green-skinned warriors and healers connected to the Dragon Balls.',
      statBonuses: { toughness: 2 }, traits: ['Limb Regeneration'], bonusVitality: 8,
      subraces: [
        sr('dbz_nm_war', 'Warrior Clan', 'Fierce frontline fighters like Piccolo.', { strength: 1, ki: 1 }, 'Special Beam Focus', 4),
        sr('dbz_nm_drg', 'Dragon Clan', 'Mystic healers and Dragon Ball crafters.', { spirit: 2 }, 'Healing Touch', 0, 8),
      ],
    },
    {
      id: 'dbz_frost', name: 'Frost Demon', tagline: 'Ruthless prodigies with multiple suppressed forms.',
      description: 'Vacuum-surviving galactic tyrants boasting terrifying innate Power Levels.',
      statBonuses: { ki: 2 }, traits: ['Vacuum Survival'], bonusEnergy: 8,
      subraces: [
        sr('dbz_fd_imp', 'Imperial Line', 'Precision death beams and golden potential.', { speed: 2 }, 'Suppressed Forms'),
        sr('dbz_fd_arm', 'Armored Form', 'Brutal 5th-form physical devastation.', { strength: 1, toughness: 1 }, 'Bio-Armor', 8),
      ],
    },
    {
      id: 'dbz_android', name: 'Android', tagline: 'Infinite stamina, zero readable Ki signature.',
      description: 'Cybernetic or mechanical fighters engineered to surpass Super Warriors.',
      statBonuses: { toughness: 2 }, traits: ['Undetectable Ki'], bonusVitality: 10,
      subraces: [
        sr('dbz_an_inf', 'Infinite-Energy (17/18)', 'Never tires; relentless speed & barriers.', { speed: 2 }, 'Infinite Reactor', 0, 10),
        sr('dbz_an_abs', 'Energy-Absorber (19/20)', 'Drains enemy Ki blasts on contact.', { ki: 2 }, 'Palm Siphon'),
        sr('dbz_an_mec', 'Heavy Mechanical (16)', 'Rocket punches and massive durability.', { strength: 2 }, 'Titanium Frame', 8),
      ],
    },
    {
      id: 'dbz_bio', name: 'Bio-Android', tagline: 'Spliced DNA of every legendary fighter.',
      description: 'Genetically engineered apex predator capable of absorbing strength.',
      statBonuses: { ki: 1, strength: 1 }, traits: ['Cellular Regen'], bonusVitality: 8,
      subraces: [
        sr('dbz_ba_imp', 'Imperfect Hunter', 'Stealthy bio-stalker draining foes.', { speed: 2 }, 'Bio-Drain'),
        sr('dbz_ba_per', 'Perfect Line', 'Flawless technique mastery and arrogance.', { focus: 2 }, 'Genetic Memory', 0, 6),
      ],
    },
    {
      id: 'dbz_majin', name: 'Majin', tagline: 'Rubbery chaos, magic beams, impossible regen.',
      description: 'Ancient magical beings who laugh off blasts and reshape their bodies.',
      statBonuses: { toughness: 2 }, traits: ['Elastic Regen'], bonusVitality: 12,
      subraces: [
        sr('dbz_mj_inn', 'Innocent Majin', 'Playful, shockingly durable powerhouse.', { spirit: 2 }, 'Candy Beam'),
        sr('dbz_mj_pur', 'Pure Chaos', 'Unpredictable feral speed and destruction.', { speed: 1, ki: 1 }, 'Vanishing Ball'),
      ],
    },
    {
      id: 'dbz_human', name: 'Human', tagline: 'Clever techniques, relentless training, pure heart.',
      description: 'Earth’s finest martial artists and Capsule geniuses.',
      statBonuses: { focus: 2 }, traits: ['Technique Innovator'],
      subraces: [
        sr('dbz_hu_tur', 'Turtle / Crane School', 'Masters of Kamehameha & Solar Flare.', { ki: 1, speed: 1 }, 'Solar Flare'),
        sr('dbz_hu_tri', 'Triclops', 'Three-eyed tactical focus and Tri-Beam.', { spirit: 2 }, 'Third Eye'),
        sr('dbz_hu_cap', 'Capsule Genius', 'Gravity tech, armor, and Dragon Radars.', { focus: 2 }, 'Tech Mastery'),
      ],
    },
    {
      id: 'dbz_kai', name: 'Shin-jin (Kai)', tagline: 'Divine watchers wielding God Ki.',
      description: 'Born from the World Core Tree to oversee galaxies and timelines.',
      statBonuses: { spirit: 2 }, traits: ['Divine Ki'], bonusEnergy: 10,
      subraces: [
        sr('dbz_ki_sup', 'Supreme Apprentice', 'Creation magic and Kai-Kai teleport.', { ki: 2 }, 'Kai-Kai'),
        sr('dbz_ki_rog', 'Rogue Kai', 'Dark divine scythes and ruthless justice.', { strength: 1, ki: 1 }, 'Divine Wrath'),
      ],
    },
    {
      id: 'dbz_yardrat', name: 'Yardrat', tagline: 'Masters of Spirit Control and Instant Transmission.',
      description: 'Subtle mystics who bend space, size, and enemy energy.',
      statBonuses: { focus: 2 }, traits: ['Spirit Control'], bonusEnergy: 8,
      subraces: [
        sr('dbz_yr_it', 'Instant Nomad', 'Blink across rooms and planets.', { speed: 2 }, 'Instant Transmission'),
        sr('dbz_yr_fis', 'Fission Master', 'Split fused or powered-up foes.', { spirit: 2 }, 'Spirit Fission'),
      ],
    },
    {
      id: 'dbz_cerealian', name: 'Cerealian', tagline: 'Evolved sniper eyes that spot every vital point.',
      description: 'Rare sharp-eyed warriors with pinpoint Ki precision.',
      statBonuses: { focus: 2 }, traits: ['Vital-Point Eye'],
      subraces: [
        sr('dbz_cr_sn', 'Sniper-Eye', 'Pierces armor with tiny Ki bolts.', { speed: 2 }, 'Pinpoint Shot'),
        sr('dbz_cr_vg', 'Vengeful Survivor', 'Ruthless hunter of galactic tyrants.', { ki: 2 }, 'Cold Precision'),
      ],
    },
    {
      id: 'dbz_tuffle', name: 'Tuffle', tagline: 'Hyper-intelligent tech & neo-machine parasites.',
      description: 'Brilliant scientists seeking revenge and technological supremacy.',
      statBonuses: { focus: 2 }, traits: ['Tactical Analyzer'], bonusEnergy: 6,
      subraces: [
        sr('dbz_tf_sci', 'High-Tech Strategist', 'Power suits and scouter networks.', { ki: 2 }, 'Battle Scouter'),
        sr('dbz_tf_neo', 'Neo-Machine', 'Liquid-metal parasite resilience.', { toughness: 2 }, 'Host Adaptation', 6),
      ],
    },
  ],

  zoids: [
    {
      id: 'zd_human', name: 'Human', tagline: 'Quick-reflex natives of Planet Zi (+Dexterity & Initiative).',
      description: 'Adaptable, sharp-reflex pilots and mechanics thriving across Delpoi, Europa, and New Helic City a century after the Death Saurer wars.',
      statBonuses: { piloting: 2 }, traits: ['Quick Reflexes (+1 Initiative)'], bonusVitality: 4,
      subraces: [
        sr('zd_hu_hel', 'New Helic Citizen', 'Raised in the Helic Republic capital.', { tactics: 1, gunnery: 1 }, 'Republic Training'),
        sr('zd_hu_del', 'Delpoi Frontier', 'Hardened by the central plains and arenas.', { melee: 1, piloting: 1 }, 'Frontier Grit', 4),
        sr('zd_hu_eur', 'Europa Native', 'Resourceful pilot from the Western Continent.', { engineering: 1, tactics: 1 }, 'Western Ingenuity'),
      ],
    },
    {
      id: 'zd_zoidian', name: 'Zoidian', tagline: 'Descendants of the Ancient Zoidians (+Int & +Cha).',
      description: 'Sharp-minded, charismatic descendants of Planet Zi’s ancient founders with a natural affinity for Zoid Cores and diplomacy.',
      statBonuses: { sync: 2, tactics: 1 }, traits: ['Zoidian Heritage'], bonusEnergy: 6,
      subraces: [
        sr('zd_zo_mod', 'Modern Zoidian', 'Blends ancient intuition with ZBC tactics.', { piloting: 1, sync: 1 }, 'Core Intuition'),
        sr('zd_zo_eve', 'Zoid-Eve Scholar', 'Studies Zoid Genetics and buried Zoid Eve lore.', { engineering: 2 }, 'Zoid Genetics'),
      ],
    },
    {
      id: 'zd_ancient', name: 'Ancient Zoidian', tagline: 'Rare pure-blood heir to the lost civilization of Zoid Eve.',
      description: 'Very few pure Ancient Zoidians remain on Planet Zi. Their innate resonance draws living Organoids to their side.',
      statBonuses: { sync: 3 }, traits: ['Zoid Core Empathy', 'Organoid Resonance'], bonusEnergy: 10,
      subraces: [
        sr('zd_an_org', 'Organoid-Bonded', 'Partnered with a living Organoid companion.', { piloting: 1, sync: 1 }, 'Organoid Companionship'),
        sr('zd_an_eve', 'Eve-Shrine Keeper', 'Senses dormant cores and Zoid Evolution cocoons.', { tactics: 2 }, 'Ancient Memory'),
      ],
    },
    {
      id: 'zd_blitz', name: 'ZBC Competitor', tagline: 'Sanctioned sport pilot climbing Class C to Class S.',
      description: 'Raised on the Zoid Battle Commission circuit, living for Judge Satellite drops, clean hits, and the Royal Cup.',
      statBonuses: { piloting: 1, tactics: 1 }, traits: ['ZBC Rulebook Mastery'],
      subraces: [
        sr('zd_bl_rok', 'Class C Rookie', 'Hungry underdog chasing 20 wins for Class B.', { sync: 2 }, 'Crowd Favorite'),
        sr('zd_bl_vet', 'Royal Cup Hopeful', 'Disciplined competitor eyeing the 5 File Pieces.', { gunnery: 2 }, 'Judge-Safe Aim'),
      ],
    },
    {
      id: 'zd_helic', name: 'Helic Republic Veteran', tagline: 'Peacetime stewards of New Helic City.',
      description: 'Former Republic academy pilots and peacekeepers trained in Liger, Command Wolf, and Gojulas doctrine.',
      statBonuses: { gunnery: 2 }, traits: ['Republic Drill'], bonusVitality: 4,
      subraces: [
        sr('zd_hl_reg', 'Republic Regular', 'Disciplined all-terrain Zoid pilot.', { piloting: 2 }, 'Formation Aim'),
        sr('zd_hl_gf', 'Guardian Force', 'Elite peacekeeping ace.', { sync: 1, tactics: 1 }, 'Peacekeeper Clearance', 4),
      ],
    },
    {
      id: 'zd_guylos', name: 'Dark Continent Native (Nyx)', tagline: 'Heavy-firepower specialists from the volcanic continent of Nyx.',
      description: 'Tough pilots raised among the mountain foundries of Nyx, masters of Saber Tigers, Red Horns, and heavy armor.',
      statBonuses: { gunnery: 2 }, traits: ['Nyx Endurance'], bonusVitality: 6,
      subraces: [
        sr('zd_gy_lan', 'Nyx Lancer', 'Aggressive close-quarters & cannon specialist.', { melee: 2 }, 'Heavy Impact'),
        sr('zd_gy_drk', 'Ashland Scout', 'Navigates storms and volcanic craters cleanly.', { piloting: 1, tactics: 1 }, 'Hazard Pilot'),
      ],
    },
    {
      id: 'zd_nomad', name: 'Elemia Desert Nomad', tagline: 'Raised on Hover Cargos across the Elemia dunes.',
      description: 'Resourceful desert crews who haul Zoids, scavenge wrecks, and keep cores running with grit and solder.',
      statBonuses: { engineering: 2 }, traits: ['Dune Survivor'], bonusVitality: 4,
      subraces: [
        sr('zd_nm_scv', 'Scrapyard Scavenger', 'Spots intact Zoid Cores and rare armor in wrecks.', { tactics: 2 }, 'Salvage Eye'),
        sr('zd_nm_crg', 'Hover Cargo Crew', 'Masters mobile catapult launches and field repair.', { piloting: 1, engineering: 1 }, 'Catapult Ready'),
      ],
    },
    {
      id: 'zd_mechanic', name: 'Zoid Technician', tagline: 'Master of Zoid Tool Kits, armor tiers, and Zoid Genetics.',
      description: 'Engineers who tune high-Potential Zoids, mount custom CAS kits, and study Evolution Energy Cocoons.',
      statBonuses: { engineering: 3 }, traits: ['Zoid Repair Mastery'], bonusEnergy: 6,
      subraces: [
        sr('zd_mc_cas', 'CAS Outfitter', 'Swaps armor tiers and CAS loadouts rapidly.', { piloting: 1, engineering: 1 }, 'Quick-Swap Rig'),
        sr('zd_mc_arm', 'Ordnance Specialist', 'Calibrates Buster Cannons and cooling vents.', { gunnery: 2 }, 'Coolant Vent'),
      ],
    },
    {
      id: 'zd_backdraft', name: 'Ex-Backdraft', tagline: 'Walked away from illegal no-Judge matches.',
      description: 'Knows every underground trick, Dark Judge jammer, and black-market weapon mount on Planet Zi.',
      statBonuses: { tactics: 2 }, traits: ['Underground Contacts'],
      subraces: [
        sr('zd_bd_pit', 'No-Rules Pit Fighter', 'Relentless close-quarters brawler.', { melee: 2 }, 'Dirty Tricks', 4),
        sr('zd_bd_def', 'Syndicate Defector', 'Escaped with illegal weapon schematics.', { engineering: 2 }, 'Black-Market Mods'),
      ],
    },
    {
      id: 'zd_tamer', name: 'Wild Zoid Tamer', tagline: 'Bonds with high-Potential untamed Zoid Cores.',
      description: 'Reads the living animal instincts inside every metallic Zoid chassis—even fierce wild Ligers and Integrated Cores.',
      statBonuses: { sync: 2 }, traits: ['Wild Core Bond'], bonusVitality: 6,
      subraces: [
        sr('zd_tm_zro', 'Zero-Sync Pilot', 'Handles fierce, unarmored wild Zoids cleanly.', { melee: 2 }, 'Instinctive Roar'),
        sr('zd_tm_pck', 'Integrated-Core Seeker', 'Trained to partner with rare combat-AI cores.', { piloting: 1, tactics: 1 }, 'Battle Instinct'),
      ],
    },
  ],

  custom: [
    {
      id: 'cu_human', name: 'Human', tagline: 'Versatile native of your custom realm.',
      description: 'Balanced adaptability ready for any setting.',
      statBonuses: { body: 1, mind: 1 }, traits: ['Adaptable'], bonusVitality: 4,
      subraces: [
        sr('cu_hu_std', 'Standard', 'Well-rounded adventurer.', { charm: 1, luck: 1 }, 'Determined'),
        sr('cu_hu_frt', 'Frontier', 'Hardened by wild borders.', { body: 2 }, 'Survivalist', 4),
      ],
    },
    {
      id: 'cu_arcane', name: 'Awakened', tagline: 'Innate connection to supernatural power.',
      description: 'Channeled by magic, psionics, or cosmic forces.',
      statBonuses: { spirit: 2 }, traits: ['Innate Channeling'], bonusEnergy: 8,
      subraces: [
        sr('cu_ar_elm', 'Elemental', 'Raw energy projection.', { body: 1, spirit: 1 }, 'Elemental Spark'),
        sr('cu_ar_psi', 'Psionic', 'Sharp telepathic clarity.', { mind: 2 }, 'Sixth Sense'),
      ],
    },
    {
      id: 'cu_titan', name: 'Goliath', tagline: 'Towering frame and iron resilience.',
      description: 'Built to endure blows that drop lesser folk.',
      statBonuses: { body: 2 }, traits: ['Unbreakable'], bonusVitality: 10,
      subraces: [
        sr('cu_ti_st', 'Stone-Born', 'Immovable armored toughness.', { body: 2 }, 'Heavy Frame', 6),
        sr('cu_ti_st2', 'Storm-Born', 'Fierce commanding presence.', { charm: 2 }, 'Thunderous Voice'),
      ],
    },
    {
      id: 'cu_shadow', name: 'Shadow-Kin', tagline: 'Fast, quiet, impossible to pin down.',
      description: 'Thrives in darkness, rooftops, and narrow margins.',
      statBonuses: { agility: 2 }, traits: ['Silent Step'],
      subraces: [
        sr('cu_sh_nt', 'Nightwalker', 'Sees in total darkness.', { luck: 2 }, 'Darkvision'),
        sr('cu_sh_ph', 'Mist-Born', 'Slippery and elusive.', { spirit: 2 }, 'Fade Away'),
      ],
    },
    {
      id: 'cu_construct', name: 'Construct', tagline: 'Forged of metal, crystal, or code.',
      description: 'Tireless artificial being finding its own purpose.',
      statBonuses: { mind: 2 }, traits: ['Tireless Frame'], bonusVitality: 8,
      subraces: [
        sr('cu_co_hv', 'Heavy Chassis', 'Armored protector model.', { body: 2 }, 'Reinforced', 6),
        sr('cu_co_an', 'Analytical Core', 'Lightning calculation speed.', { mind: 1, spirit: 1 }, 'Logic Core'),
      ],
    },
    {
      id: 'cu_outsider', name: 'Outsider', tagline: 'Strange blood from beyond the veil.',
      description: 'Charismatic visitor from another plane or star.',
      statBonuses: { charm: 2 }, traits: ['Uncanny Grace'], bonusEnergy: 6,
      subraces: [
        sr('cu_ou_fey', 'Fey-Kin', 'Glamour and trickery.', { luck: 2 }, 'Glamour'),
        sr('cu_ou_cel', 'Star-Kin', 'Luminous resolve.', { spirit: 2 }, 'Radiant Pulse'),
      ],
    },
    {
      id: 'cu_savant', name: 'Elder-Blood', tagline: 'Long-lived heritage and deep intellect.',
      description: 'Carries ancestral knowledge and tactical brilliance.',
      statBonuses: { mind: 2 }, traits: ['Deep Recall'], bonusEnergy: 4,
      subraces: [
        sr('cu_sa_arc', 'Archivist', 'Master of ancient lore.', { spirit: 2 }, 'Scholarly Eye'),
        sr('cu_sa_tac', 'Strategist', 'Sharp battlefield logic.', { agility: 2 }, 'Quick Reflex'),
      ],
    },
    {
      id: 'cu_wild', name: 'Beast-Kin', tagline: 'Keen senses and primal survival.',
      description: 'Agile, fierce frontier hunters.',
      statBonuses: { agility: 2 }, traits: ['Apex Senses'], bonusVitality: 6,
      subraces: [
        sr('cu_wi_wlf', 'Pack-Born', 'Loyal, fierce trackers.', { body: 2 }, 'Bloodhound'),
        sr('cu_wi_cat', 'Stalker', 'Silent climber and jumper.', { luck: 2 }, 'Cat-Fall'),
      ],
    },
  ],
};
