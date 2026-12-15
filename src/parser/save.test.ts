import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHARACTERS, MARKS, markCounterIndex } from '../data/characters.ts';
import {
  buildSnapshot,
  countHardMarks,
  countTaintedUnlocked,
  normalizeMark,
  parseStoredSnapshot,
  snapshotFromFile,
} from './progress.ts';
import { bestiaryKey, parseSave, SaveParseError } from './save.ts';
import { buildFakeSave } from './testing.ts';

describe('parseSave', () => {
  it('reads a synthetic Repentance+ save', () => {
    const raw = parseSave(buildFakeSave({ bytes: { 1: { 5: 1 }, 7: { 3: 1 } } }));
    expect(raw.gameVersion).toBe('repentance+');
    expect(raw.achievements.length).toBe(642);
    expect(raw.counters.length).toBe(523);
    expect(raw.achievements[5]).toBe(1);
    expect(raw.challenges[3]).toBe(1);
  });

  it('recognises Repentance (09R header)', () => {
    const raw = parseSave(buildFakeSave({ header: 'ISAACNGSAVE09R', counts: { 1: 638, 2: 496, 10: 80 } }));
    expect(raw.gameVersion).toBe('repentance');
    expect(raw.achievements.length).toBe(638);
  });

  it('rejects files that are not Isaac saves', () => {
    expect(() => parseSave(new TextEncoder().encode('hello, this is not an Isaac save'))).toThrow(SaveParseError);
  });

  it('rejects older versions (Afterbirth+)', () => {
    try {
      parseSave(buildFakeSave({ header: 'ISAACNGSAVE08R' }));
      expect.unreachable();
    } catch (e) {
      expect((e as SaveParseError).code).toBe('unsupported-version');
    }
  });

  it('detects truncated files', () => {
    const full = buildFakeSave();
    expect(() => parseSave(full.slice(0, 1000))).toThrow(/past the end|before chunk/);
  });

  it('reports a valid header followed by almost nothing as truncated', () => {
    try {
      parseSave(buildFakeSave().slice(0, 20));
      expect.unreachable();
    } catch (e) {
      expect((e as SaveParseError).code).toBe('truncated');
    }
  });

  it('reads a Uint8Array view that does not start at offset 0 of its buffer', () => {
    const full = buildFakeSave({ bytes: { 1: { 5: 1 } }, counters: { 30: 7 } });
    const padded = new Uint8Array(full.length + 3);
    padded.set(full, 3);
    const raw = parseSave(padded.subarray(3));
    expect(raw.achievements[5]).toBe(1);
    expect(raw.counters[30]).toBe(7);
  });

  it('never produces negative totals for empty chunks', () => {
    const snap = buildSnapshot(parseSave(buildFakeSave({ counts: { 1: 0, 4: 0, 7: 0 } })));
    expect(snap.achievements.total).toBe(0);
    expect(snap.collectibles.total).toBe(0);
    expect(snap.challenges.total).toBe(0);
  });
});

describe('bestiary (chunk 11)', () => {
  it('reads encountered / kills / hit by / killed by per enemy', () => {
    const gaper = (10 << 20) | (0 << 8);
    const rottenGaper = (10 << 20) | (2 << 8);
    const raw = parseSave(
      buildFakeSave({
        bestiary: {
          4: [[gaper, 1]],
          2: [[gaper, 30], [rottenGaper, 2]],
          3: [[gaper, 4]],
          1: [[gaper, 25], [rottenGaper, 3]],
        },
      }),
    );
    expect(bestiaryKey(rottenGaper)).toBe('10.2');
    expect(raw.bestiary!.encountered.get('10.0')).toBe(25);
    expect(raw.bestiary!.kills.get('10.2')).toBe(2);
    expect(raw.bestiary!.hitBy.get('10.0')).toBe(4);
    expect(raw.bestiary!.killedBy.get('10.0')).toBe(1);
    const snap = buildSnapshot(raw);
    expect(snap.bestiary).toEqual({
      encountered: { '10.0': 25, '10.2': 3 },
      kills: { '10.0': 30, '10.2': 2 },
      hitBy: { '10.0': 4 },
      killedBy: { '10.0': 1 },
    });
  });

  it('an empty bestiary chunk gives empty counters', () => {
    const raw = parseSave(buildFakeSave());
    expect(raw.bestiary!.encountered.size).toBe(0);
  });
});

describe('parseStoredSnapshot', () => {
  const valid = JSON.stringify(buildSnapshot(parseSave(buildFakeSave())));

  it('accepts a snapshot built by the app', () => {
    expect(parseStoredSnapshot(valid)).not.toBeNull();
  });

  it('rejects broken or incomplete data instead of crashing the app later', () => {
    expect(parseStoredSnapshot('{not json')).toBeNull();
    expect(parseStoredSnapshot('null')).toBeNull();
    expect(parseStoredSnapshot(JSON.stringify({ schemaVersion: 2 }))).toBeNull();
    const wrongVersion = { ...JSON.parse(valid), schemaVersion: 1 };
    expect(parseStoredSnapshot(JSON.stringify(wrongVersion))).toBeNull();
    const missingCharacter = JSON.parse(valid);
    missingCharacter.characters.pop();
    expect(parseStoredSnapshot(JSON.stringify(missingCharacter))).toBeNull();
    const badMark = JSON.parse(valid);
    badMark.characters[0].marks.heart = 7;
    expect(parseStoredSnapshot(JSON.stringify(badMark))).toBeNull();
  });
});

describe('marks', () => {
  it('maps every character and mark to a different counter', () => {
    const seen = new Set<number>();
    CHARACTERS.forEach((_, ci) => MARKS.forEach((_, mi) => seen.add(markCounterIndex(ci, mi))));
    expect(seen.size).toBe(34 * 12);
    expect(Math.max(...seen)).toBeLessThan(496); // also fits in Repentance saves
  });

  it('counts only unlocked tainted characters (17 at most)', () => {
    const all: Record<number, number> = {};
    for (let i = 1; i <= 641; i++) all[i] = 1;
    expect(countTaintedUnlocked(buildSnapshot(parseSave(buildFakeSave({ bytes: { 1: all } }))))).toBe(17);
    expect(countTaintedUnlocked(buildSnapshot(parseSave(buildFakeSave({ bytes: { 1: { 474: 1, 1: 1 } } }))))).toBe(1);
  });

  it('normalises the stored values', () => {
    expect([0, 1, 2, 3].map(normalizeMark)).toEqual([0, 1, 2, 2]);
  });

  it('reads The Beast mark for The Lost and Tainted Jacob', () => {
    const lost = CHARACTERS.findIndex((c) => c.id === 'lost');
    const tJacob = CHARACTERS.findIndex((c) => c.id === 't_jacobEsau');
    const beast = MARKS.findIndex((m) => m.id === 'beast');
    const snap = buildSnapshot(
      parseSave(
        buildFakeSave({
          counters: { [markCounterIndex(lost, beast)]: 3, [markCounterIndex(tJacob, beast)]: 1 },
        }),
      ),
    );
    expect(snap.characters[lost]!.marks.beast).toBe(2);
    expect(snap.characters[tJacob]!.marks.beast).toBe(1);
    expect(countHardMarks(snap.characters[lost]!)).toBe(1);
  });
});

/**
 * Real saves: drop .dat files into tests/fixtures/private/ (git-ignored).
 * If there are none, these tests are skipped.
 */
const PRIVATE_DIR = join(import.meta.dirname, '../../tests/fixtures/private');
const privateSaves = existsSync(PRIVATE_DIR) ? readdirSync(PRIVATE_DIR).filter((f) => f.endsWith('.dat')) : [];

describe.skipIf(privateSaves.length === 0)('real saves (tests/fixtures/private)', () => {
  it.each(privateSaves)('%s parses with consistent values', (file) => {
    const snap = snapshotFromFile(readFileSync(join(PRIVATE_DIR, file)));
    expect(snap.characters).toHaveLength(34);
    expect(snap.achievements.total).toBeGreaterThanOrEqual(637);
    expect(snap.challenges.total).toBe(45);
    for (const c of snap.characters) {
      for (const level of Object.values(c.marks)) expect([0, 1, 2]).toContain(level);
    }
    // Bestiary: whatever hit you or was killed must also have been encountered.
    const raw = parseSave(readFileSync(join(PRIVATE_DIR, file)));
    expect(raw.bestiary).not.toBeNull();
    for (const key of [...raw.bestiary!.hitBy.keys(), ...raw.bestiary!.killedBy.keys()]) {
      expect(raw.bestiary!.encountered.has(key), key).toBe(true);
    }
  });
});
