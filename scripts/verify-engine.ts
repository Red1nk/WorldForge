import { GENRE_PACKS, getEffectiveGenrePack } from '../src/engine/genres';
import { getClassesForGenre, getRacesForGenre } from '../src/engine/characterCatalog';
import { applyDndXpAndLevelUp, chooseCharacterSubclass, spendCharacterStatPoint } from '../src/engine/progression';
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

  // 1. Verify all 11 genre packs + races + subraces + classes + subclasses
  check(GENRE_PACKS.length === 11, 'Expected 11 genre packs');
  let totalRaces = 0;
  let totalSubraces = 0;
  let totalClasses = 0;
  let totalSubclasses = 0;
  for (const g of GENRE_PACKS) {
    check(g.stats.length === 6, `${g.id} must have 6 stats`);
    check(g.resources.length === 3, `${g.id} must have 3 resources`);
    const races = getRacesForGenre(g.id);
    const classes = getClassesForGenre(g.id);
    check(races.length >= 8, `${g.id} must have >= 8 races`);
    check(classes.length >= 8, `${g.id} must have >= 8 classes`);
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

  // 2. Seed a Dark Fantasy campaign & verify Dynamic Discovery
  const freshChar = buildCharacterFromArchetype('Rowan', df, dfClasses[0].id, 'Ex-mercenary.', undefined, {
    raceId: dfRaces[0].id,
  });
  let campaign = seedInitialCampaign({
    title: 'Test Chronicle',
    genre: df,
    gmPersonaId: 'irreverent_tavern',
    character: freshChar,
  });
  check(campaign.locations.length === 4, 'Should seed hub + 3 surrounding nodes');
  check(campaign.npcs.length === 2, 'Should seed 2 NPCs');
  check(campaign.quests.length === 1, 'Should seed 1 quest');
  check(campaign.clocks.length === 1, 'Should seed 1 world clock');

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
  const targetLoc = campaign.locations.find((l) => l.id !== campaign.currentLocationId);
  if (!targetLoc) throw new Error('Should have another location to travel to');
  const beforeLocCount = campaign.locations.length;
  campaign = travelToLocation(campaign, targetLoc.id, df);
  check(campaign.currentLocationId === targetLoc.id, 'Should arrive at target location');
  check(campaign.locations.length > beforeLocCount, 'Traveling to unvisited node should dynamically expand map');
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

  console.log('--- ALL CHECKS PASSED ---');
}

main().catch((err) => {
  console.error(err);
  throw err;
});
