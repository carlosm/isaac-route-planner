import achievementsJson from './game/achievements.json';
import collectiblesJson from './game/collectibles.json';

export interface Achievement {
  id: number;
  name: string;
}

export interface Collectible {
  id: number;
  name: string;
  /** Reserved id with no real item behind it. */
  missing?: boolean;
}

export const ACHIEVEMENTS: readonly Achievement[] = achievementsJson;
export const COLLECTIBLES: readonly Collectible[] = collectiblesJson;

export function achievementName(id: number): string {
  return ACHIEVEMENTS[id - 1]?.name ?? `#${id}`;
}

export function collectibleName(id: number): string {
  return COLLECTIBLES[id - 1]?.name ?? `#${id}`;
}
