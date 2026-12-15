# Plan: Isaac Route Planner

A web app that reads a *The Binding of Isaac* save (Repentance / Repentance+) and gives a step-by-step route to Dead God, with checkboxes to tick progress and the option to upload the save again.

## Principles
- **100% static**: the save is parsed in the browser and never leaves the user's computer. Free hosting even with heavy traffic.
- **Fixed-rule engines** (no AI): same result every time, zero cost, nothing made up.
- **`ProgressSnapshot`** (versioned JSON summary, never the original file) is the central data: stored in the browser, exportable and, in the future, what would be sent (opt-in) for statistics or sync.

## Architecture
```
Browser
  [save .dat] → parser (src/parser) → ProgressSnapshot ─┐
  game data + route (src/data) ──────→ route engine ───┼→ React UI (src/ui)
  wiki data (lazy) ──────────────────→ unlock chains ──┤
  localStorage (snapshot, ticks, language) ────────────┘
Served as static files: Cloudflare Pages (production) · Docker + nginx (local / self-hosted)
```
Stack: Vite + TypeScript + React · Vitest · Node LTS.

## Phases
| Phase | Content | Status |
|---|---|---|
| 0. Format and data | Save format; achievement and item names; route transcribed and turned into `src/data/route.json` with each reward linked to its achievement | Done |
| 1. Parser + tests | Chunk-based reading, marks, snapshot, Repentance and Repentance+, tests with synthetic and real saves | Done |
| 2. Route engine | Done / partly done / pending / blocked steps, next steps, side goals | Done |
| 3. UI | Upload, stats, route with ticks, "while you play", tips, marks grid | Done |
| 4. Wiki data | Item/trinket/card descriptions (hover cards), search with unlock chains | Done |
| 5. Persistence + i18n | localStorage of snapshot, ticks and language; English/Spanish (done); export/import | In progress |
| 6. Docker + publishing | Dockerfile, compose, `_headers`, Cloudflare Pages | Done |
| 7. Beta | Saves from other players, polish | Pending |
| 8. (Optional) Anonymous statistics | Pages Functions + D1, opt-in checkbox, no IP and no accounts | Future |
| 9. (Optional) Sync | Sync code or sign in with Steam | Future |

## How the route works
- Order: the "The Road to Dead God" infographic by u/imivani (Repentance, 274 steps), transcribed in `docs/sources/road-to-dead-god.txt`.
- `npm run build:route` generates `src/data/route.json`: each reward is looked up by name among the achievements; rewards with a different in-game name are listed in `ALIASES` (`scripts/build-route.ts`). The script fails if a reward does not match.
- A step is done when the save has all its achievements (or the challenge, or the final achievement of a "progress" step). Steps of locked characters are skipped and flagged.
- Repentance+: a panel with the 4 new achievements (638–641), which Dead God also requires. The version comes from the save header.

## How unlock chains work
- Wiki data (`npm run fetch:wiki` + `npm run build:wiki`): what unlocks each item/trinket/card, each achievement's requirement text, and each challenge's "unlocked by" / "unlocks" achievements.
- Prerequisites of an achievement: the challenge being available; for "Defeat X as Y", character Y unlocked and X's area open (Blue Womb, The Void, A Secret Exit, A Strange Door…); for tainted characters, the regular character + Home + Red Key. Anything already unlocked is skipped; the result is ordered so prerequisites come first.

## Publishing
- Cloudflare Pages: `npm run build`, then upload `dist/` (`wrangler pages deploy dist`), or connect a GitHub repository.
- Legal: fan project, not affiliated with Nicalis/Edmund McMillen; no game sprites; wiki data under CC BY-SA 4.0 with attribution; infographic credited to its author.
