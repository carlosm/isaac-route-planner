import { describe, expect, it } from 'vitest';
import { MISSING_COLLECTIBLE_IDS } from '../parser/progress.ts';
import { CHARACTERS, taintedUnlockAchievement } from './characters.ts';
import { ACHIEVEMENTS, COLLECTIBLES, achievementName } from './game.ts';

describe('game data', () => {
  it('has 641 achievements with consecutive ids', () => {
    expect(ACHIEVEMENTS).toHaveLength(641);
    ACHIEVEMENTS.forEach((a, i) => expect(a.id).toBe(i + 1));
    expect(achievementName(637)).toBe('Dead God');
    expect(achievementName(641)).toBe('Item Descriptions');
  });

  it('item gaps match the ids that do not exist', () => {
    const missing = COLLECTIBLES.filter((c) => c.missing).map((c) => c.id);
    expect(new Set(missing)).toEqual(MISSING_COLLECTIBLE_IDS);
    expect(COLLECTIBLES).toHaveLength(732);
  });

  it('every tainted character has its unlock achievement', () => {
    const names = CHARACTERS.map((_, i) => taintedUnlockAchievement(i))
      .filter((id): id is number => id !== null)
      .map(achievementName);
    expect(names[0]).toBe('The Broken');
    expect(names.at(-1)).toBe('The Deserter');
    expect(names).toHaveLength(17);
  });

  it('every regular character unlock achievement has the character name', () => {
    for (const c of CHARACTERS.filter((x) => !x.tainted && x.unlockAchievement !== null)) {
      expect(achievementName(c.unlockAchievement!).replace(' and ', ' & ')).toBe(c.name);
    }
  });
});
