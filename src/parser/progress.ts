/**
 * Turns the raw save into a progress summary (ProgressSnapshot).
 * This JSON is the core of the app: it is stored in the browser, can be exported, and is what
 * would be sent (opt-in) for anonymous statistics or sync in the future.
 * It contains neither the original file nor personal data.
 */

import { CHARACTERS, MARKS, markCounterIndex } from '../data/characters.ts';
import { parseSave, type GameVersion, type RawSave } from './save.ts';

// v2: `unlocked` is always a boolean (regular characters included).
export const SNAPSHOT_SCHEMA_VERSION = 2;

/** 0 = not done, 1 = Normal, 2 = Hard. */
export type MarkLevel = 0 | 1 | 2;

export interface CharacterProgress {
  id: string;
  unlocked: boolean;
  marks: Record<string, MarkLevel>;
}

export interface ProgressSnapshot {
  schemaVersion: typeof SNAPSHOT_SCHEMA_VERSION;
  gameVersion: GameVersion;
  /** True for a simulated fresh game (no save uploaded). */
  simulated?: boolean;
  createdAt: string;
  achievements: { unlocked: number[]; total: number };
  challenges: { completed: number[]; total: number };
  collectibles: { touched: number[]; total: number };
  characters: CharacterProgress[];
  /** Bestiary entries ("type.variant") with their counters; absent in snapshots stored before it existed. */
  bestiary?: {
    encountered: Record<string, number>;
    kills: Record<string, number>;
    hitBy: Record<string, number>;
    killedBy: Record<string, number>;
  };
}

/**
 * Item ids that do not exist in the game (gaps in the numbering).
 * Source: isaac-save-edit-script.
 */
export const MISSING_COLLECTIBLE_IDS = new Set([43, 59, 61, 235, 587, 613, 620, 630, 648, 656, 662, 666, 718]);

/**
 * Each mark is stored as 0, 1, 2 or 3. Observed:
 *   - Repentance stores Hard as 2.
 *   - Repentance+ stores new Hard marks as 3 (probably Normal|Hard bits).
 * We treat >= 2 as Hard and 1 as Normal.
 */
export function normalizeMark(raw: number): MarkLevel {
  if (raw >= 2) return 2;
  if (raw === 1) return 1;
  return 0;
}

function indicesSet(values: Uint8Array, skip?: Set<number>): number[] {
  const out: number[] = [];
  for (let i = 1; i < values.length; i++) {
    if (values[i] && !skip?.has(i)) out.push(i);
  }
  return out;
}

export function buildSnapshot(raw: RawSave, now: Date = new Date()): ProgressSnapshot {
  const characters = CHARACTERS.map((character, ci): CharacterProgress => {
    const marks: Record<string, MarkLevel> = {};
    MARKS.forEach((mark, mi) => {
      marks[mark.id] = normalizeMark(raw.counters[markCounterIndex(ci, mi)] ?? 0);
    });
    const unlockAch = character.unlockAchievement;
    return {
      id: character.id,
      unlocked: unlockAch === null ? true : Boolean(raw.achievements[unlockAch]),
      marks,
    };
  });

  return {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    gameVersion: raw.gameVersion,
    createdAt: now.toISOString(),
    achievements: { unlocked: indicesSet(raw.achievements), total: Math.max(0, raw.achievements.length - 1) },
    challenges: { completed: indicesSet(raw.challenges), total: Math.max(0, raw.challenges.length - 1) },
    collectibles: {
      touched: indicesSet(raw.collectibles, MISSING_COLLECTIBLE_IDS),
      total: Math.max(
        0,
        raw.collectibles.length - 1 - [...MISSING_COLLECTIBLE_IDS].filter((id) => id < raw.collectibles.length).length,
      ),
    },
    characters,
    ...(raw.bestiary
      ? {
          bestiary: {
            encountered: Object.fromEntries(raw.bestiary.encountered),
            kills: Object.fromEntries(raw.bestiary.kills),
            hitBy: Object.fromEntries(raw.bestiary.hitBy),
            killedBy: Object.fromEntries(raw.bestiary.killedBy),
          },
        }
      : {}),
  };
}

export function snapshotFromFile(bytes: ArrayBuffer | Uint8Array, now?: Date): ProgressSnapshot {
  return buildSnapshot(parseSave(bytes), now);
}

/** A fresh game with nothing unlocked, for planning without a save file. */
export function emptySnapshot(gameVersion: GameVersion, now: Date = new Date()): ProgressSnapshot {
  const plus = gameVersion === 'repentance+';
  const raw: RawSave = {
    header: plus ? 'ISAACNGSAVE10R' : 'ISAACNGSAVE09R',
    gameVersion,
    achievements: new Uint8Array(plus ? 642 : 638),
    counters: new Uint32Array(plus ? 523 : 496),
    levelCounters: new Uint32Array(14),
    collectibles: new Uint8Array(733),
    minibosses: new Uint8Array(7),
    bosses: new Uint8Array(104),
    challenges: new Uint8Array(46),
    cutsceneCounters: new Uint32Array(27),
    gameSettings: new Uint32Array(2),
    specialSeeds: new Uint8Array(plus ? 81 : 80),
    bestiary: { encountered: new Map(), kills: new Map(), hitBy: new Map(), killedBy: new Map() },
  };
  return { ...buildSnapshot(raw, now), simulated: true };
}

/** The same snapshot with extra achievements unlocked (e.g. from steps ticked by hand); characters follow. */
export function withUnlocked(snapshot: ProgressSnapshot, extra: Iterable<number>): ProgressSnapshot {
  const unlocked = new Set(snapshot.achievements.unlocked);
  const before = unlocked.size;
  for (const id of extra) unlocked.add(id);
  if (unlocked.size === before) return snapshot;
  return {
    ...snapshot,
    achievements: { ...snapshot.achievements, unlocked: [...unlocked].sort((a, b) => a - b) },
    characters: snapshot.characters.map((c, i) => {
      const id = CHARACTERS[i]?.unlockAchievement;
      return c.unlocked || id === null || id === undefined || !unlocked.has(id) ? c : { ...c, unlocked: true };
    }),
  };
}

/**
 * Validates a snapshot read back from storage (it may be truncated, edited or from an older version).
 * Returns null when it cannot be used safely.
 */
export function parseStoredSnapshot(json: string): ProgressSnapshot | null {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return null;
  }
  const s = value as Partial<ProgressSnapshot> | null;
  const isNumberList = (x: unknown): x is number[] => Array.isArray(x) && x.every((n) => typeof n === 'number');
  const ok =
    typeof s === 'object' &&
    s !== null &&
    s.schemaVersion === SNAPSHOT_SCHEMA_VERSION &&
    (s.gameVersion === 'repentance' || s.gameVersion === 'repentance+') &&
    isNumberList(s.achievements?.unlocked) &&
    typeof s.achievements?.total === 'number' &&
    isNumberList(s.challenges?.completed) &&
    typeof s.challenges?.total === 'number' &&
    isNumberList(s.collectibles?.touched) &&
    typeof s.collectibles?.total === 'number' &&
    Array.isArray(s.characters) &&
    s.characters.length === CHARACTERS.length &&
    s.characters.every(
      (c) =>
        typeof c === 'object' &&
        c !== null &&
        typeof c.unlocked === 'boolean' &&
        typeof c.marks === 'object' &&
        c.marks !== null &&
        MARKS.every((m) => [0, 1, 2].includes(c.marks[m.id] as number)),
    );
  return ok ? (s as ProgressSnapshot) : null;
}

/** Unlocked tainted characters (17 at most). */
export function countTaintedUnlocked(snapshot: ProgressSnapshot): number {
  return snapshot.characters.filter((c, i) => CHARACTERS[i]?.tainted && c.unlocked).length;
}

export function countHardMarks(character: CharacterProgress): number {
  return Object.values(character.marks).filter((m) => m === 2).length;
}
