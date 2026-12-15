import { describe, expect, it } from 'vitest';
import type { WikiData } from '../data/wiki.ts';
import wikiJson from '../data/wiki/wiki.json';
import { buildSnapshot } from '../parser/progress.ts';
import { parseSave } from '../parser/save.ts';
import { buildFakeSave } from '../parser/testing.ts';
import { bestiaryStats, deadliest, topBy } from './bestiary.ts';

const wiki = wikiJson as unknown as WikiData;
const key = (type: number, variant = 0) => (type << 20) | (variant << 8);

// Gaper (10.0): met 100, killed 120, hit you 10, killed you 1. Horf (12.0): met 40, killed 40, killed you 4.
// Clotty (15.0): met 5, never killed. Unknown variant 10.99.
const snap = buildSnapshot(
  parseSave(
    buildFakeSave({
      bestiary: {
        1: [[key(10), 100], [key(12), 40], [key(15), 5], [key(10, 99), 1]],
        2: [[key(10), 120], [key(12), 40], [key(10, 99), 1]],
        3: [[key(10), 10], [key(12), 6]],
        4: [[key(10), 1], [key(12), 4]],
      },
    }),
  ),
);

describe('bestiary stats', () => {
  const stats = bestiaryStats(snap, wiki)!;

  it('names enemies from the wiki and keeps unknown variants', () => {
    expect(stats.rows.find((r) => r.key === '10.0')!.enemy).not.toBeNull();
    expect(stats.rows.find((r) => r.key === '10.99')!.name).toBe('#10.99');
  });

  it('totals the counters', () => {
    expect(stats.totals).toEqual({ encountered: 4, kills: 161, hits: 16, deaths: 5 });
  });

  it('ranks by a counter, skipping zeros', () => {
    expect(topBy(stats.rows, 'kills').map((r) => r.key)).toEqual(['10.0', '12.0', '10.99']);
    expect(topBy(stats.rows, 'killedBy').map((r) => r.key)).toEqual(['12.0', '10.0']);
  });

  it('deadliest uses deaths per encounter with a minimum number of encounters', () => {
    const d = deadliest(stats.rows, 20);
    expect(d.map((r) => r.key)).toEqual(['12.0', '10.0']);
    expect(d[0]!.rate).toBeCloseTo(0.1);
  });

  it('lists enemies never killed and wiki enemies never met', () => {
    expect(stats.neverKilled.map((r) => r.key)).toEqual(['15.0']);
    expect(stats.neverEncountered.length).toBe(stats.wikiTotal - 3); // 10.0, 12.0, 15.0 are in the wiki
  });

  it('returns null without bestiary data', () => {
    expect(bestiaryStats({ ...snap, bestiary: undefined }, wiki)).toBeNull();
  });
});
