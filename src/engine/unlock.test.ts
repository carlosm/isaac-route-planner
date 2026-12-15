import { describe, expect, it } from 'vitest';
import routeJson from '../data/route.json';
import type { RouteData } from '../data/route.ts';
import type { WikiData } from '../data/wiki.ts';
import wikiJson from '../data/wiki/wiki.json';
import { cleanWikitext } from '../data/wikitext.ts';
import { buildSnapshot } from '../parser/progress.ts';
import { parseSave } from '../parser/save.ts';
import { buildFakeSave } from '../parser/testing.ts';
import {
  bossesIn,
  buildUnlockIndex,
  challengeUnlockedBy,
  characterIn,
  entityForAchievement,
  entityStatus,
  isSearchable,
  prerequisites,
  searchEntities,
  unlockChain,
  unlockKind,
} from './unlock.ts';

const wiki = wikiJson as unknown as WikiData;
const index = buildUnlockIndex(wiki, routeJson as RouteData);

function snapshotWith(achievements: number[], collectibles: number[] = []) {
  const ach: Record<number, number> = {};
  for (const a of achievements) ach[a] = 1;
  const col: Record<number, number> = {};
  for (const c of collectibles) col[c] = 1;
  return buildSnapshot(parseSave(buildFakeSave({ bytes: { 1: ach, 4: col } })));
}
const entity = (name: string) => wiki.entities.find((e) => e.name === name)!;
const idOf = (name: string) => Number(Object.entries(wiki.achievements).find(([, a]) => a.name === name)![0]);
const chainNames = (target: number, unlocked: number[] = []) =>
  unlockChain(target, index, snapshotWith(unlocked)).map((s) => s.name);

/** Asserts that every name is in the chain and appears in the given order. */
function expectOrdered(names: string[], ...expected: string[]) {
  for (const n of expected) expect(names, `chain should contain "${n}"`).toContain(n);
  const positions = expected.map((n) => names.indexOf(n));
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
}

describe('cleanWikitext', () => {
  it('keeps the Repentance+ alternative and drops icons and links', () => {
    const raw =
      'Deals <span>[[Category:X]]<span class="cf-context-alt">[[File:Dlc nr indicator.png|link=|class=dlc cf-tag cf-val-7 |alt=x|y]] 37.5</span> / <span class="cf-context-alt">[[File:Dlc r indicator.png|link=|class=dlc cf-tag cf-val-24 |alt=x|y]] 15</span></span> damage as <span class="tb-icon">[[File:Character Samson icon.png|link=Samson|alt=|]]&zwj;</span>[[:Samson|Samson]]';
    expect(cleanWikitext(raw)).toBe('Deals 15 damage as Samson');
  });

  it('drops lines for older versions', () => {
    const raw =
      '[[File:Dlc na indicator.png|link=|class=dlc cf-tag cf-val-1 |alt=a|b]] Old way<br>[[File:Dlc a indicator.png|link=|class=dlc cf-tag cf-val-30 |alt=a|b]] Die in a [[Sacrifice Room]]';
    expect(cleanWikitext(raw)).toBe('Die in a Sacrifice Room');
  });

  it('resolves inline "6 / 9 / 12" alternatives, also with category tags in between', () => {
    const raw =
      'Earn all [[File:Dlc na indicator.png|link=|class=dlc cf-tag cf-val-1 |alt=a|b]] 6 / [[Category:Modified]][[File:Dlc a indicator.png|link=|class=dlc cf-tag cf-val-4 |alt=a|b]] 10 / [[File:Dlc r indicator.png|link=|class=dlc cf-tag cf-val-24 |alt=a|b]] 12 marks';
    expect(cleanWikitext(raw)).toBe('Earn all 12 marks');
  });
});

describe('wiki data', () => {
  it('has every Repentance item and the challenge links', () => {
    expect(wiki.entities.filter((e) => e.kind === 'item')).toHaveLength(719);
    expect(wiki.challenges).toHaveLength(45);
    expect(wiki.challenges.every((c) => c.unlocks !== null)).toBe(true);
  });

  it('links Cube of Meat to "A Cube of Meat" (not "Super Meat Boy", which shares its page)', () => {
    expect(entity('Cube of Meat').unlockedBy).toBe(idOf('A Cube of Meat'));
  });

  it('has no leftover version alternatives in the texts', () => {
    expect(wiki.achievements[String(idOf('Godhead'))]!.requirement).toBe('Earn all 12 Completion Marks on Hard mode as The Lost');
    expect(wiki.entities.filter((e) => /\d \/ \d/.test(e.description))).toEqual([]);
  });
});

describe('requirement parsing', () => {
  it('finds bosses', () => {
    expect(bossesIn('Defeat Hush 3 times')).toEqual(['Hush']);
    expect(bossesIn('Defeat Mother')).toEqual(['Mother']);
    expect(bossesIn('Complete the Boss Rush as Samson')).toEqual(['Boss Rush']);
    expect(bossesIn('Defeat Isaac, ???, Satan, and The Lamb as Tainted Isaac')).toEqual(['Isaac', '???', 'Satan', 'The Lamb']);
    expect(bossesIn('Defeat Hush and Boss Rush as Tainted Isaac')).toEqual(['Hush', 'Boss Rush']);
    expect(bossesIn('Die in a Sacrifice Room while holding Missing Poster')).toEqual([]);
  });

  it('finds characters', () => {
    expect(characterIn("Defeat Mom's Heart or It Lives! on hard mode as Lazarus, without dying at all")?.name).toBe('Lazarus');
    expect(characterIn('Earn all 12 Completion Marks on Hard mode as The Lost')?.name).toBe('The Lost');
    expect(characterIn('Defeat The Beast as Tainted Lilith')?.name).toBe('Tainted Lilith');
    expect(characterIn('Defeat ??? as 6 different Characters')).toBeUndefined();
    expect(characterIn('Defeat Mega Satan as every character (except tainted characters)')).toBeUndefined();
  });
});

describe('unlock chains', () => {
  it('Spirit Sword: Blue Womb → A Secret Exit → Isaac\'s Awakening (Mother) → challenge #39', () => {
    const names = chainNames(entity('Spirit Sword').unlockedBy!);
    expectOrdered(names, 'Blue Womb', 'A Secret Exit', "Isaac's Awakening", 'Spirit Sword');
    expect(unlockChain(entity('Spirit Sword').unlockedBy!, index, snapshotWith([])).at(-1)!.challenge).toBe(39);
  });

  it('Twisted Pair: area access, Home and Red Key before Tainted Lilith', () => {
    const names = chainNames(idOf('Twisted Pair'));
    expectOrdered(names, 'Blue Womb', 'A Secret Exit', 'A Strange Door', 'Red Key', 'The Harlot', 'Twisted Pair');
    expect(names).toContain('Lilith');
  });

  it('soul stones need Hush (Blue Womb) and the tainted character', () => {
    const names = chainNames(entity('Soul of Isaac').unlockedBy!);
    expectOrdered(names, 'Blue Womb', 'The Broken', 'Soul of Isaac');
  });

  it("Kid's Drawing needs Cathedral, Chest, Sheol and Dark Room access", () => {
    const pre = prerequisites(idOf("Kid's Drawing"), index);
    expect(pre).toEqual(expect.arrayContaining([idOf('It Lives!'), idOf('The Polaroid'), idOf('The Negative')]));
  });

  it('handles milestones that are not "Defeat X as Y"', () => {
    expect(prerequisites(idOf('Bethany'), index)).toContain(idOf('Lazarus'));
    expect(prerequisites(idOf('The Lost'), index)).toContain(idOf('Missing Poster'));
    expect(prerequisites(idOf('Godhead'), index)).toContain(idOf('The Lost'));
    expect(prerequisites(idOf('Red Key'), index)).toContain(idOf('A Strange Door'));
    expect(prerequisites(idOf('A Strange Door'), index)).toContain(idOf('A Secret Exit'));
    expect(prerequisites(idOf('A Secret Exit'), index)).toContain(idOf('Blue Womb'));
  });

  it('skips what the save already has', () => {
    const awakening = idOf("Isaac's Awakening");
    expect(chainNames(entity('Spirit Sword').unlockedBy!, [awakening])).toEqual(['Spirit Sword']);
  });

  it('is empty when the target is already unlocked', () => {
    const id = entity('Spirit Sword').unlockedBy!;
    expect(unlockChain(id, index, snapshotWith([id]))).toEqual([]);
  });

  it('never repeats a step', () => {
    const empty = snapshotWith([]);
    for (const id of Object.keys(wiki.achievements).map(Number)) {
      const chain = unlockChain(id, index, empty);
      expect(new Set(chain.map((s) => s.achievement)).size).toBe(chain.length);
    }
  });
});

describe('reward hover data', () => {
  it('links achievements to items, trinkets and runes', () => {
    expect(entityForAchievement(idOf('Incubus'), index)?.kind).toBe('item');
    expect(entityForAchievement(idOf('Missing Poster'), index)?.kind).toBe('trinket');
    expect(entityForAchievement(idOf('Rune of Jera'), index)?.name).toBe('Jera');
  });

  it('classifies unlocks that are not objects', () => {
    const kind = (name: string) => unlockKind(idOf(name), index);
    expect(entityForAchievement(idOf('Cry Baby'), index)).toBeNull();
    expect(kind('Cry Baby')).toBe('coopBaby');
    expect(kind('Apollyon')).toBe('character');
    expect(kind('Charged Key')).toBe('pickup');
    expect(kind('Golden Trinket')).toBe('goldenTrinket');
    expect(kind('Blue Womb')).toBe('area');
    expect(kind('Crane Game')).toBe('feature');
    expect(kind("Isaac's Awakening")).toBe('challenge');
    expect(challengeUnlockedBy(idOf("Isaac's Awakening"), index)?.number).toBe(39);
    expect(kind('Golden God!')).toBe('unlock');
  });

  it('labels starting-item upgrades as such, not as characters', () => {
    for (const id of [191, 236, 237, 245, 248, 250, 331, 332, 334]) {
      expect(unlockKind(id, index), wiki.achievements[String(id)]!.name).toBe('startingItem');
    }
  });
});

describe('search and status', () => {
  it('finds by prefix first', () => {
    expect(searchEntities(wiki, 'brim')[0]!.name).toBe('Brimstone');
  });

  it('finds very short names exactly', () => {
    expect(searchEntities(wiki, '<3').map((e) => e.name)).toContain('<3');
    expect(searchEntities(wiki, "'M").map((e) => e.name)).toContain("'M");
    expect(searchEntities(wiki, 'b')).toEqual([]);
  });

  it('ignores queries without letters or digits', () => {
    expect(isSearchable('  ')).toBe(false);
    expect(isSearchable('--')).toBe(false);
    expect(searchEntities(wiki, '  ')).toEqual([]);
    expect(isSearchable('<3')).toBe(true);
  });

  it('reports collected / unlocked / locked', () => {
    const brimstone = entity('Brimstone'); // no unlock needed
    const sacredOrb = entity('Sacred Orb');
    expect(entityStatus(brimstone, snapshotWith([]))).toBe('unlocked');
    expect(entityStatus(brimstone, snapshotWith([], [brimstone.id]))).toBe('collected');
    expect(entityStatus(sacredOrb, snapshotWith([]))).toBe('locked');
    expect(entityStatus(sacredOrb, snapshotWith([sacredOrb.unlockedBy!]))).toBe('unlocked');
  });
});
