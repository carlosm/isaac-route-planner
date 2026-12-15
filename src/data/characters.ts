/**
 * Characters and completion marks, in the game's internal order.
 * Order matters: the array index is the character's index in the save.
 */

export const MARKS = [
  { id: 'heart', name: "Mom's Heart / It Lives" },
  { id: 'isaac', name: 'Isaac' },
  { id: 'satan', name: 'Satan' },
  { id: 'bossRush', name: 'Boss Rush' },
  { id: 'blueBaby', name: '??? (Blue Baby)' },
  { id: 'lamb', name: 'The Lamb' },
  { id: 'megaSatan', name: 'Mega Satan' },
  // For Greed, "Normal" = Greed and "Hard" = Greedier.
  { id: 'greed', name: 'Greed / Greedier' },
  { id: 'hush', name: 'Hush' },
  { id: 'delirium', name: 'Delirium' },
  { id: 'mother', name: 'Mother' },
  { id: 'beast', name: 'The Beast' },
] as const;

export type MarkId = (typeof MARKS)[number]['id'];

export interface Character {
  id: string;
  name: string;
  tainted: boolean;
  /** Achievement that unlocks the character; null = available from the start (Isaac). */
  unlockAchievement: number | null;
}

/** [id, name, unlocking achievement] — achievement ids checked against src/data/game/achievements.json. */
const REGULAR: readonly (readonly [string, string, number | null])[] = [
  ['isaac', 'Isaac', null],
  ['magdalene', 'Magdalene', 1],
  ['cain', 'Cain', 2],
  ['judas', 'Judas', 3],
  ['blueBaby', '???', 32],
  ['eve', 'Eve', 42],
  ['samson', 'Samson', 67],
  ['azazel', 'Azazel', 79],
  ['lazarus', 'Lazarus', 80],
  ['eden', 'Eden', 81],
  ['lost', 'The Lost', 82],
  ['lilith', 'Lilith', 199],
  ['keeper', 'Keeper', 251],
  ['apollyon', 'Apollyon', 340],
  ['forgotten', 'The Forgotten', 390],
  ['bethany', 'Bethany', 404],
  ['jacobEsau', 'Jacob & Esau', 405],
];

/** Tainted characters are unlocked by achievements 474 ("The Broken", T. Isaac) … 490 ("The Deserter", T. Jacob). */
const FIRST_TAINTED_ACHIEVEMENT = 474;

export const CHARACTERS: readonly Character[] = [
  ...REGULAR.map(([id, name, unlockAchievement]) => ({ id, name, tainted: false, unlockAchievement })),
  ...REGULAR.map(([id, name], i) => ({
    id: `t_${id}`,
    name: `Tainted ${id === 'jacobEsau' ? 'Jacob' : name.replace(/^The /, '')}`,
    tainted: true,
    unlockAchievement: FIRST_TAINTED_ACHIEVEMENT + i,
  })),
];

/**
 * Position of a mark inside the counters chunk (u32).
 * Characters 0–13, The Forgotten (14) and 15–33 use different tables because the game
 * extended them with each expansion. The mark order (Greed before Hush) is the one used by
 * the editor's UI.
 * Source: isaac-save-edit-script (MIT, jamesthejellyfish), verified against real saves.
 */
export function markCounterIndex(characterIndex: number, markIndex: number): number {
  if (characterIndex < 14) {
    const extra = [0, 0, 0, 0, 0, 0, 5, 5, 5, 20, 256, 276][markIndex]!;
    return 27 + characterIndex + 14 * markIndex + extra;
  }
  if (characterIndex === 14) {
    const extra = [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 224, 257][markIndex]!;
    return 203 + markIndex + extra;
  }
  const extra = [0, 0, 0, 0, 0, 0, 0, 0, 0, 19, 34, 49][markIndex]!;
  return 199 + characterIndex + 19 * markIndex + extra;
}

export function taintedUnlockAchievement(characterIndex: number): number | null {
  return characterIndex >= 17 ? FIRST_TAINTED_ACHIEVEMENT + (characterIndex - 17) : null;
}
