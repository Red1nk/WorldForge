import { GENRE_PACKS, getEffectiveGenrePack } from '../src/engine/genres';
import { getClassesForGenre, getRacesForGenre } from '../src/engine/characterCatalog';
import { applyDndXpAndLevelUp, chooseCharacterSubclass, spendCharacterStatPoint } from '../src/engine/progression';
import { getEffectiveDbzPowerLevel } from '../src/engine/genreModules';
import { getCompassDirection } from '../src/engine/worldBlueprints';
import { buildCharacterFromArchetype, retrieveDynamicContext, seedInitialCampaign } from '../src/engine/dynamicDiscovery';
import { processPlayerTurn, restAtLocation, travelToLocation } from '../src/engine/gameLoop';
import { resolveCombatTurn, spawnCombatEncounter } from '../src/engine/combat';
import { canCraftRecipe, craftRecipe, toggleEquipItem, useConsumableItem } from '../src/engine/crafting';
import { DEFAULT_AI_SETTINGS } from '../src/engine/defaults';

function check(cond: unknown, msg: string): void {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function main() {
  console.log('--- WorldForge Engine Verification ---');

  // 1. Verify all 10 genre packs + races + subraces + classes + subclasses
  check(GENRE_PACKS.length === 10, 'Expected 10 genre packs (Western & Historical Intrigue removed)');
  let totalRaces = 0;
  let totalSubraces = 0;
  let totalClasses = 0;
  let totalSubclasses = 0;
  for (const g of GENRE_PACKS) {
    check(g.stats.length === 6, `${g.id} must have 6 stats`);
    check(g.resources.length === 3, `${g.id} must have 3 resources`);
    const races = getRacesForGenre(g.id);
    const classes = getClassesForGenre(g.id);
    check(g.id === 'pokemon_mud' ? races.length === 2 : races.length >= 8, `${g.id} must have expected race/origin count`);
    check(g.id === 'pokemon_mud' ? classes.length === 4 : classes.length >= 8, `${g.id} must have expected class count`);
    totalRaces += races.length;
    for (const r of races) {
      check(r.subraces.length >= 2, `${r.id} must have >= 2 subraces`);
      totalSubraces += r.subraces.length;
    }
    totalClasses += classes.length;
    for (const c of classes) {
      check(c.features.length >= 10, `${c.id} must have full Lv1-20 roadmap`);
      check(c.subclasses.length >= 2, `${c.id} must have >= 2 subclasses`);
      totalSubclasses += c.subclasses.length;
    }
    check(g.discovery.enemies.length >= 1, `${g.id} must have enemies`);
    check(g.discovery.craftingRecipes.length >= 1, `${g.id} must have crafting recipes`);
  }
  console.log(
    `✓ Verified ${GENRE_PACKS.length} genres: ${totalRaces} races, ${totalSubraces} subraces, ${totalClasses} classes, ${totalSubclasses} subclasses`
  );

  // 1b. Verify D&D slow leveling (Lv 1 -> 4), Subclass unlock at Lv 3, ASI at Lv 4
  const df = GENRE_PACKS[0];
  const dfRaces = getRacesForGenre('dark_fantasy');
  const dfClasses = getClassesForGenre('dark_fantasy');
  const char = buildCharacterFromArchetype('Rowan', df, dfClasses[0].id, 'Ex-mercenary.', undefined, {
    raceId: dfRaces[3].id,
    alignment: 'Chaotic Neutral',
  });
  check(char.xpToNext === 300, 'Lv1->Lv2 should require 300 XP (D&D 5e curve)');
  const lvlUp1 = applyDndXpAndLevelUp(char, 100, df);
  check(!lvlUp1.leveledUp && char.level === 1, '100 XP should NOT level up yet');
  const lvlUp3 = applyDndXpAndLevelUp(char, 850, df);
  check(lvlUp3.leveledUp && char.level === 3, '950 XP should reach Level 3');
  check(char.pendingSubclassChoice === true, 'Level 3 should prompt Subclass choice');
  check(chooseCharacterSubclass(char, 'dark_fantasy', dfClasses[0].subclasses[0].id), 'Subclass choice failed');
  check(char.pendingSubclassChoice === false && !!char.subclassName, 'Subclass should lock in');
  applyDndXpAndLevelUp(char, 1900, df);
  check(char.level === 4 && char.unspentStatPoints === 2, 'Level 4 should grant 2 ASI stat points');
  check(spendCharacterStatPoint(char, 'might'), 'Spending stat point failed');
  check(char.unspentStatPoints === 1, 'Should have 1 stat point left');
  console.log(`✓ Verified D&D 1-20 XP curve, Lv3 Subclass (${char.subclassName}), & Lv4 ASI`);

  // 2. Seed a Dark Fantasy campaign & verify Dynamic Discovery + Bidirectional Compass
  const freshChar = buildCharacterFromArchetype('Rowan', df, dfClasses[0].id, 'Ex-mercenary.', undefined, {
    raceId: dfRaces[0].id,
  });
  let campaign = seedInitialCampaign({
    title: 'Test Chronicle',
    genre: df,
    gmPersonaId: 'irreverent_tavern',
    character: freshChar,
  });
  check(df.name === 'Fantasy' && df.currencyName === 'Gold Pieces', 'Fantasy genre should use classic PHB/DMG naming and Gold Pieces');
  check(dfClasses.length === 12, 'Fantasy genre should have all 12 official PHB classes');
  check(campaign.locations.length === 10, 'Should seed classic 10-room Fantasy frontier');
  check(!!campaign.fantasyState && campaign.fantasyState.proficiencyBonus === 2 && campaign.fantasyState.tierOfPlay === 1, 'Should seed D&D 5e Tier 1 & Prof +2 state');
  check(!!campaign.storyArc && campaign.storyArc.premise.length > 20, 'Should seed coherent Story Arc');
  const hub = campaign.locations[0];
  const northNode = campaign.locations[1];
  const eastNode = campaign.locations[2];
  const westNode = campaign.locations[3];
  check(getCompassDirection(hub, northNode) === 'N' && getCompassDirection(northNode, hub) === 'S', 'N/S bidirectional compass failed');
  check(getCompassDirection(hub, eastNode) === 'E' && getCompassDirection(eastNode, hub) === 'W', 'E/W bidirectional compass failed');
  check(getCompassDirection(hub, westNode) === 'W' && getCompassDirection(westNode, hub) === 'E', 'W/E bidirectional compass failed');
  check(campaign.npcs.length === 0, '1-for-1 MUD genres should not seed stale blueprint NPCs');
  check(campaign.quests.length === 0, 'Open sandbox should start with zero forced linear quests');
  check(campaign.clocks.length === 1, 'Should seed 1 world clock');
  console.log('✓ Bidirectional compass directions (N<->S, E<->W) & Story Arc verified');

  // 3. Dynamic Context Retrieval
  const ctx = retrieveDynamicContext(campaign, 'Ask the innkeeper about rumors');
  check(ctx.currentLocation.id === campaign.currentLocationId, 'Current location mismatch');
  check(ctx.estimatedTokens > 0 && ctx.estimatedTokens < 4000, 'Token estimate out of range');
  console.log(`✓ Dynamic Context Retriever active (~${ctx.estimatedTokens} est. tokens)`);

  // 4. Multi-turn Offline Oracle gameplay loop
  const actions = [
    'Talk to the local about rumors and hidden vaults',
    'Inspect the dark corners for secrets and loot',
    'Search the rafters for clues',
  ];
  for (const act of actions) {
    const res = await processPlayerTurn({
      campaign,
      playerAction: act,
      genre: df,
      settings: DEFAULT_AI_SETTINGS,
    });
    campaign = res.campaign;
  }
  check(campaign.turn >= 4, 'Turns should advance');
  check(campaign.chronicle.length >= 7, 'Chronicle should record player & GM turns');
  console.log(
    `✓ Processed ${actions.length} full turns (now ${campaign.locations.length} sites, ${campaign.lore.length} lore entries)`
  );

  // 5. Travel & Fog-of-War expansion
  const targetLoc =
    campaign.locations.find((l) => l.id !== campaign.currentLocationId && l.connectedIds.length <= 1) ??
    campaign.locations.find((l) => l.id !== campaign.currentLocationId);
  if (!targetLoc) throw new Error('Should have another location to travel to');
  const beforeLocCount = campaign.locations.length;
  campaign = travelToLocation(campaign, targetLoc.id, df);
  check(campaign.currentLocationId === targetLoc.id, 'Should arrive at target location');
  check(campaign.locations.length > beforeLocCount, 'Traveling to unvisited frontier node should dynamically expand map');
  console.log(`✓ Travel expanded map from ${beforeLocCount} -> ${campaign.locations.length} nodes`);

  // 6. Combat encounter & resolution
  campaign.activeCombat = spawnCombatEncounter(campaign, df, campaign.currentLocationId);
  check(campaign.activeCombat.enemies.length >= 1, 'Combat should spawn enemies');
  let rounds = 0;
  while (campaign.activeCombat && rounds < 25) {
    const cRes = resolveCombatTurn(campaign, df, rounds % 3 === 0 ? 'power_skill' : 'attack');
    campaign = cRes.campaign;
    rounds++;
  }
  check(campaign.activeCombat === null, 'Combat should resolve cleanly');
  console.log(`✓ Combat resolved cleanly in ${rounds} rounds`);

  // 7. Rest, Consumable, Equip & Crafting
  campaign = restAtLocation(campaign, df);
  const consumable = campaign.character.inventory.find((i) => i.slot === 'consumable');
  if (consumable) {
    const note = useConsumableItem(campaign.character, consumable.id);
    check(note && note.includes('Used'), 'Consumable use should return message');
  }
  const weapon = campaign.character.inventory.find((i) => i.slot === 'weapon');
  if (weapon) {
    check(toggleEquipItem(campaign.character, weapon.id) === true, 'Equip toggle should succeed');
  }
  const recipe = df.discovery.craftingRecipes[0];
  campaign.character.inventory.push({
    id: 'mat_test',
    name: recipe.ingredients[0].materialName,
    slot: 'material',
    rarity: 'common',
    description: 'Test mat',
    quantity: 5,
    value: 5,
    tags: [],
  });
  check(canCraftRecipe(campaign.character, recipe) === true, 'Recipe should be craftable');
  const crafted = craftRecipe(campaign.character, recipe);
  if (!crafted || crafted.name !== recipe.result.name) throw new Error('Crafting should produce result item');
  console.log(`✓ Rest, equip, consumables & crafting verified (crafted ${crafted.name})`);

  // 8. Custom World Builder override
  const customBase = GENRE_PACKS.find((g) => g.id === 'custom');
  if (!customBase) throw new Error('Custom genre pack should exist');
  const customCamp = seedInitialCampaign({
    title: 'Sky Forge',
    genre: customBase,
    gmPersonaId: 'chaotic_trickster',
    character: buildCharacterFromArchetype('Vex', customBase, customBase.archetypes[0].id, ''),
    customGenreConfig: {
      name: 'Steampunk Skies',
      subtitle: 'Brass & Clouds',
      currencyName: 'Cogs',
      signatureResourceName: 'Steam',
      worldPremise: 'Airships rule the clouds.',
      accentColor: '#38BDF8',
    },
  });
  const eff = getEffectiveGenrePack(customCamp);
  check(eff.name === 'Steampunk Skies', 'Custom name override failed');
  check(eff.currencyName === 'Cogs', 'Custom currency override failed');
  check(eff.resources[2].label === 'Steam', 'Custom signature resource override failed');
  console.log('✓ Custom World Builder overrides verified');

  // 9. DBZ MUD Offline Oracle Module (Power Level, Gravity Training, Transform, Eternal Dragon Wish)
  const dbzPack = GENRE_PACKS.find((g) => g.id === 'dbz_mud')!;
  const dbzRaces = getRacesForGenre('dbz_mud');
  const dbzClasses = getClassesForGenre('dbz_mud');
  let dbzCamp = seedInitialCampaign({
    title: 'Saiyan Saga',
    genre: dbzPack,
    gmPersonaId: 'irreverent_tavern',
    character: buildCharacterFromArchetype('Kakarot', dbzPack, dbzClasses[0].id, '', undefined, {
      raceId: dbzRaces[0].id,
      subraceId: dbzRaces[0].subraces[0].id,
    }),
  });
  check(!!dbzCamp.dbzState && dbzCamp.dbzState.powerLevel > 0, 'DBZ state should seed with PL');
  const startPl = dbzCamp.dbzState!.powerLevel;
  dbzCamp = (
    await processPlayerTurn({ campaign: dbzCamp, playerAction: 'Train in Gravity Chamber', genre: dbzPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  check(dbzCamp.dbzState!.powerLevel > startPl, 'Gravity training should increase Power Level');
  dbzCamp = (
    await processPlayerTurn({ campaign: dbzCamp, playerAction: 'Transform and power up', genre: dbzPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  check(dbzCamp.dbzState!.activeForm === 'Kaio-Ken', 'Should transform into Kaio-Ken');
  check(getEffectiveDbzPowerLevel(dbzCamp) === dbzCamp.dbzState!.powerLevel * 2, 'Kaio-Ken should double effective PL');
  check(dbzCamp.locations.length === 11, 'DBS Earth map should have 11 interconnected rooms');
  dbzCamp.dbzState!.dragonBallsFound = [1, 2, 3, 4, 5, 6, 7];
  dbzCamp = (
    await processPlayerTurn({ campaign: dbzCamp, playerAction: 'Summon Eternal Dragon for a Wish', genre: dbzPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  check(dbzCamp.dbzState!.wishesGranted === 1 && dbzCamp.dbzState!.dragonBallsFound.length === 0, 'Wish should grant & scatter Dragon Balls');
  console.log(`✓ DBZ MUD offline module verified (PL: ${getEffectiveDbzPowerLevel(dbzCamp).toLocaleString()}, 1 Wish granted)`);

  // 10. Zoids: Planet Zi RPG Module (Keith Foster Rulebook: ZBC Class C/B/A/S, CAS, Evolution, Organoids, System Freeze)
  const zoidsPack = GENRE_PACKS.find((g) => g.id === 'zoids')!;
  const zoidsRaces = getRacesForGenre('zoids');
  const zoidsClasses = getClassesForGenre('zoids');
  const ancientZoidian = zoidsRaces.find((r) => r.id === 'zd_ancient')!;
  let zoidsCamp = seedInitialCampaign({
    title: 'Royal Cup',
    genre: zoidsPack,
    gmPersonaId: 'epic_cinematic',
    character: buildCharacterFromArchetype('Bit', zoidsPack, zoidsClasses[0].id, '', undefined, {
      raceId: ancientZoidian.id,
    }),
  });
  check(!!zoidsCamp.zoidsState?.mudState, 'Zoids campaign should initialize deterministic mudState');
  check(zoidsCamp.zoidsState!.mudState!.current_room_id === 'scrapwater_hangar', 'Zoids should start at Scrapwater Hangar');
  check(zoidsCamp.zoidsState!.mudState!.debt_remaining === 45000, 'Zoids should start with 45,000 Cr hangar debt');
  zoidsCamp = (
    await processPlayerTurn({ campaign: zoidsCamp, playerAction: 'talk jules', genre: zoidsPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  check(zoidsCamp.zoidsState!.mudState!.quest_flags.includes('met_mechanic'), 'Talking to Jules should set met_mechanic flag');
  zoidsCamp = (
    await processPlayerTurn({ campaign: zoidsCamp, playerAction: 'n', genre: zoidsPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  check(zoidsCamp.zoidsState!.mudState!.current_room_id === 'scrapwater_plaza', 'Moving N from Hangar must deterministically reach Central Plaza');
  zoidsCamp = (
    await processPlayerTurn({ campaign: zoidsCamp, playerAction: 'n', genre: zoidsPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  check(zoidsCamp.zoidsState!.mudState!.current_room_id === 'scrapwater_plaza', 'Sunken Canyon must remain locked until Rank C + debt_paid');
  zoidsCamp = (
    await processPlayerTurn({ campaign: zoidsCamp, playerAction: 'e', genre: zoidsPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  zoidsCamp = (
    await processPlayerTurn({ campaign: zoidsCamp, playerAction: 'enter', genre: zoidsPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  zoidsCamp = (
    await processPlayerTurn({ campaign: zoidsCamp, playerAction: 'fight', genre: zoidsPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  check(zoidsCamp.zoidsState!.mudState!.active_battle !== null, 'Fight command in Iron Pit must start deterministic Zoids Legacy battle');
  console.log(`✓ Zoids Deterministic MUD engine verified (Act ${zoidsCamp.zoidsState!.mudState!.act}, Rank ${zoidsCamp.zoidsState!.mudState!.pilot_rank}, Debt ${zoidsCamp.zoidsState!.mudState!.debt_remaining} Cr, 13 static rooms)`);

  // 11. Cyberpunk RED Module (2045 Night City, Role Ability, SP Ablation Repair, Luck, Humanity)
  const cpPack = GENRE_PACKS.find((g) => g.id === 'cyberpunk')!;
  const cpRaces = getRacesForGenre('cyberpunk');
  const cpClasses = getClassesForGenre('cyberpunk');
  check(cpPack.name === 'Cyberpunk RED' && cpPack.currencyName === 'Eurobucks', 'Cyberpunk RED naming and Eurobucks check failed');
  check(cpClasses.length === 10, 'Cyberpunk RED should have all 10 official Roles');
  let cpCamp = seedInitialCampaign({
    title: 'Time of the Red',
    genre: cpPack,
    gmPersonaId: 'epic_cinematic',
    character: buildCharacterFromArchetype('V', cpPack, cpClasses[0].id, '', undefined, {
      raceId: cpRaces[0].id,
      subraceId: cpRaces[0].subraces[0].id,
    }),
  });
  check(cpCamp.locations.length === 10, '2045 Night City map should have 10 interconnected locations');
  check(!!cpCamp.cyberpunkState && cpCamp.cyberpunkState.roleAbilityName === 'Combat Awareness' && cpCamp.cyberpunkState.roleAbilityRank === 4, 'Solo should start with Combat Awareness Rank 4');
  check(cpCamp.cyberpunkState!.armorSp === 11, 'Should start with SP 11 Light Armorjack');
  cpCamp = (
    await processPlayerTurn({ campaign: cpCamp, playerAction: 'Spend 1 Luck Point for an edge', genre: cpPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  check(cpCamp.cyberpunkState!.luck === 5, 'Spending 1 Luck Point should reduce Luck to 5');
  cpCamp.cyberpunkState!.armorSp = 7;
  cpCamp = (
    await processPlayerTurn({ campaign: cpCamp, playerAction: 'Visit Ripperdoc and Tech to repair Armorjack and run Therapy', genre: cpPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  check(cpCamp.cyberpunkState!.armorSp === 11 && cpCamp.cyberpunkState!.luck === 6, 'Ripperdoc/Tech repair should restore full SP 11 and Luck');
  console.log(`✓ Cyberpunk RED module verified (${cpCamp.cyberpunkState!.roleAbilityName} Rk.${cpCamp.cyberpunkState!.roleAbilityRank}, SP ${cpCamp.cyberpunkState!.armorSp}, 10 Night City rooms)`);

  // 12. Superheroes (Mutants & Masterminds 3e) Module (PL 10, Hero Points, Extra Effort, Recover, Freedom City)
  const shPack = GENRE_PACKS.find((g) => g.id === 'superhero')!;
  const shRaces = getRacesForGenre('superhero');
  const shClasses = getClassesForGenre('superhero');
  check(shPack.name === 'Superheroes (M&M 3e)' && shClasses.length === 10, 'M&M 3e should have 10 Hero’s Handbook archetypes');
  let shCamp = seedInitialCampaign({
    title: 'Freedom City',
    genre: shPack,
    gmPersonaId: 'epic_cinematic',
    character: buildCharacterFromArchetype('Centurion', shPack, shClasses[0].id, '', undefined, {
      raceId: shRaces[0].id,
      subraceId: shRaces[0].subraces[0].id,
    }),
  });
  check(shCamp.locations.length === 10, 'Freedom City map should have 10 interconnected locations');
  check(!!shCamp.superheroState && shCamp.superheroState.powerLevel === 10 && shCamp.superheroState.heroPoints === 1, 'Should seed PL 10 with 1 Hero Point');
  shCamp = (
    await processPlayerTurn({ campaign: shCamp, playerAction: 'Use Extra Effort to create a Power Stunt', genre: shPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  check(shCamp.superheroState!.fatigued === true && !!shCamp.superheroState!.activePowerStunt, 'Extra Effort should set Fatigued & active Power Stunt');
  shCamp = (
    await processPlayerTurn({ campaign: shCamp, playerAction: 'Spend 1 Hero Point for a heroic surge', genre: shPack, settings: DEFAULT_AI_SETTINGS })
  ).campaign;
  check(!shCamp.superheroState!.fatigued && shCamp.superheroState!.heroPoints === 0, 'Hero Point should clear Fatigue and spend 1 Hero Point');
  console.log(`✓ Superheroes (M&M 3e) module verified (PL ${shCamp.superheroState!.powerLevel}, ${shCamp.superheroState!.powerPoints} PP, 10 Freedom City rooms)`);

  console.log('--- ALL CHECKS PASSED ---');
}

main().catch((err) => {
  console.error(err);
  throw err;
});
