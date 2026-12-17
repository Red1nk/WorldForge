import { ClassTemplate, GenreId, RaceTemplate, SubclassTemplate, SubraceTemplate } from '../types/game';
import { RACES_BY_GENRE } from './racesData';
import { CLASSES_PART_1 } from './classesDataPart1';
import { CLASSES_PART_2 } from './classesDataPart2';
import { randInt } from '../utils/id';

export const ALIGNMENTS = [
  'Lawful Good',
  'Neutral Good',
  'Chaotic Good',
  'Lawful Neutral',
  'True Neutral',
  'Chaotic Neutral',
  'Lawful Evil',
  'Neutral Evil',
  'Chaotic Evil',
];

export function getRacesForGenre(genreId: GenreId): RaceTemplate[] {
  return RACES_BY_GENRE[genreId] ?? RACES_BY_GENRE.dark_fantasy;
}

export function getClassesForGenre(genreId: GenreId): ClassTemplate[] {
  return CLASSES_PART_1[genreId] ?? CLASSES_PART_2[genreId] ?? CLASSES_PART_1.dark_fantasy!;
}

export function getClassById(genreId: GenreId, classId: string): ClassTemplate {
  const list = getClassesForGenre(genreId);
  return list.find((c) => c.id === classId) ?? list[0];
}

export function getRaceById(genreId: GenreId, raceId: string): RaceTemplate {
  const list = getRacesForGenre(genreId);
  return list.find((r) => r.id === raceId) ?? list[0];
}

export function getSubraceById(
  genreId: GenreId,
  raceId: string,
  subraceId?: string
): SubraceTemplate | undefined {
  const race = getRaceById(genreId, raceId);
  if (!race.subraces || race.subraces.length === 0) return undefined;
  return race.subraces.find((sr) => sr.id === subraceId) ?? race.subraces[0];
}

export function getSubclassById(
  genreId: GenreId,
  classId: string,
  subclassId?: string
): SubclassTemplate | undefined {
  if (!subclassId) return undefined;
  const cls = getClassById(genreId, classId);
  return cls.subclasses.find((s) => s.id === subclassId);
}

/**
 * Classic D&D 4d6 drop lowest stat roller for 6 stats.
 */
export function roll4d6DropLowest(statKeys: string[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const key of statKeys) {
    const dice = [randInt(1, 6), randInt(1, 6), randInt(1, 6), randInt(1, 6)].sort((a, b) => a - b);
    result[key] = dice[1] + dice[2] + dice[3];
  }
  return result;
}
