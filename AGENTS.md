# AGENTS.md — Isaac Route Planner

Instructions for AI agents (Claude Code and others) working in this repository. Keep it short and current.

## What this project is
A static web app that reads a *The Binding of Isaac: Repentance / Repentance+* save file in the browser and recommends a step-by-step route to 100% (Dead God). Public, open-source project. Full plan: `docs/plan.md`.

## Layout
- `src/parser/` — save reader (`save.ts`) and the `ProgressSnapshot` summary (`progress.ts`). Read-only.
- `src/data/` — characters, marks, game data (`game/*.json`), the route (`route.json`) and wiki data (`wiki/wiki.json`).
  - `route.json` is **generated**: edit `docs/sources/road-to-dead-god.txt` or `scripts/build-route.ts`, then run `npm run build:route`.
  - `wiki/wiki.json` is **generated**: run `npm run fetch:wiki` (network, only when the data needs refreshing) and `npm run build:wiki`. It is CC BY-SA 4.0 (see `src/data/wiki/LICENSE.md`).
- `src/engine/` — route engine (which steps are done and what comes next) and unlock chains.
- `src/ui/` — React UI (texts in `i18n.ts`, English and Spanish).
- `scripts/` — data generators and `inspect-save.ts` (save summary in the terminal).
- `docs/` — plan, save format, sources. `.agents/` — status and decisions.

## How to work
- Commands: `npm run dev`, `npm test`, `npm run build`, `npm run typecheck`, `npm run inspect -- <save.dat>`, `npm run build:route`, `npm run build:wiki`, `docker compose up --build`.
- TypeScript with `erasableSyntaxOnly`: no `enum` or `namespace` (scripts run directly on Node). Import local files with their extension (`.ts`, `.tsx`).
- Any change to the parser or `markCounterIndex` needs tests, and a check against real saves in `tests/fixtures/private/` if available.
- **Everything in the repository is in English**: code, comments, tests, docs, `.agents/` files and commit messages. Only the Spanish UI strings in `src/ui/i18n.ts` are in Spanish.
- Keep the repository generic: no personal data, no machine-specific paths or setup. Agents may keep local notes in `.agents/local.md` (git-ignored).

## Limits
- **Never commit real saves**: they go in `tests/fixtures/private/` (git-ignored).
- The app must not send data anywhere without an explicit opt-in checkbox (see the future statistics phase in `docs/plan.md`).
- No game sprites or other game assets.
- Respect data sources: keep the wiki attribution (CC BY-SA 4.0) and the infographic credit; the wiki disallows AI agents in `robots.txt`, so wiki data is fetched by a person running `npm run fetch:wiki`.
- No secrets in the repository. No destructive or irreversible actions without confirmation (deleting data, `git push --force`, etc.).
- Do not commit or push without the maintainer's OK: update `.agents/status.md` and `.agents/decisions.md`, show `git status`, the diff and the proposed message, and wait.

## More context
- Decisions and why: `.agents/decisions.md`.
- Status and next steps: `.agents/status.md`.
