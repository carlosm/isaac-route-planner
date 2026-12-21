# Status

Last updated: 2026-12-21

## Done
- Save reader for Repentance and Repentance+ (version read from the file header), `ProgressSnapshot` (schema v2, validated when read back from storage), save format documented in `docs/save-format.md`.
- Game data: 641 achievement names (including the 4 Repentance+ ones), 732 item ids, character unlock achievements.
- Route: "The Road to Dead God" infographic by u/imivani (274 steps, Repentance) transcribed in `docs/sources/` and turned into `src/data/route.json` by `npm run build:route`. Every reward is linked to its achievement except "The Forgotten Quest" (not an achievement). Repentance+ adds a panel with achievements 638–641. The author has been informed.
- Route engine: steps done / partly done / pending / blocked, next steps, "while you play" goals, manual ticks, Normal-vs-Hard boss marks.
- Wiki data (CC BY-SA 4.0): items, trinkets, cards, runes, soul stones, achievement requirements and challenge links in `src/data/wiki/wiki.json`, shipped as a separate chunk.
- Unlock chains: for any item/trinket/card, the ordered list of what is still missing with the current save (challenge availability, bosses and area access, characters, tainted unlocks, a few hand-written milestones).
- UI: upload (drop anywhere on the dashboard), stats, route, "while you play", tips, marks grid (letters + accessible labels, sticky names), search combobox with unlock chains, hover cards for every reward (viewport-clamped, tap/Escape), English/Spanish.
- Licensing: MIT `LICENSE`, `THIRD_PARTY_LICENSES.md`, wiki data under CC BY-SA 4.0 with attribution.
- Deployment: Cloudflare Pages (direct upload with a scoped API token); Docker (nginx with security headers and gzip).
- Pre-publication review (2026-12-14) applied: data fixes (Cube of Meat, step 48, Godhead text), complete unlock chains, robustness (stored snapshot validation, upload size limit, retryable wiki load, "Forget this save" clears ticks, `<3`/`'M` search), accessibility (WCAG AA contrast, labels, keyboard search), nginx headers.
- `docs/how-it-works.md`: walkthrough of the code, data formats, build and deploy.
- Hover cards: wiki link (cards stay open while moving into them), kinds for non-object unlocks (pickup, golden trinkets, area, challenge, run feature, starting item).
- Fresh-game mode: plan without a save (`emptySnapshot`); ticked steps count as unlocked (`unlockedByTicks`), so they unblock characters and update side goals and unlock chains.
- "What is missing" section: item grid like the in-game collection page ("?" = never picked up), challenge list (done / available / locked + reward), achievement list with filter.
- Footer link to the source code on GitHub (English and Spanish).
- Tests: parser, stored-snapshot validation, data, route engine, unlock chains, fresh-game mode (63 tests).

## In progress
- Nothing half-done.

## Known issues / ideas
- Hover cards only describe the first achievement of compound rewards ("Harbingers + Cube of Meat").
- Two items share the "Broken Shovel" wiki page; hover/search show one of them.
- The route JSON (~135 KB) is in the main bundle even on the upload screen; the dashboard could be lazy-loaded.
- Search results could link to the route step ("Route step 99") and scroll to it.
- Sprites: not included (copyright). Option: read them from the user's own game install.
- Docker image not tested yet.
- Bestiary: chunk 11 of the save is not decoded yet, so the "What is missing" section cannot list missing bestiary entries.

## Next steps
1. Before publishing on GitHub: squash the history into one root commit with a noreply author email (old commits and author metadata contain personal data).
2. Export/import of progress (snapshot + ticks) as a JSON file.
3. Beta with saves from other players.
4. Optional: anonymous opt-in statistics, sync code (see `docs/plan.md`).
