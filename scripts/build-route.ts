/**
 * Generates src/data/route.json from the infographic transcript.
 * Usage: npm run build:route
 *
 * Each reward is matched to an achievement by name; rewards with a different in-game name
 * go in ALIASES. If a reward cannot be resolved, the script fails.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CHARACTERS, type MarkId } from '../src/data/characters.ts';
import type { RouteData, RouteSection, RouteStep, SidePanel, SideItem, StepBoss } from '../src/data/route.ts';

const ROOT = join(import.meta.dirname, '..');
const SOURCE = join(ROOT, 'docs/sources/road-to-dead-god.txt');
const OUT = join(ROOT, 'src/data/route.json');
const achievements: { id: number; name: string }[] = JSON.parse(
  readFileSync(join(ROOT, 'src/data/game/achievements.json'), 'utf8'),
);

/** Rewards with a different in-game achievement name (null = not an achievement). Checked against the wiki. */
const ALIASES: Record<string, number | null> = {
  'Percs! + Addicted!': 227, // "2 new pills" (challenge #24)
  'Re-Lax + ???': 228, // "2 new pills" (challenge #25)
  'Bloody Penny': 55,
  'Bone Hearts': 391,
  'Dr. Fetus': 11, // "A Fetus in a Jar"
  Transcendence: 8, // "A Noose"
  'Farting Baby': 179,
  'Golden Bomb': 226,
  'Golden Heart': 224,
  'Gulp!': 321, // "Once More with Feeling!"
  'Lazarus starts with Anemic': 331, // "Laz Bleeds More!"
  'Maggy gets a Full Health pill': 332,
  'Mega Blast': 276, // "Mega"
  'Third coin heart + Penny': 191, // "Keeper now holds... A Penny!"
  'Razor Blade': 44, // "The Razor"
  'Samson starts with Child\'s Heart': 334, // "Samson Feels Healthy!"
  'Start with Store Key': 237,
  'Start with Wooden Nickel': 236,
  'Tech.5': 104,
  'The Relic': 20, // "A Cross"
  'The Sun? + The Moon?': 542,
  'Eve starts with Razor Blade (once unlocked)': 248,
  'Holy Mantle for The Lost': 250,
  'Dedication / Horf!': 325,
  'The Marathon / Cracked Crown (you can skip days)': 336,
  'The Void': 320, // the floor "The Void" is the "New Area" achievement (not the Void item, 295)
  'Super Bandage': 19, // "A Bandage"
  'Counterfeit Penny': 64, // "Counterfeit Coin"
  'ZIP! / Ace of Diamonds': 326, // Ace of Diamonds is the card it unlocks
  "It's the Key / Ace of Spades": 327, // Ace of Spades is the card it unlocks
  'The Forgotten Quest': null, // a run requirement, not an achievement
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/^(the|a) /, '')
    // Keep '+': "…comes!" (346) and "…comes+!" (347) are different achievements.
    .replace(/[^a-z0-9?+]/g, '');

const byName = new Map<string, number>();
for (const a of achievements) if (!byName.has(norm(a.name))) byName.set(norm(a.name), a.id);
CHARACTERS.forEach((c) => {
  if (c.tainted && c.unlockAchievement) byName.set(norm(c.name), c.unlockAchievement);
});

/** Achievements for a reward, or undefined if it cannot be found. */
function resolve(name: string): number[] | undefined {
  if (name in ALIASES) {
    const id = ALIASES[name];
    return id === null || id === undefined ? [] : [id];
  }
  const candidates = [name, name.replace(/\?$/, '')];
  for (const c of candidates) {
    const id = byName.get(norm(c));
    if (id) return [id];
  }
  // "A + B" or "A / B": each part must be its own achievement (otherwise add an alias).
  const parts = name.split(/ \+ | \/ /).map((p) => p.trim());
  if (parts.length > 1) {
    const ids = parts.map((p) => byName.get(norm(p)) ?? byName.get(norm(p.replace(/\?$/, ''))));
    if (ids.every((id) => id !== undefined)) return ids as number[];
  }
  return undefined;
}

const BOSS_MARKS: Record<string, { mark: MarkId; minLevel: 1 | 2 } | null> = {
  Isaac: { mark: 'isaac', minLevel: 1 },
  '???': { mark: 'blueBaby', minLevel: 1 },
  Satan: { mark: 'satan', minLevel: 1 },
  'The Lamb': { mark: 'lamb', minLevel: 1 },
  'Mega Satan': { mark: 'megaSatan', minLevel: 1 },
  'Boss Rush': { mark: 'bossRush', minLevel: 1 },
  Hush: { mark: 'hush', minLevel: 1 },
  Delirium: { mark: 'delirium', minLevel: 1 },
  Mother: { mark: 'mother', minLevel: 1 },
  Beast: { mark: 'beast', minLevel: 1 },
  Greedier: { mark: 'greed', minLevel: 2 },
  'Ultra Greed': { mark: 'greed', minLevel: 1 },
  "Mom's Heart": { mark: 'heart', minLevel: 1 },
};

const characterIndex = new Map(CHARACTERS.map((c, i) => [c.name, i]));
const errors: string[] = [];

function parseStep(line: string): RouteStep {
  const [nRaw, route, note, rewardsRaw] = line.split('|', 4).map((s) => s.trim()) as [string, string, string, string];
  const n = Number(nRaw);
  const parts = route.split('->').map((s) => s.trim());
  const head = parts[0]!;
  const challengeMatch = /^Challenge #(\d+)$/.exec(head);
  const ci = characterIndex.get(head);

  let kind: RouteStep['kind'] = 'other';
  let bosses: StepBoss[] = [];
  if (challengeMatch) kind = 'challenge';
  else if (ci !== undefined) {
    kind = 'character';
    bosses = parts.slice(1).map((label) => {
      const m = BOSS_MARKS[label] ?? null;
      return { label, mark: m?.mark ?? null, minLevel: m?.minLevel ?? 1 };
    });
  }

  let verify: string | null = null;
  const rewards: RouteStep['rewards'] = [];
  for (const r of rewardsRaw.split(';').map((s) => s.trim()).filter(Boolean)) {
    if (r === '(progress only)') continue;
    if (r.startsWith('VERIFY:')) {
      verify = r.slice('VERIFY:'.length).trim();
      continue;
    }
    const ids = resolve(r);
    if (ids === undefined) errors.push(`step ${n}: "${r}" does not match any achievement`);
    rewards.push({ name: r, achievements: ids ?? [] });
  }

  // "PROGRESS: Kid's Drawing 2 of 4 bosses" → the step counts as done once Kid's Drawing is unlocked.
  let progressOf: number[] = [];
  const progress = /PROGRESS: (.*?) \d+ of \d+/.exec(note);
  if (progress) {
    const ids = resolve(progress[1]!);
    if (!ids?.length) errors.push(`step ${n}: progress "${progress[1]}" has no achievement`);
    progressOf = ids ?? [];
  }

  return {
    n,
    kind,
    route: parts.join(' → '),
    note,
    progressOf,
    character: ci ?? null,
    challenge: challengeMatch ? Number(challengeMatch[1]) : null,
    bosses,
    rewards,
    banner: null,
    verify,
  };
}

const capitalize = (s: string) => s.replace(/^([a-z])/, (c) => c.toUpperCase());

/**
 * Splits a side goal into amount, name and condition:
 *   "10 Blue Map" → 10 · Blue Map
 *   "7 wins → Broken Modem" → 7 wins · Broken Modem
 *   "Heart 16 Flooded Caves" → Heart 16 · Flooded Caves
 *   "Bozo — destroy 5 rainbow poops" → Bozo · Destroy 5 rainbow poops
 *   "Magdalene · 7 red heart containers" → Magdalene · 7 red heart containers
 */
function splitSideItem(text: string): { amount: string | null; label: string; detail: string } {
  let t = text.trim();
  let amount: string | null = null;
  const heart = /^(Heart \d+) (.*)$/.exec(t);
  if (heart) [amount, t] = [heart[1]!, heart[2]!];
  if (t.includes(' → ')) [amount, t] = t.split(' → ') as [string, string];
  // "10 Blue Map" (donation machines) has the amount first; in "7 Seals — …" the number is part of the name.
  const num = /^(\d+) (.*)$/.exec(t);
  if (num && !t.includes(' — ')) [amount, t] = [num[1]!, num[2]!];
  const [label, ...rest] = t.split(/ — | · /);
  return { amount, label: label!.trim(), detail: capitalize(rest.join(' — ').trim()) };
}

/**
 * Splits an explanatory text into blocks with an upper-case title:
 * "UP · Cathedral — take the beam… DOWN · Sheol — take the trapdoor…".
 */
function splitNotes(text: string): { label: string | null; detail: string }[] {
  const re = /(?:^|(?<=[.!?]\s))([A-Z0-9][A-Z0-9 ,:?!'/+>]*[A-Z0-9?!:](?: · [A-Z][a-z]+)?)(?: — |\s(?=[a-z]))/g;
  const starts = [...text.matchAll(re)];
  if (starts.length === 0) return [{ label: null, detail: capitalize(text) }];
  const blocks: { label: string | null; detail: string }[] = [];
  const intro = capitalize(text.slice(0, starts[0]!.index).trim());
  if (intro) blocks.push({ label: null, detail: intro });
  starts.forEach((m, i) => {
    const end = i + 1 < starts.length ? starts[i + 1]!.index : text.length;
    blocks.push({ label: m[1]!.trim(), detail: capitalize(text.slice(m.index + m[0].length, end).trim()) });
  });
  return blocks;
}

function parseSide(line: string): SidePanel {
  const body = line.replace(/^SIDE /, '');
  const colon = body.indexOf(':');
  let title = body.slice(0, colon).trim();
  const rest = body.slice(colon + 1).trim();
  let description: string | undefined;
  // "Title (explanation): items"
  const paren = /^(.*?) \((.*)\)$/.exec(title);
  if (paren && paren[2] !== 'cont.') {
    title = paren[1]!;
    description = paren[2]!.replace(/^([a-z])/, (c) => c.toUpperCase());
  }
  // A long text without " | " is an explanation, not a list of goals.
  if (!rest.includes(' | ') && rest.length > 40) {
    const items = splitNotes(rest).map((b) => ({
      text: b.label ? `${b.label} — ${b.detail}` : b.detail,
      ...b,
      amount: null,
      achievements: [],
    }));
    return { title, description, items, notesOnly: true };
  }
  const items: SideItem[] = rest
    .split(' | ')
    .map((text) => {
      const parts = splitSideItem(text);
      return { text: text.trim(), ...parts, achievements: resolve(parts.label) ?? [] };
    })
    // "Jumper Cables — ..." is where the image was cut in two; the full item comes later.
    .filter((item) => item.text !== '...' && item.detail !== '...');
  return { title, description, items, notesOnly: items.every((i) => i.achievements.length === 0) };
}

const sections: RouteSection[] = [];
let current: RouteSection | null = null;
let lastStep: RouteStep | null = null;

for (const raw of readFileSync(SOURCE, 'utf8').split('\n')) {
  const line = raw.trim();
  const section = /^## SECTION: (.*?) — (.*) \(steps .*\)$/.exec(line);
  if (section) {
    current = {
      id: section[1]!.toLowerCase().replace(/[^a-z]+/g, '-'),
      title: section[1]!,
      description: section[2]!,
      steps: [],
      side: [],
    };
    sections.push(current);
    continue;
  }
  if (!current) continue;
  if (/^\d+ \|/.test(line)) {
    lastStep = parseStep(line);
    current.steps.push(lastStep);
  } else if (line.startsWith('== BANNER ')) {
    const [title, text] = line.slice('== BANNER '.length).split(' — ');
    if (lastStep) lastStep.banner = { title: title!.trim(), text: (text ?? '').trim() };
  } else if (line.startsWith('SIDE ')) {
    const panel = parseSide(line);
    const base = panel.title.replace(/ \(cont\.\)$/, '');
    const existing = current.side.find((p) => p.title === base);
    if (existing) {
      existing.items.push(...panel.items);
      existing.notesOnly = existing.items.every((i) => i.achievements.length === 0);
    } else current.side.push({ ...panel, title: base });
  }
}

// Repentance+ adds 4 achievements the (Repentance) infographic does not cover. Dead God requires them.
sections.at(-1)!.side.push({
  title: 'Repentance+',
  notesOnly: false,
  onlyVersion: 'repentance+',
  description: 'Achievements added in Repentance+ (the infographic predates them)',
  items: (
    [
      ['Item Descriptions', 'Defeat Mom', 641],
      ['Play Online', 'Play an online game', 638],
      ['Win Online', 'Win an online run', 639],
      ['Win Online Daily', 'Win an online daily run', 640],
    ] as const
  ).map(([label, detail, id]) => ({ text: `${label} — ${detail}`, label, detail, amount: null, achievements: [id] })),
});

const total = sections.reduce((n, s) => n + s.steps.length, 0);
if (total !== 274) errors.push(`expected 274 steps, found ${total}`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

const data: RouteData = {
  source: {
    title: 'The Road to Dead God',
    author: 'u/imivani',
    authorUrl: 'https://www.reddit.com/user/imivani/',
    postUrl: 'https://www.reddit.com/r/bindingofisaac/comments/1ykhfn2/',
    image: 'https://media.redd.it/v1/035EQs9YHEr4Xg9TN4iXJf.jpg?v=M',
    note: 'Infographic by u/imivani shared on r/bindingofisaac (Repentance, 637 secrets). Unlock data credited there to the Isaac Wiki.',
  },
  sections,
};
writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n');
const sideItems = sections.flatMap((s) => s.side.flatMap((p) => p.items));
console.log(
  `route.json: ${sections.length} sections, ${total} steps, ${sideItems.filter((i) => i.achievements.length).length}/${sideItems.length} side goals with an achievement`,
);
