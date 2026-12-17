import { CraftingRecipe, InventoryItem, PlayerCharacter } from '../types/game';
import { clamp, makeId } from '../utils/id';

export function addItemToInventory(
  character: PlayerCharacter,
  itemTemplate: Omit<InventoryItem, 'id' | 'quantity' | 'equipped'>,
  qty = 1
): InventoryItem {
  const stackable = itemTemplate.slot === 'consumable' || itemTemplate.slot === 'material';
  if (stackable) {
    const existing = character.inventory.find((i) => i.name === itemTemplate.name);
    if (existing) {
      existing.quantity += qty;
      return existing;
    }
  }
  const created: InventoryItem = {
    ...itemTemplate,
    id: makeId('item'),
    quantity: qty,
    equipped: false,
  };
  character.inventory.push(created);
  return created;
}

export function toggleEquipItem(character: PlayerCharacter, itemId: string): boolean {
  const target = character.inventory.find((i) => i.id === itemId);
  if (!target) return false;
  if (!['weapon', 'armor', 'accessory', 'tool'].includes(target.slot)) return false;

  if (target.equipped) {
    target.equipped = false;
    return true;
  }
  // Unequip other items in same slot
  for (const item of character.inventory) {
    if (item.slot === target.slot && item.equipped) {
      item.equipped = false;
    }
  }
  target.equipped = true;
  return true;
}

export function useConsumableItem(character: PlayerCharacter, itemId: string): string | null {
  const idx = character.inventory.findIndex((i) => i.id === itemId);
  if (idx === -1) return null;
  const item = character.inventory[idx];
  if (item.slot !== 'consumable') return null;

  const notes: string[] = [];
  if (item.healVitality) {
    const before = character.vitality;
    character.vitality = clamp(character.vitality + item.healVitality, 0, character.maxVitality);
    notes.push(`+${character.vitality - before} HP`);
  }
  if (item.healEnergy) {
    const before = character.energy;
    character.energy = clamp(character.energy + item.healEnergy, 0, character.maxEnergy);
    notes.push(`+${character.energy - before} Energy`);
  }
  if (item.deltaSignature) {
    character.signature = clamp(character.signature + item.deltaSignature, 0, character.maxSignature);
    notes.push(`${item.deltaSignature > 0 ? '+' : ''}${item.deltaSignature} Special`);
  }

  item.quantity -= 1;
  if (item.quantity <= 0) {
    character.inventory.splice(idx, 1);
  }
  return `Used ${item.name} (${notes.join(', ') || 'applied'}).`;
}

export function canCraftRecipe(character: PlayerCharacter, recipe: CraftingRecipe): boolean {
  return recipe.ingredients.every((ing) => {
    const total = character.inventory
      .filter((i) => i.name.toLowerCase() === ing.materialName.toLowerCase())
      .reduce((sum, i) => sum + i.quantity, 0);
    return total >= ing.count;
  });
}

export function craftRecipe(character: PlayerCharacter, recipe: CraftingRecipe): InventoryItem | null {
  if (!canCraftRecipe(character, recipe)) return null;

  for (const ing of recipe.ingredients) {
    let remaining = ing.count;
    for (let i = character.inventory.length - 1; i >= 0 && remaining > 0; i--) {
      const item = character.inventory[i];
      if (item.name.toLowerCase() === ing.materialName.toLowerCase()) {
        const take = Math.min(item.quantity, remaining);
        item.quantity -= take;
        remaining -= take;
        if (item.quantity <= 0) character.inventory.splice(i, 1);
      }
    }
  }

  return addItemToInventory(character, recipe.result, 1);
}
