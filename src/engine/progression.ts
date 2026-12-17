import { ClassFeature, GenreId, GenrePack, PlayerCharacter } from '../types/game';
import { getClassById, getSubclassById } from './characterCatalog';
import { statToModifier } from './dice';

/**
 * Classic D&D 5e cumulative XP thresholds for Levels 1 through 20.
 * Leveling takes real play time and feels genuinely earned.
 */
export const DND_XP_THRESHOLDS: number[] = [
  0, // Lv 1
  300, // Lv 2
  900, // Lv 3 (Subclass Unlock!)
  2700, // Lv 4 (ASI +2)
  6500, // Lv 5 (Major Tier-2 Milestone)
  14000, // Lv 6
  23000, // Lv 7 (Subclass Feature)
  34000, // Lv 8 (ASI +2)
  48000, // Lv 9
  64000, // Lv 10
  85000, // Lv 11 (Subclass Feature)
  100000, // Lv 12 (ASI +2)
  120000, // Lv 13
  140000, // Lv 14
  165000, // Lv 15 (Subclass Feature)
  195000, // Lv 16 (ASI +2)
  225000, // Lv 17
  265000, // Lv 18
  305000, // Lv 19 (ASI +2)
  355000, // Lv 20 (Capstone)
];

const ASI_LEVELS = new Set([4, 8, 12, 16, 19]);

export function getXpToNextLevel(currentLevel: number): number {
  if (currentLevel >= 20) return 0;
  return DND_XP_THRESHOLDS[currentLevel] - DND_XP_THRESHOLDS[currentLevel - 1];
}

export function applyDndXpAndLevelUp(
  character: PlayerCharacter,
  xpGain: number,
  genre: GenrePack
): {
  leveledUp: boolean;
  newLevel: number;
  unlockedFeatures: ClassFeature[];
  unlockedSubclassPrompt: boolean;
  gainedStatPoints: number;
} {
  if (character.level >= 20 || xpGain <= 0) {
    return {
      leveledUp: false,
      newLevel: character.level,
      unlockedFeatures: [],
      unlockedSubclassPrompt: false,
      gainedStatPoints: 0,
    };
  }

  character.xp += xpGain;
  let leveledUp = false;
  let unlockedSubclassPrompt = false;
  let gainedStatPoints = 0;
  const newlyUnlocked: ClassFeature[] = [];

  const cls = getClassById(genre.id, character.archetypeId);
  const sub = getSubclassById(genre.id, character.archetypeId, character.subclassId);
  const gritKey = genre.stats[5]?.key ?? genre.stats[0].key;

  while (character.level < 20 && character.xp >= character.xpToNext) {
    character.xp -= character.xpToNext;
    character.level += 1;
    character.xpToNext = getXpToNextLevel(character.level);
    leveledUp = true;

    // Hit Die HP gain (D&D average fixed roll + resilience mod, min 3)
    const hitDie = character.hitDie || cls.hitDie || 8;
    const gritMod = Math.max(0, statToModifier(character.stats[gritKey] ?? 10));
    const hpGain = Math.max(3, Math.floor(hitDie / 2) + 1 + gritMod);
    character.maxVitality += hpGain;
    character.vitality = character.maxVitality;

    const energyGain = hitDie === 6 ? 6 : hitDie === 8 ? 5 : 4;
    character.maxEnergy += energyGain;
    character.energy = character.maxEnergy;

    // Unlock core class features at this level
    for (const feat of cls.features) {
      if (feat.level === character.level) {
        if (!character.unlockedFeatures.some((f) => f.name === feat.name && f.level === feat.level)) {
          character.unlockedFeatures.push(feat);
          newlyUnlocked.push(feat);
        }
      }
    }

    // Unlock Subclass Choice at Level 3
    if (character.level === 3 && !character.subclassId) {
      character.pendingSubclassChoice = true;
      unlockedSubclassPrompt = true;
    }

    // Unlock Subclass features if subclass already chosen
    if (sub) {
      for (const sFeat of sub.features) {
        if (sFeat.level === character.level) {
          if (!character.unlockedFeatures.some((f) => f.name === sFeat.name && f.level === sFeat.level)) {
            character.unlockedFeatures.push(sFeat);
            newlyUnlocked.push(sFeat);
          }
        }
      }
    }

    // Ability Score Improvement at Lv 4, 8, 12, 16, 19
    if (ASI_LEVELS.has(character.level)) {
      character.unspentStatPoints = (character.unspentStatPoints || 0) + 2;
      gainedStatPoints += 2;
    }
  }

  return {
    leveledUp,
    newLevel: character.level,
    unlockedFeatures: newlyUnlocked,
    unlockedSubclassPrompt,
    gainedStatPoints,
  };
}

export function chooseCharacterSubclass(
  character: PlayerCharacter,
  genreId: GenreId,
  subclassId: string
): boolean {
  const sub = getSubclassById(genreId, character.archetypeId, subclassId);
  if (!sub) return false;
  character.subclassId = sub.id;
  character.subclassName = sub.name;
  character.pendingSubclassChoice = false;

  for (const feat of sub.features) {
    if (feat.level <= character.level) {
      if (!character.unlockedFeatures.some((f) => f.name === feat.name && f.level === feat.level)) {
        character.unlockedFeatures.push(feat);
      }
    }
  }
  return true;
}

export function spendCharacterStatPoint(character: PlayerCharacter, statKey: string): boolean {
  if (!character.unspentStatPoints || character.unspentStatPoints <= 0) return false;
  const current = character.stats[statKey] ?? 10;
  if (current >= 20) return false;
  character.stats[statKey] = current + 1;
  character.unspentStatPoints -= 1;
  return true;
}
