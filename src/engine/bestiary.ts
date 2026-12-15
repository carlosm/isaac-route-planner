/**
 * Bestiary statistics from the save's counters (chunk 11) and the wiki's enemy list.
 * Keys are "type.variant", as stored in the save.
 */
import type { WikiData, WikiEnemy } from '../data/wiki.ts';
import type { ProgressSnapshot } from '../parser/progress.ts';

export interface EnemyStats {
  key: string;
  /** Wiki name, or the raw key when the wiki does not list that variant. */
  name: string;
  enemy: WikiEnemy | null;
  encountered: number;
  kills: number;
  hitBy: number;
  killedBy: number;
}

export interface BestiaryStats {
  rows: EnemyStats[];
  totals: { encountered: number; kills: number; hits: number; deaths: number };
  /** Wiki enemies (monsters, mini-bosses, bosses) the save has never encountered. */
  neverEncountered: WikiEnemy[];
  /** Encountered at least once but never killed. */
  neverKilled: EnemyStats[];
  /** How many wiki enemies exist, to show "encountered X of Y". */
  wikiTotal: number;
}

export function bestiaryStats(snapshot: ProgressSnapshot, wiki: WikiData | null): BestiaryStats | null {
  const b = snapshot.bestiary;
  if (!b) return null;
  const byKey = new Map((wiki?.enemies ?? []).map((e) => [e.key, e]));
  const keys = new Set([...Object.keys(b.encountered), ...Object.keys(b.kills), ...Object.keys(b.hitBy), ...Object.keys(b.killedBy)]);
  const rows = [...keys].map((key): EnemyStats => {
    const enemy = byKey.get(key) ?? null;
    return {
      key,
      name: enemy?.name ?? `#${key}`,
      enemy,
      encountered: b.encountered[key] ?? 0,
      kills: b.kills[key] ?? 0,
      hitBy: b.hitBy[key] ?? 0,
      killedBy: b.killedBy[key] ?? 0,
    };
  });
  const sum = (f: (r: EnemyStats) => number) => rows.reduce((n, r) => n + f(r), 0);
  return {
    rows,
    totals: {
      encountered: rows.filter((r) => r.encountered > 0).length,
      kills: sum((r) => r.kills),
      hits: sum((r) => r.hitBy),
      deaths: sum((r) => r.killedBy),
    },
    neverEncountered: (wiki?.enemies ?? []).filter((e) => (b.encountered[e.key] ?? 0) === 0),
    neverKilled: rows.filter((r) => r.encountered > 0 && r.kills === 0).sort((a, b2) => a.name.localeCompare(b2.name)),
    wikiTotal: wiki?.enemies.length ?? 0,
  };
}

/** The n rows with the highest value of a counter (ties broken by name), skipping zeros. */
export function topBy(rows: EnemyStats[], field: 'kills' | 'killedBy' | 'hitBy' | 'encountered', n = 10): EnemyStats[] {
  return rows
    .filter((r) => r[field] > 0)
    .sort((a, b) => b[field] - a[field] || a.name.localeCompare(b.name))
    .slice(0, n);
}

/**
 * Deadliest enemies: share of encounters that ended with the enemy killing you.
 * Only enemies met at least `minEncounters` times count, so one unlucky death does not dominate.
 */
export function deadliest(rows: EnemyStats[], minEncounters = 20, n = 10): (EnemyStats & { rate: number })[] {
  return rows
    .filter((r) => r.encountered >= minEncounters && r.killedBy > 0)
    .map((r) => ({ ...r, rate: r.killedBy / r.encountered }))
    .sort((a, b) => b.rate - a.rate || b.killedBy - a.killedBy)
    .slice(0, n);
}
