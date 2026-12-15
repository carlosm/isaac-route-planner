# How it works

A walkthrough of the code and data: how a save file becomes a route, where the data comes from, and how the site is built and deployed. Code excerpts are trimmed for readability; see the referenced files for the full versions.

## 1. Overview

Everything runs in the browser. There is no backend: the host only serves static files.

```
 Save file (.dat) ──► parser ──► ProgressSnapshot (JSON summary)
                                       │
  route.json  ─────────────────────────┼──► route engine ──► next steps, sections, side goals
  (generated from the infographic)     │
  wiki.json   ─────────────────────────┴──► unlock chains, search, hover cards
  (generated from the wiki)
```

There are two kinds of code:

- **Build-time scripts** (`scripts/`), run by a developer to generate the data files `src/data/route.json` and `src/data/wiki/wiki.json`. Both generated files are committed.
- **The web app** (`src/`), which uses those data files and the user's save.

## 2. Reading the save (`src/parser/save.ts`, `src/parser/progress.ts`)

The save is a binary file: a 16-byte header followed by "chunks". Each chunk declares its type and how many entries it holds (the chunk's own "size" field is unreliable, so it is ignored). Full details: [`save-format.md`](save-format.md).

```ts
const header = String.fromCharCode(...bytes.subarray(0, 16)).trim();
const gameVersion = SUPPORTED_HEADERS[header];   // "ISAACNGSAVE09R" → repentance, "…10R" → repentance+

let offset = 0x14;
for (let expected = 1; expected <= 10; expected++) {
  const type  = view.getUint32(offset, true);      // chunk type
  const count = view.getUint32(offset + 8, true);  // number of entries
  const size  = ELEMENT_SIZE[type];                // 1 byte (achievements, items…) or 4 (counters)
  // …copy count × size bytes, then advance
}
```

`progress.ts` turns the raw chunks into a small, versioned **ProgressSnapshot**. This is the only thing the app keeps (in `localStorage`); the original file is never stored or sent anywhere.

```ts
{ schemaVersion: 2,
  gameVersion: 'repentance+',
  achievements: { unlocked: [1, 2, 3, …], total: 641 },
  challenges:   { completed: [2, 6, …], total: 45 },
  collectibles: { touched: [1, 2, …],  total: 719 },
  characters: [ { id: 'isaac', unlocked: true, marks: { heart: 2, isaac: 2, … } }, … ] }
```

Completion marks are read from the counters chunk with `markCounterIndex()` in `src/data/characters.ts` (0 = not done, 1 = Normal, 2 = Hard).

## 3. The route

### 3a. From the infographic to data (`npm run build:route`)

The route follows the *The Road to Dead God* infographic by u/imivani (274 steps). It is transcribed one line per step in [`sources/road-to-dead-god.txt`](sources/road-to-dead-god.txt):

```
26 | Isaac -> Satan -> The Lamb -> Mega Satan | Negative · beat The Lamb first | Missing Poster; Cry Baby; Golden God!; The Forgotten Quest; Apollyon
```

`scripts/build-route.ts` parses every line (plus section headers, banners and side panels) into `src/data/route.json`:

```json
{ "n": 26, "kind": "character", "character": 0,
  "route": "Isaac → Satan → The Lamb → Mega Satan",
  "note": "Negative · beat The Lamb first",
  "bosses":  [ { "label": "Satan", "mark": "satan", "minLevel": 1 }, … ],
  "rewards": [ { "name": "Missing Poster",      "achievements": [149] },
               { "name": "Cry Baby",            "achievements": [205] },
               { "name": "The Forgotten Quest", "achievements": [] }, … ],
  "progressOf": [], "banner": null, "verify": null }
```

The key step is linking **every reward to its achievement id** in the save. Rewards are matched by name; rewards whose in-game achievement has a different name are listed in `ALIASES`:

```ts
const ALIASES: Record<string, number | null> = {
  'Dr. Fetus': 11,             // in-game achievement: "A Fetus in a Jar"
  'Mega Blast': 276,           // "Mega"
  'The Void': 320,             // "New Area" (not the Void item)
  'The Forgotten Quest': null, // a run requirement, not an achievement
  // …
};
```

The script fails if a reward matches no achievement, and also fails if the total is not 274 steps.

### 3b. The route engine (`src/engine/route.ts`)

Fixed rules, no AI. For each step:

```ts
function evaluateStep(step, snapshot, unlocked, challenges, manual) {
  // which of the step's rewards does the save already have?
  const rewardDone = step.rewards.map((r) =>
    r.achievements.length > 0 && r.achievements.every((a) => unlocked.has(a)));

  let auto: StepStatus;
  if (step.challenge !== null && challenges.has(step.challenge)) auto = 'done';   // challenge completed
  else if (step.progressOf.length > 0 && step.progressOf.every((a) => unlocked.has(a))) auto = 'done';
  else if (checkable.length > 0)
    auto = doneCount === checkable.length ? 'done'      // all rewards
         : doneCount > 0 ? 'partial'                    // some rewards → "partly done"
         : 'pending';
  else if (/* no rewards of its own */) auto = /* look at the character's marks */;
  else auto = 'manual';                                  // the save cannot tell

  const status = autoDone || manual.has(step.n) ? 'done' : auto;   // manual ticks count as done

  // the character is still locked → skip it for now (the infographic says so)
  const blockedBy = !autoDone && progress && !progress.unlocked ? CHARACTERS[step.character].name : null;
}
```

The recommended next steps are simply the first open steps, in the infographic's order, that are not blocked:

```ts
const open = allSteps.filter((s) => s.status !== 'done');
next    = open.filter((s) => !s.blockedBy).slice(0, n);   // what to do now
blocked = open.filter((s) =>  s.blockedBy).slice(0, n);   // skipped: "unlock X first"
```

The infographic decides the order; the code only decides what is done. Side panels ("while you play" goals) are evaluated the same way: an item is done when its achievement is unlocked. Panels marked `onlyVersion: 'repentance+'` (achievements 638–641) only show for Repentance+ saves.

## 4. Wiki data

### 4a. Download (`npm run fetch:wiki` → `scripts/fetch-wiki.ts`)

[The Binding of Isaac: Rebirth Wiki](https://bindingofisaacrebirth.wiki.gg) exposes structured "Cargo" tables through its MediaWiki API. The script queries 9 tables (`collectible`, `collectible_quote`, `collectible_quality`, `trinket`, `trinket_quote`, `pickup`, `pickup_quote`, `achievement`, `challenge`):

```ts
const API = 'https://bindingofisaacrebirth.wiki.gg/api.php';

// 1) which columns the table has
const fields = await api({ action: 'cargofields', table: 'collectible' });

// 2) the rows, 500 at a time, with a 1.5 s pause between requests
const page = await api({ action: 'cargoquery', tables: 'collectible',
                         fields: '_pageName=page,id,description,…', limit: '500', offset: '0' });

// 3) stored as-is in .cache/wiki/collectible.json (git-ignored)
```

It is meant to be run by a person, only when the data needs refreshing (the wiki's `robots.txt` disallows AI agents). Tables already in the cache are not requested again.

**Raw format** (`.cache/wiki/<table>.json`), still with wiki markup such as `[[familiar]]`:

```json
{ "source": "…/api.php (cargo table collectible)", "license": "CC BY-SA 4.0", "fetchedAt": "…",
  "rows": [ { "page": "Incubus", "id": "360", "dlc": "30",
              "description": "Spawns a [[familiar]] who follows Isaac around…",
              "unlocked by": "Incubus" }, … ] }
```

### 4b. Cleaning (`npm run build:wiki` → `scripts/build-wiki.ts`, `src/data/wikitext.ts`)

- Removes wiki markup (links, icons, HTML, entities).
- Keeps the Repentance+ text. The wiki marks version-specific text with a bit mask (`cf-val-N` / `dlc`: 8 = Repentance, 16 = Repentance+).
- Keeps only entries that exist in Repentance / Repentance+.
- Links every item/trinket/card to the achievement that unlocks it, and every challenge to the achievements that make it available (`unlockedBy`) and that it grants (`unlocks`).

**Clean format** (`src/data/wiki/wiki.json`, CC BY-SA 4.0 — see `src/data/wiki/LICENSE.md`):

```json
{ "source": "https://bindingofisaacrebirth.wiki.gg", "license": "CC BY-SA 4.0",
  "entities": [ { "kind": "item", "id": 360, "name": "Incubus", "page": "Incubus",
                  "quality": 4, "quote": "Dark friend",
                  "description": "Spawns a familiar who follows Isaac around…",
                  "unlockedBy": 190 }, … ],
  "achievements": { "190": { "name": "Incubus", "page": "Incubus",
                             "requirement": "Defeat Hush as Lilith" }, … },
  "challenges": [ { "number": 39, "name": "Isaac's Awakening",
                    "unlockedBy": 510, "unlocks": 520 }, … ] }
```

`kind` is one of `item`, `trinket`, `card`, `rune`, `soul` (soul stones) or `pickup`. Item ids match the save's collectible ids.

The file is bundled with the site as a separate chunk (served from the site's own domain — the app never contacts the wiki) and is loaded once a save is shown. A failed load can be retried from the search box.

When two achievements point to the same wiki page (e.g. "A Cube of Meat" and "Super Meat Boy" both link to Cube of Meat), the item is matched by the achievement *name* instead, so the link is not ambiguous.

### 4c. What the app does with it (`src/engine/unlock.ts`, `src/ui/wiki-ui.tsx`)

- **Hover cards**: a reward's achievement → its wiki page → the item/trinket/card (description, quote, quality). Unlocks that are not objects (co-op babies, characters, other unlocks) show their kind. Every card shows the achievement's requirement text ("Defeat Hush as Lilith").
- **Search**: by name over all entities, prefix matches first.
- **Unlock chains**: `unlockChain(achievement, index, snapshot)` walks prerequisites depth-first, skips anything already unlocked, and returns them prerequisites-first. Prerequisites come from:
  - challenges: an achievement granted by challenge N needs challenge N to be available (`challenges[].unlockedBy`);
  - bosses in the requirement text (`bossesIn`): "Defeat Hush 3 times", "Defeat Isaac, ???, Satan, and The Lamb as …", "Complete the Boss Rush as …". Each boss needs its area open (`AREA_ACCESS`: Hush → Blue Womb, Mother → A Secret Exit, The Beast → A Strange Door, The Lamb → The Negative…), and those area achievements have their own bosses, so chains build up recursively (Blue Womb → A Secret Exit → A Strange Door);
  - the character in "… as <character>" (`characterIn`), including phrasings such as "as Lazarus, without dying at all";
  - tainted characters: the regular character, A Strange Door and Red Key;
  - a few hand-written milestones (`EXTRA_PREREQUISITES`): Angels → It Lives!, Red Key → A Strange Door, The Lost → Missing Poster.

  Example with an empty save — Spirit Sword: Blue Womb → A Secret Exit → Isaac's Awakening (defeat Mother) → Spirit Sword (challenge #39).

## 5. Build and deploy

### npm in this project

- `npm install` reads `package.json` and downloads the libraries (React, Vite, TypeScript, Vitest…) into `node_modules/` (git-ignored).
- `npm run <name>` runs a shortcut from the `scripts` section of `package.json`:

  ```json
  "dev":    "vite --host",
  "test":   "vitest run",
  "build":  "tsc --noEmit && vite build",
  "deploy": "npm run build && npx wrangler pages deploy dist --project-name isaac-route-planner"
  ```

- `npx <tool>` runs a tool without adding it to the project (it is downloaded to a cache if needed), as with `wrangler`.

### What `npm run deploy` does

1. `tsc --noEmit` — TypeScript type-checks the whole code base. Any error stops the deploy.
2. `vite build` — bundles and minifies `src/` into a few static files in `dist/` (`index.html`, one CSS file, the main JS bundle and the wiki data chunk).
3. `wrangler pages deploy dist` — Wrangler, Cloudflare's CLI:
   - authenticates against the Cloudflare API over HTTPS (interactive OAuth login, or a scoped API token in `CLOUDFLARE_API_TOKEN` plus `CLOUDFLARE_ACCOUNT_ID`; neither is stored in the repository);
   - uploads only the files in `dist/` that changed;
   - creates a new deployment with its own preview URL (`<hash>.isaac-route-planner.pages.dev`) and promotes it to production (`isaac-route-planner.pages.dev`).

Only the compiled files in `dist/` are uploaded — the same files every visitor downloads. Source code, git history, test saves, `.cache/` and `node_modules/` never leave the developer's machine.

The site can also be served with Docker (`docker compose up --build`): a Node stage builds `dist/` and an nginx stage serves it (`nginx.conf`).

## 6. Robustness notes

- The stored snapshot is validated structurally (`parseStoredSnapshot`) before use; invalid data is ignored instead of breaking the page.
- Uploads over 5 MB are rejected before reading (real saves are ~15 KB).
- Route reward names keep `+` when matching ("…comes!" and "…comes+!" are different achievements); compound rewards ("A + B") must match every part or have an explicit alias.

## 7. Known limitations

Tracked in `.agents/status.md`.
