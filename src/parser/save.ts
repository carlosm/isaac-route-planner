/**
 * Low-level reader for `persistentgamedata*.dat` (Repentance / Repentance+).
 *
 * Format (see docs/save-format.md):
 *   - 16-byte ASCII header: "ISAACNGSAVE09R  " (Repentance) or "ISAACNGSAVE10R  " (Repentance+)
 *   - 4 unknown bytes
 *   - chunks: type (u32) + size (u32, unreliable) + entry count (u32) + data
 *     The entry size depends on the chunk type, so we advance by count * elementSize.
 *   - chunk 11 is the bestiary: 4 sub-blocks (id + pair count × 4 + (enemy key, counter) pairs).
 *     Anything after it is not read.
 *
 * Read-only: this module never modifies the file.
 */

export const ChunkType = {
  Achievements: 1,
  Counters: 2,
  LevelCounters: 3,
  Collectibles: 4,
  Minibosses: 5,
  Bosses: 6,
  Challenges: 7,
  CutsceneCounters: 8,
  GameSettings: 9,
  SpecialSeeds: 10,
} as const;
export type ChunkType = (typeof ChunkType)[keyof typeof ChunkType];

const ELEMENT_SIZE: Record<ChunkType, 1 | 4> = {
  1: 1,
  2: 4,
  3: 4,
  4: 1,
  5: 1,
  6: 1,
  7: 1,
  8: 4,
  9: 4,
  10: 1,
};

const HEADER_LENGTH = 16;
const FIRST_CHUNK_OFFSET = 0x14;
const CHUNK_HEADER_LENGTH = 12;

export type GameVersion = 'repentance' | 'repentance+';

const SUPPORTED_HEADERS: Record<string, GameVersion> = {
  ISAACNGSAVE09R: 'repentance',
  ISAACNGSAVE10R: 'repentance+',
};

export type SaveParseErrorCode = 'not-isaac-save' | 'unsupported-version' | 'truncated';

export class SaveParseError extends Error {
  readonly code: SaveParseErrorCode;
  constructor(code: SaveParseErrorCode, message: string) {
    super(message);
    this.name = 'SaveParseError';
    this.code = code;
  }
}

export interface RawSave {
  header: string;
  gameVersion: GameVersion;
  /** Index = achievement id. Position 0 is unused. */
  achievements: Uint8Array;
  counters: Uint32Array;
  levelCounters: Uint32Array;
  /** Index = item id. 1 = picked up at least once. */
  collectibles: Uint8Array;
  minibosses: Uint8Array;
  bosses: Uint8Array;
  /** Index = challenge number. */
  challenges: Uint8Array;
  cutsceneCounters: Uint32Array;
  gameSettings: Uint32Array;
  specialSeeds: Uint8Array;
  /** Bestiary counters, or null when the save has no bestiary chunk. */
  bestiary: Bestiary | null;
}

/** Bestiary counters per enemy. Keys are "type.variant" (e.g. "10.0" = Gaper). */
export interface Bestiary {
  encountered: Map<string, number>;
  kills: Map<string, number>;
  hitBy: Map<string, number>;
  killedBy: Map<string, number>;
}

/** Sub-block ids inside the bestiary chunk, checked against real saves. */
const BESTIARY_SUBS: Record<number, keyof Bestiary> = { 1: 'encountered', 2: 'kills', 3: 'hitBy', 4: 'killedBy' };

/** Enemy key in the bestiary: type << 20 | variant << 8 (the low byte has always been 0). */
export function bestiaryKey(raw: number): string {
  return `${raw >>> 20}.${(raw >>> 8) & 0xfff}`;
}

type ChunkData = Uint8Array | Uint32Array;

export function parseSave(input: ArrayBuffer | Uint8Array): RawSave {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length < HEADER_LENGTH) {
    throw new SaveParseError('not-isaac-save', 'File is too small to be an Isaac save.');
  }

  const header = String.fromCharCode(...bytes.subarray(0, HEADER_LENGTH)).trim();
  if (!header.startsWith('ISAACNGSAVE')) {
    throw new SaveParseError('not-isaac-save', 'This file is not a Binding of Isaac save.');
  }
  const gameVersion = SUPPORTED_HEADERS[header];
  if (!gameVersion) {
    throw new SaveParseError(
      'unsupported-version',
      `Unsupported save version "${header}". Only Repentance and Repentance+ saves are supported.`,
    );
  }
  if (bytes.length < FIRST_CHUNK_OFFSET + CHUNK_HEADER_LENGTH) {
    throw new SaveParseError('truncated', 'The save ends right after its header.');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks = new Map<ChunkType, ChunkData>();
  let offset = FIRST_CHUNK_OFFSET;

  for (let expected = 1; expected <= 10; expected++) {
    if (offset + CHUNK_HEADER_LENGTH > bytes.length) {
      throw new SaveParseError('truncated', `Save ends before chunk ${expected}.`);
    }
    const type = view.getUint32(offset, true);
    const count = view.getUint32(offset + 8, true);
    if (type !== expected) {
      throw new SaveParseError('truncated', `Expected chunk ${expected} at byte ${offset}, found ${type}.`);
    }
    const chunkType = type as ChunkType;
    const elementSize = ELEMENT_SIZE[chunkType];
    const dataStart = offset + CHUNK_HEADER_LENGTH;
    const dataEnd = dataStart + count * elementSize;
    if (dataEnd > bytes.length) {
      throw new SaveParseError('truncated', `Chunk ${expected} goes past the end of the file.`);
    }

    if (elementSize === 1) {
      chunks.set(chunkType, bytes.slice(dataStart, dataEnd));
    } else {
      // The data is not 4-byte aligned: copy it with a DataView.
      const values = new Uint32Array(count);
      for (let i = 0; i < count; i++) values[i] = view.getUint32(dataStart + i * 4, true);
      chunks.set(chunkType, values);
    }
    offset = dataEnd;
  }

  const bestiary = readBestiary(view, bytes.length, offset);

  const u8 = (t: ChunkType) => chunks.get(t) as Uint8Array;
  const u32 = (t: ChunkType) => chunks.get(t) as Uint32Array;

  return {
    header,
    gameVersion,
    achievements: u8(ChunkType.Achievements),
    counters: u32(ChunkType.Counters),
    levelCounters: u32(ChunkType.LevelCounters),
    collectibles: u8(ChunkType.Collectibles),
    minibosses: u8(ChunkType.Minibosses),
    bosses: u8(ChunkType.Bosses),
    challenges: u8(ChunkType.Challenges),
    cutsceneCounters: u32(ChunkType.CutsceneCounters),
    gameSettings: u32(ChunkType.GameSettings),
    specialSeeds: u8(ChunkType.SpecialSeeds),
    bestiary,
  };
}

/**
 * Chunk 11 (bestiary): type 11, size, sub-block count, then per sub-block: id (u32), pair count × 4 (u32)
 * and that many (enemy key u32, counter u32) pairs. Returns null if the chunk is missing or malformed,
 * so a bestiary problem never prevents reading the rest of the save.
 */
function readBestiary(view: DataView, length: number, offset: number): Bestiary | null {
  if (offset + CHUNK_HEADER_LENGTH > length || view.getUint32(offset, true) !== 11) return null;
  const subCount = view.getUint32(offset + 8, true);
  const result: Bestiary = { encountered: new Map(), kills: new Map(), hitBy: new Map(), killedBy: new Map() };
  let pos = offset + CHUNK_HEADER_LENGTH;
  for (let s = 0; s < subCount; s++) {
    if (pos + 8 > length) return null;
    const id = view.getUint32(pos, true);
    const pairs = view.getUint32(pos + 4, true) / 4;
    pos += 8;
    if (!Number.isInteger(pairs) || pos + pairs * 8 > length) return null;
    const target = BESTIARY_SUBS[id];
    for (let i = 0; i < pairs; i++, pos += 8) {
      if (target) result[target].set(bestiaryKey(view.getUint32(pos, true)), view.getUint32(pos + 4, true));
    }
  }
  return result;
}
