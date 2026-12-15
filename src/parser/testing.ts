/**
 * Builds synthetic saves for tests (not used by the app).
 */

const ELEMENT_SIZE = [0, 1, 4, 4, 1, 1, 1, 1, 4, 4, 1] as const;

export interface FakeSaveOptions {
  header?: string;
  counts?: Partial<Record<number, number>>;
  bytes?: Partial<Record<number, Record<number, number>>>;
  counters?: Record<number, number>;
  /** Bestiary sub-blocks: id (1 encountered, 2 kills, 3 hit by, 4 killed by) → [raw key, counter][]. */
  bestiary?: Record<number, [number, number][]>;
}

// Repentance+ sizes.
const DEFAULT_COUNTS: Record<number, number> = { 1: 642, 2: 523, 3: 14, 4: 733, 5: 7, 6: 104, 7: 46, 8: 27, 9: 2, 10: 81 };

export function buildFakeSave(options: FakeSaveOptions = {}): Uint8Array {
  const header = (options.header ?? 'ISAACNGSAVE10R').padEnd(16, ' ');
  const parts: number[] = [];
  for (const ch of header) parts.push(ch.charCodeAt(0));
  parts.push(0, 0, 0, 0);

  const pushU32 = (v: number) => parts.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff);

  for (let type = 1; type <= 10; type++) {
    const count = options.counts?.[type] ?? DEFAULT_COUNTS[type]!;
    const size = ELEMENT_SIZE[type]!;
    pushU32(type);
    pushU32(count * 4); // the game stores an unreliable size here; the parser ignores it
    pushU32(count);
    for (let i = 0; i < count; i++) {
      if (size === 1) {
        parts.push(options.bytes?.[type]?.[i] ?? 0);
      } else {
        pushU32(type === 2 ? (options.counters?.[i] ?? 0) : 0);
      }
    }
  }
  // Chunk 11 (bestiary), then a fake checksum like a real save.
  const subs = Object.entries(options.bestiary ?? {});
  pushU32(11);
  pushU32(subs.reduce((n, [, pairs]) => n + pairs.length * 4, 0));
  pushU32(subs.length);
  for (const [id, pairs] of subs) {
    pushU32(Number(id));
    pushU32(pairs.length * 4);
    for (const [key, value] of pairs) {
      pushU32(key);
      pushU32(value);
    }
  }
  pushU32(0xdeadbeef);
  return Uint8Array.from(parts);
}
