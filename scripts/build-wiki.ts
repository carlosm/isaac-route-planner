/**
 * Turns the wiki tables downloaded by `npm run fetch:wiki` (.cache/wiki/*.json) into
 * src/data/wiki/wiki.json: clean text, only what exists in Repentance / Repentance+.
 *
 * The data comes from https://bindingofisaacrebirth.wiki.gg under CC BY-SA 4.0:
 * the generated file keeps that licence (see src/data/wiki/LICENSE.md).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { WikiData, WikiEntity, WikiEntityKind } from '../src/data/wiki.ts';
import { cleanWikitext } from '../src/data/wikitext.ts';

const ROOT = join(import.meta.dirname, '..');
const CACHE = join(ROOT, '.cache/wiki');
const OUT_DIR = join(ROOT, 'src/data/wiki');

type Row = Record<string, string>;
const load = (table: string): Row[] => JSON.parse(readFileSync(join(CACHE, `${table}.json`), 'utf8')).rows;

// The dlc column is a bit mask: 8 = Repentance, 16 = Repentance+.
const inRepentance = (dlc: string) => (Number(dlc) & (8 | 16)) !== 0;
/** Priority for rows with several versions: Repentance+ first. */
const versionScore = (dlc: string) => ((Number(dlc) & 16) ? 2 : 0) + ((Number(dlc) & 8) ? 1 : 0);


const achievementsRaw = load('achievement');
/** Name → ids. The wiki alias is unique ("2 new pills 2", "Suicide King 2"), so it is indexed too. */
const achievementByName = new Map<string, number[]>();
for (const a of achievementsRaw) {
  const list = achievementByName.get(a.name!) ?? [];
  list.push(Number(a.id));
  achievementByName.set(a.name!, list);
}
for (const a of achievementsRaw) {
  if (a.alias && a.alias !== a.name) achievementByName.set(a.alias, [Number(a.id)]);
}
/** Wiki page → achievement, only for pages linked by a single achievement (e.g. "Cube of Meat" is linked by two). */
const linkCount = new Map<string, number>();
for (const a of achievementsRaw) if (a.link) linkCount.set(a.link, (linkCount.get(a.link) ?? 0) + 1);
const achievementByLink = new Map(
  achievementsRaw.filter((a) => a.link && linkCount.get(a.link) === 1).map((a) => [a.link!, Number(a.id)]),
);
const unresolved: string[] = [];

/** Achievement that unlocks an entity: by its name when unique, otherwise by a page linked by one achievement only. */
function unlockAchievement(page: string, unlockedBy: string): number | null {
  if (!unlockedBy) return null;
  const byName = achievementByName.get(unlockedBy);
  if (byName?.length === 1) return byName[0]!;
  const byLink = achievementByLink.get(page);
  if (byLink) return byLink;
  unresolved.push(`${page} <- ${unlockedBy}`);
  return null;
}

/** Per entity, picks the value from the newest row (Repentance+ before Repentance). */
function bestBy(rows: Row[], keyField: string, valueField: string): Map<string, string> {
  const best = new Map<string, { score: number; value: string }>();
  for (const r of rows) {
    const score = versionScore(r.dlc ?? '0');
    if (score === 0) continue;
    const prev = best.get(r[keyField]!);
    if (!prev || score > prev.score) best.set(r[keyField]!, { score, value: r[valueField] ?? '' });
  }
  return new Map([...best].map(([k, v]) => [k, v.value]));
}

const collectibleQuote = bestBy(load('collectible_quote'), 'collectible', 'quote');
const collectibleQuality = bestBy(load('collectible_quality'), 'collectible', 'quality');
const trinketQuote = bestBy(load('trinket_quote'), 'trinket', 'quote');
const pickupQuote = bestBy(load('pickup_quote'), 'pickup', 'quote');

const PICKUP_KINDS: Record<string, WikiEntityKind> = {
  card: 'card',
  'special card': 'card',
  rune: 'rune',
  'soul stone': 'soul',
};

const entities: WikiEntity[] = [];
function addEntities(rows: Row[], kind: (r: Row) => WikiEntityKind, quotes: Map<string, string>) {
  for (const r of rows) {
    if (!inRepentance(r.dlc ?? '0')) continue;
    const name = r.alias || r.page!;
    const quality = kind(r) === 'item' ? collectibleQuality.get(r.page!) : undefined;
    entities.push({
      kind: kind(r),
      id: Number(r.id),
      name,
      page: r.page!,
      quote: cleanWikitext(quotes.get(r.page!) ?? ''),
      description: cleanWikitext(r.description ?? ''),
      quality: quality !== undefined && quality !== '' ? Number(quality) : null,
      unlockedBy: unlockAchievement(r.page!, r['unlocked by'] ?? ''),
    });
  }
}
addEntities(load('collectible'), () => 'item', collectibleQuote);
addEntities(load('trinket'), () => 'trinket', trinketQuote);
addEntities(load('pickup'), (r) => PICKUP_KINDS[r.type ?? ''] ?? 'pickup', pickupQuote);

const achievements: WikiData['achievements'] = {};
for (const a of achievementsRaw) {
  achievements[a.id!] = { name: a.name!, page: a.link || null, requirement: cleanWikitext(a.requirements ?? '') };
}

/** Challenges whose reward achievement has a duplicated name on the wiki: fixed by hand (checked against the route). */
const CHALLENGE_UNLOCKS_OVERRIDE: Record<string, number> = {
  '24': 227, // "2 new pills" (Percs! + Addicted!)
  '7': 120, // "Suicide King" the item (160 is the one that opens the challenge)
};

const challenges: WikiData['challenges'] = load('challenge')
  .map((c) => {
    const unlockedBy = c['unlocked by'] ? (achievementByName.get(c['unlocked by']!) ?? []) : [];
    const override = CHALLENGE_UNLOCKS_OVERRIDE[c.number!];
    const unlocks = override ? [override] : c.unlocks ? (achievementByName.get(c.unlocks!) ?? []) : [];
    if (c['unlocked by'] && unlockedBy.length !== 1) unresolved.push(`challenge ${c.number} unlocked by ${c['unlocked by']}`);
    if (c.unlocks && unlocks.length !== 1) unresolved.push(`challenge ${c.number} unlocks ${c.unlocks}`);
    return {
      number: Number(c.number),
      name: c.alias || c.page!,
      unlockedBy: unlockedBy.length === 1 ? unlockedBy[0]! : null,
      unlocks: unlocks.length === 1 ? unlocks[0]! : null,
    };
  })
  .sort((a, b) => a.number - b.number);

// Enemies (for the bestiary): one per type.variant, preferring subtype 0 (the base form).
const ENEMY_KINDS = new Set(['monster', 'boss', 'mini-boss']);
const enemyByKey = new Map<string, { row: Row; subtype: number }>();
for (const r of load('entity')) {
  if (!inRepentance(r.dlc ?? '0') || !ENEMY_KINDS.has(r.type ?? '')) continue;
  const key = `${r.id}.${r.variant}`;
  const subtype = Number(r.subtype ?? 0);
  const prev = enemyByKey.get(key);
  if (!prev || subtype < prev.subtype) enemyByKey.set(key, { row: r, subtype });
}
const enemies: WikiData['enemies'] = [...enemyByKey.entries()]
  .map(([key, { row }]) => ({
    key,
    name: row.alias || row.page!,
    kind: row.type as WikiData['enemies'][number]['kind'],
    page: row.page!,
    behavior: cleanWikitext(row.behavior ?? ''),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const data: WikiData = {
  source: 'https://bindingofisaacrebirth.wiki.gg',
  license: 'CC BY-SA 4.0',
  entities: entities.sort((a, b) => a.name.localeCompare(b.name)),
  achievements,
  challenges,
  enemies,
};

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, 'wiki.json'), JSON.stringify(data) + '\n');
const count = (k: WikiEntityKind) => entities.filter((e) => e.kind === k).length;
console.log(
  `wiki.json: ${count('item')} items, ${count('trinket')} trinkets, ${count('card')} cards, ${count('rune')} runes, ${count('soul')} soul stones, ${count('pickup')} other; ${Object.keys(achievements).length} achievements; ${challenges.length} challenges; ${enemies.length} enemies`,
);
if (unresolved.length) console.log(`Unresolved (${unresolved.length}):\n  ${unresolved.join('\n  ')}`);
