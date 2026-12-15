/**
 * Unlock chains: "what do I have to do, in order, to unlock X with this save?"
 *
 * For an achievement we work out its prerequisites from three sources:
 *   1. Wiki challenges: an achievement granted by challenge N needs challenge N to be available
 *      (its `unlockedBy` achievement).
 *   2. Wiki requirement text: bosses ("Defeat Hush 3 times", "Defeat Isaac, ???, Satan, and The Lamb")
 *      need their area open (AREA_ACCESS below) and "as <character>" needs that character unlocked.
 *      A few milestones are listed by hand in EXTRA_PREREQUISITES.
 *   3. Tainted characters: the regular character, Home (A Strange Door) and Red Key.
 * Prerequisites already unlocked in the save are skipped. The result is ordered so that every
 * step comes after the steps it depends on (1 → 2 → 3).
 */
import { CHARACTERS } from '../data/characters.ts';
import achievementsJson from '../data/game/achievements.json';
import type { RouteData, RouteStep } from '../data/route.ts';
import type { WikiData, WikiEntity } from '../data/wiki.ts';
import type { ProgressSnapshot } from '../parser/progress.ts';

const achievementId = (name: string): number => {
  const a = achievementsJson.find((x) => x.name === name);
  if (!a) throw new Error(`Unknown achievement "${name}"`);
  return a.id;
};

const IT_LIVES = achievementId('It Lives!');
const POLAROID = achievementId('The Polaroid');
const NEGATIVE = achievementId('The Negative');
const ANGELS = achievementId('Angels'); // angel statues drop the Mega Satan key pieces
const BLUE_WOMB = achievementId('Blue Womb');
const THE_VOID = achievementId('New Area');
const SECRET_EXIT = achievementId('A Secret Exit');
const STRANGE_DOOR = achievementId('A Strange Door');
const RED_KEY = achievementId('Red Key');
const GREEDIER = achievementId('Greedier!');

/** Achievements that open the area where each boss is fought. */
const AREA_ACCESS: Record<string, number[]> = {
  Isaac: [IT_LIVES],
  Satan: [IT_LIVES],
  '???': [IT_LIVES, POLAROID],
  'The Lamb': [IT_LIVES, NEGATIVE],
  'Mega Satan': [IT_LIVES, ANGELS],
  Hush: [BLUE_WOMB],
  Delirium: [BLUE_WOMB, THE_VOID],
  Mother: [SECRET_EXIT],
  'The Beast': [STRANGE_DOOR],
  'Ultra Greedier': [GREEDIER],
  Greedier: [GREEDIER],
};

/**
 * Prerequisites the requirement text does not express as "Defeat <boss>":
 * the boss-based ones (Polaroid → It Lives!, A Strange Door → A Secret Exit → Blue Womb…) come from AREA_ACCESS.
 */
const EXTRA_PREREQUISITES = new Map<number, number[]>([
  [ANGELS, [IT_LIVES]], // "Complete Chapter 6": The Chest or the Dark Room
  [RED_KEY, [STRANGE_DOOR]], // "Open Mom's Chest in Home"
  [achievementId('The Lost'), [achievementId('Missing Poster')]], // "Die in a Sacrifice Room while holding Missing Poster"
]);

/** Wiki character names that differ from ours. */
const CHARACTER_ALIASES: Record<string, string> = {
  'Jacob and Esau': 'Jacob & Esau',
  'Tainted Jacob and Esau': 'Tainted Jacob',
  'Tainted Jacob': 'Tainted Jacob',
  'Blue Baby': '???',
};

export interface ChainStep {
  achievement: number;
  name: string;
  /** How to get it: the wiki requirement text. */
  how: string;
  /** Route step that gives this achievement, if any. */
  routeStep: number | null;
  /** Challenge that gives this achievement, if any. */
  challenge: number | null;
  done: boolean;
}

export interface UnlockIndex {
  wiki: WikiData;
  routeStepByAchievement: Map<number, RouteStep>;
  challengeByReward: Map<number, WikiData['challenges'][number]>;
  entityByPage: Map<string, WikiEntity>;
}

export function buildUnlockIndex(wiki: WikiData, route: RouteData): UnlockIndex {
  const routeStepByAchievement = new Map<number, RouteStep>();
  for (const step of route.sections.flatMap((s) => s.steps)) {
    for (const id of step.rewards.flatMap((r) => r.achievements)) {
      if (!routeStepByAchievement.has(id)) routeStepByAchievement.set(id, step);
    }
  }
  const challengeByReward = new Map(wiki.challenges.filter((c) => c.unlocks).map((c) => [c.unlocks!, c]));
  const entityByPage = new Map(wiki.entities.map((e) => [e.page, e]));
  return { wiki, routeStepByAchievement, challengeByReward, entityByPage };
}

const characterByName = new Map(CHARACTERS.map((c) => [c.name, c]));

/** Direct prerequisites of an achievement (unlocked or not). */
export function prerequisites(achievement: number, index: UnlockIndex): number[] {
  const out = new Set<number>();

  const challenge = index.challengeByReward.get(achievement);
  if (challenge?.unlockedBy) out.add(challenge.unlockedBy);

  // Tainted characters: open the closet in Home with Red Key as the regular character.
  const tainted = CHARACTERS.find((c) => c.tainted && c.unlockAchievement === achievement);
  if (tainted) {
    const regular = CHARACTERS[CHARACTERS.indexOf(tainted) - 17];
    if (regular?.unlockAchievement) out.add(regular.unlockAchievement);
    out.add(STRANGE_DOOR);
    out.add(RED_KEY);
  }

  const requirement = (index.wiki.achievements[achievement]?.requirement ?? '').split('\n')[0]!;

  // Bosses: "Defeat Hush 3 times", "Defeat Isaac, ???, Satan, and The Lamb as …", "Complete the Boss Rush as …".
  for (const boss of bossesIn(requirement)) for (const id of AREA_ACCESS[boss] ?? []) out.add(id);

  // Character: "… as Lazarus, without dying at all", "… as Tainted Isaac", "Earn all … as The Lost".
  const character = characterIn(requirement);
  if (character?.unlockAchievement) out.add(character.unlockAchievement);

  for (const id of EXTRA_PREREQUISITES.get(achievement) ?? []) out.add(id);

  out.delete(achievement);
  return [...out];
}

/** Boss names in a requirement such as "Defeat Hush and Boss Rush as Tainted Isaac". */
export function bossesIn(requirement: string): string[] {
  const m = /^(?:Defeat|Complete|Beat)\s+(.+?)(?:\s+as\s.*)?$/.exec(requirement);
  if (!m) return [];
  const list = m[1]!
    .replace(/\s+(?:\d+ times|for the \S+ time|on hard mode|on Hard mode|in a single run|in one run|without .*)$/, '')
    .replace(/^the\s+/, '');
  return list
    .split(/,\s*(?:and\s+)?|\s+and\s+|\s+or\s+/)
    .map((b) => b.trim().replace(/^the\s+(?=Boss Rush)/, ''))
    .filter(Boolean);
}

/** Character in "… as <character>[, …| on …| without …]". Ignores "as every character", "as 3 different Characters". */
export function characterIn(requirement: string) {
  const m = /\bas\s+((?:Tainted\s+)?[^,.(]+?)(?:,|\s+on\s|\s+in\s|\s+without\s|\s*\(|\.|$)/.exec(requirement);
  if (!m) return undefined;
  const name = m[1]!.trim();
  return characterByName.get(CHARACTER_ALIASES[name] ?? name) ?? characterByName.get(name.replace(/^Tainted The /, 'Tainted '));
}

/**
 * Ordered list of what is still missing to unlock `target` (prerequisites first, target last).
 * Empty if the save already has it.
 */
export function unlockChain(target: number, index: UnlockIndex, snapshot: ProgressSnapshot): ChainStep[] {
  const unlocked = new Set(snapshot.achievements.unlocked);
  const ordered: number[] = [];
  const visiting = new Set<number>();
  const visited = new Set<number>();

  const visit = (id: number, depth: number) => {
    if (visited.has(id) || visiting.has(id) || unlocked.has(id) || depth > 8) return;
    visiting.add(id);
    for (const pre of prerequisites(id, index)) visit(pre, depth + 1);
    visiting.delete(id);
    visited.add(id);
    ordered.push(id);
  };
  visit(target, 0);

  return ordered.map((id) => ({
    achievement: id,
    name: index.wiki.achievements[id]?.name ?? `#${id}`,
    how: index.wiki.achievements[id]?.requirement ?? '',
    routeStep: index.routeStepByAchievement.get(id)?.n ?? null,
    challenge: index.challengeByReward.get(id)?.number ?? null,
    done: false,
  }));
}

/** Item/trinket/card/rune unlocked by an achievement: via its wiki page, or by name ("Rune of Jera" → "Jera"). */
export function entityForAchievement(achievement: number, index: UnlockIndex): WikiEntity | null {
  const a = index.wiki.achievements[achievement];
  if (!a) return null;
  const byPage = a.page ? index.entityByPage.get(a.page) : undefined;
  return byPage ?? index.entityByPage.get(a.name.replace(/^Rune of /, '')) ?? null;
}

/** What an unlock is when it is not an item/trinket/card/rune. */
export type UnlockKind =
  | 'character'
  | 'coopBaby'
  | 'challenge'
  | 'area'
  | 'pickup'
  | 'goldenTrinket'
  | 'feature'
  | 'startingItem'
  | 'unlock';

const CHARACTER_UNLOCKS = new Set(CHARACTERS.map((c) => c.unlockAchievement).filter((id): id is number => id !== null));

/** Achievements that change what a character starts with (they link to the character's wiki page). */
const STARTING_ITEM_UNLOCKS = new Set([191, 236, 237, 245, 248, 250, 331, 332, 334]);

/** Wiki pages of unlocks that open a floor, area or route. */
const AREA_PAGES = new Set([
  'Womb', 'Blue Womb', 'The Void', 'It Lives!', 'A Strange Door', 'Downpour', 'Dross', 'Ashpit', 'Gehenna',
  'Burning Basement', 'Flooded Caves', 'Dank Depths', 'Scarred Womb', 'The Cellar', 'The Catacombs', 'Necropolis',
  'Greedier Mode', 'Planetarium', 'Portal', 'Angel',
]);

/** Wiki pages of unlocks that add a pickup variant (coins, keys, bombs, hearts, chests, sacks, pills, poops). */
const PICKUP_PAGES = new Set([
  'Charged Key', 'Gold Bomb', 'Hearts', 'Hearts (Pickup)', 'Rotten Heart', 'Mega Chest', 'Wooden Chest',
  'Haunted Chest', 'Black Sack', 'Charming Poop', 'Pills#Gold_Pills', 'Pills#Horse_Pills', 'Percs!', 'Re-Lax',
  'Fool\'s Gold', 'Golden Penny', 'Golden Battery', 'Sticky nickel', 'Lucky penny',
]);

/** Wiki pages of unlocks that add machines, beggars, rooms or shop changes. */
const FEATURE_PAGES = new Set([
  'Crane Game', 'Hell Game', 'Rotten Beggar', 'Confessional', 'Special shopkeeper', 'Shop#Layouts', 'Greed machine',
]);

/** Classifies an unlock that is not an object, by achievement id and wiki page. */
export function unlockKind(achievement: number, index: UnlockIndex): UnlockKind {
  const page = index.wiki.achievements[achievement]?.page ?? null;
  if (CHARACTER_UNLOCKS.has(achievement)) return 'character';
  if (STARTING_ITEM_UNLOCKS.has(achievement)) return 'startingItem';
  if (index.wiki.challenges.some((c) => c.unlockedBy === achievement)) return 'challenge';
  if (!page) return 'unlock';
  if (/^(Babies|Co-op)/.test(page)) return 'coopBaby';
  if (page === 'Golden Trinket') return 'goldenTrinket';
  if (AREA_PAGES.has(page)) return 'area';
  if (PICKUP_PAGES.has(page)) return 'pickup';
  if (FEATURE_PAGES.has(page)) return 'feature';
  return 'unlock';
}

/** The challenge an achievement makes available, if any. */
export function challengeUnlockedBy(achievement: number, index: UnlockIndex) {
  return index.wiki.challenges.find((c) => c.unlockedBy === achievement) ?? null;
}

export type EntityStatus = 'collected' | 'unlocked' | 'locked';

/** Status of an item/trinket/card in the save. Only items are tracked as "collected". */
export function entityStatus(entity: WikiEntity, snapshot: ProgressSnapshot): EntityStatus {
  if (entity.kind === 'item' && snapshot.collectibles.touched.includes(entity.id)) return 'collected';
  if (entity.unlockedBy === null || snapshot.achievements.unlocked.includes(entity.unlockedBy)) return 'unlocked';
  return 'locked';
}

/** True when a query is worth searching (at least one letter or digit). */
export function isSearchable(query: string): boolean {
  return normalize(query).length > 0;
}

/**
 * Simple search: names that start with the query first, then names that contain it.
 * One-character queries only match exactly, so short names like "<3" and "'M" can be found.
 */
export function searchEntities(wiki: WikiData, query: string, limit = 8): WikiEntity[] {
  const q = normalize(query);
  if (q.length === 0) return [];
  if (q.length === 1) return wiki.entities.filter((e) => normalize(e.name) === q).slice(0, limit);
  const starts: WikiEntity[] = [];
  const contains: WikiEntity[] = [];
  for (const e of wiki.entities) {
    const n = normalize(e.name);
    if (n.startsWith(q)) starts.push(e);
    else if (n.includes(q)) contains.push(e);
  }
  return [...starts, ...contains].slice(0, limit);
}

const COMBINING_MARKS = /[\u0300-\u036f]/g;

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .replace(/[^a-z0-9?]/g, '');
