import {
  AISettings,
  DiceRollResult,
  GenrePack,
  PlayerCharacter,
} from '../types/game';
import { makeId, randInt } from '../utils/id';

export function getEffectiveStat(character: PlayerCharacter, statKey: string): number {
  let base = character.stats[statKey] ?? 10;
  for (const item of character.inventory) {
    if (item.equipped && item.statBonuses?.[statKey]) {
      base += item.statBonuses[statKey];
    }
  }
  for (const effect of character.statusEffects) {
    if (effect.statModifier?.[statKey]) {
      base += effect.statModifier[statKey];
    }
  }
  return base;
}

export function statToModifier(statValue: number): number {
  return Math.floor((statValue - 10) / 2);
}

export function rollArbitraryDice(sides: number, count = 1, bonus = 0): { rolls: number[]; total: number } {
  const rolls: number[] = [];
  for (let i = 0; i < count; i++) {
    rolls.push(randInt(1, sides));
  }
  const total = rolls.reduce((a, b) => a + b, 0) + bonus;
  return { rolls, total };
}

/**
 * Tabletop DM rule: only call for a dice roll when an action is genuinely
 * contested, risky, deceptive, physical, or uncertain — NOT for normal
 * conversation, arriving somewhere, looking around, resting, or routine choices.
 */
export function actionRequiresDiceRoll(action: string, locationDanger = 1): boolean {
  const lower = action.toLowerCase().trim();

  // Explicit risky / contested / uncertain actions ALWAYS warrant a skill check
  const riskyPattern =
    /\b(attack|fight|shoot|strike|ambush|slash|punch|kick|grapple|disarm|brawl|duel|confront|intervene|challenge|sneak|hide|stealth|steal|pickpocket|lockpick|pick lock|break in|force|smash|pry|hack|breach|jack in|bypass|bluff|lie|deceive|intimidate|threaten|bribe|haggle|interrogate|persuade|convince|seduce|climb|leap|jump|dodge|flee|escape|chase|disable|defuse|cast|ritual|hex|train|gravity|extra effort|power stunt|salvage|search|investigate|track|scout|scan|radar|patrol|evolve|organoid)\b/;
  if (riskyPattern.test(lower)) {
    return true;
  }

  // Routine story, dialogue, arrival, rest, gear/mode switches NEVER need a roll
  const routinePattern =
    /\b(arrive|talk|speak|ask|tell|say|greet|introduce|meet|listen|hear|chat|reply|answer|nod|sit|stand|walk|head|go|step|enter|leave|browse|buy|order|drink|eat|rest|sleep|recover|repair|coolant|vent|swap|transform|luck|hero point|inspiration|prepare|check|read|look around|watch|wait|accept|decline|agree|refuse|thank)\b/;
  if (routinePattern.test(lower)) {
    return false;
  }

  // Open-ended creative actions only roll if the room itself is actively dangerous (danger >= 3)
  return locationDanger >= 3;
}

export function inferStatForAction(action: string, genre: GenrePack): { statKey: string; statLabel: string } {
  const lower = action.toLowerCase();
  const stats = genre.stats;

  // Keyword heuristics matched against genre stat keys & descriptions
  const keywordGroups: { words: string[]; index: number }[] = [
    { words: ['attack', 'smash', 'break', 'force', 'fight', 'shoot', 'draw', 'kick', 'push', 'lift', 'strike', 'duel'], index: 0 },
    { words: ['sneak', 'hide', 'dodge', 'pick', 'climb', 'run', 'escape', 'steal', 'shadow', 'pilot', 'jump'], index: 1 },
    { words: ['search', 'inspect', 'investigate', 'examine', 'clue', 'read', 'decode', 'hack', 'breach', 'scan', 'deduce', 'look'], index: 2 },
    { words: ['cast', 'magic', 'ritual', 'craft', 'repair', 'build', 'tech', 'occult', 'ward', 'hex', 'jury'], index: 3 },
    { words: ['talk', 'persuade', 'bribe', 'bluff', 'lie', 'intimidate', 'ask', 'barter', 'flirt', 'seduce', 'interrogate', 'parley'], index: 4 },
    { words: ['resist', 'endure', 'sense', 'spot', 'track', 'listen', 'pray', 'meditate', 'calm', 'scout'], index: 5 },
  ];

  for (const group of keywordGroups) {
    if (group.words.some((w) => lower.includes(w))) {
      const chosen = stats[group.index] ?? stats[0];
      return { statKey: chosen.key, statLabel: chosen.label };
    }
  }
  // Fallback to stat 2 (investigation/wits) or 4 (social)
  const fallback = stats[2] ?? stats[0];
  return { statKey: fallback.key, statLabel: fallback.label };
}

export function rollSkillCheck(params: {
  character: PlayerCharacter;
  statKey: string;
  statLabel: string;
  danger: number;
  difficultyMode: AISettings['difficulty'];
  advantage?: 'advantage' | 'disadvantage' | 'normal';
}): DiceRollResult {
  const { character, statKey, statLabel, danger, difficultyMode, advantage = 'normal' } = params;
  const effStat = getEffectiveStat(character, statKey);
  const mod = statToModifier(effStat);

  const r1 = randInt(1, 20);
  const r2 = advantage === 'normal' ? r1 : randInt(1, 20);
  const rawRolls = advantage === 'normal' ? [r1] : [r1, r2];
  const keptRoll =
    advantage === 'advantage'
      ? Math.max(r1, r2)
      : advantage === 'disadvantage'
        ? Math.min(r1, r2)
        : r1;

  const modeOffset = difficultyMode === 'story' ? -2 : difficultyMode === 'brutal' ? 2 : 0;
  const dc = Math.max(8, Math.min(20, 9 + danger * 2 + modeOffset));
  const total = keptRoll + mod;

  let outcome: DiceRollResult['outcome'];
  if (keptRoll === 20) {
    outcome = 'crit_success';
  } else if (keptRoll === 1) {
    outcome = 'crit_failure';
  } else if (total >= dc + 2) {
    outcome = 'success';
  } else if (total >= dc - 2) {
    outcome = 'partial';
  } else {
    outcome = 'failure';
  }

  return {
    id: makeId('roll'),
    formula: `1d20 ${mod >= 0 ? `+ ${mod}` : `- ${Math.abs(mod)}`}`,
    statKey,
    statLabel,
    statModifier: mod,
    rawRolls,
    keptRoll,
    total,
    difficulty: dc,
    advantage,
    outcome,
  };
}
