# Decisions

Format: date — decision — reason.

- 2026-12-14 — 100% static site; the save is read in the browser — privacy (the file never leaves the user's computer), free hosting even with heavy traffic, no server to maintain.
- 2026-12-14 — Vite + TypeScript + React, Vitest, Node LTS — standard and easy to fork; TypeScript helps a lot when reading binary data.
- 2026-12-14 — Route engine with fixed rules, no AI — same result every time, zero cost, nothing made up.
- 2026-12-14 — Versioned `ProgressSnapshot` as the central data (never the raw file) — used for browser storage, export and, later, opt-in statistics or sync without changing the architecture.
- 2026-12-14 — Production on Cloudflare Pages; Docker (nginx) only for local/self-hosting — free and unlimited static traffic; adding Workers + D1 later does not require a migration.
- 2026-12-14 — Future statistics: anonymous, opt-in upload of the snapshot, no accounts or passwords — covers the need (usage and aggregate data) with minimal complexity and privacy risk.
- 2026-12-14 — Chunk-based parser (type + entry count) instead of fixed offsets — supports both Repentance and Repentance+ (different sizes). The chunk "size" field is unreliable.
- 2026-12-14 — Mark offsets from isaac-save-edit-script (MIT), Greed before Hush — matches real saves. Values 2 and 3 both mean Hard.
- 2026-12-14 — Real saves only in `tests/fixtures/private/` (git-ignored) — personal data in a public repository.
- 2026-12-14 — Route order from the "The Road to Dead God" infographic (transcribed in `docs/sources/`) — a proven, complete route; the save only says which steps are done. A step is done when all its achievements are unlocked.
- 2026-12-14 — The site does not reproduce the infographic image or design; it uses the transcribed step order and route texts with credit, and the author (u/imivani) has been informed — it is someone else's work.
- 2026-12-14 — `route.json` is generated from the transcript and the generator fails if a reward does not match an achievement — the transcript stays the source and naming errors show up immediately. Aliases checked against the wiki (e.g. Dr. Fetus = "A Fetus in a Jar", Mega Blast = "Mega", The Void = "New Area").
- 2026-12-14 — Steps of a locked character are skipped in "next steps" and flagged — this is what the infographic itself says to do.
- 2026-12-14 — Repentance+ uses the same route plus a panel for achievements 638–641 — the infographic is for Repentance and the wiki confirms Dead God in Repentance+ requires those 4.
- 2026-12-14 — "While you play" goals shown together under "next steps" (not per section as in the infographic); tips stay inside each section — with sections collapsed, side goals were hidden; tips are section-specific.
- 2026-12-14 — Item descriptions and unlock links from the Isaac wiki (CC BY-SA 4.0) via its Cargo API, fetched once by a person with `npm run fetch:wiki` — the wiki's `robots.txt` disallows AI agents; structured tables avoid scraping pages; the generated data keeps the CC BY-SA licence and attribution. No sprites.
- 2026-12-14 — Wiki data shipped as a separate chunk of the site, loaded once a save is shown — keeps the upload page small; the app never contacts the wiki at runtime.
- 2026-12-14 — Unlock chains combine wiki challenge links, wiki requirement text ("Defeat X as Y") and a small area-access table — enough to explain prerequisites in order without hand-writing 641 rules.
- 2026-12-14 — Everything in the repository in English and without machine-specific details — it is a public repository; local notes go in `.agents/local.md` (git-ignored).
- 2026-12-14 — Code under MIT ("Isaac Route Planner contributors"); third-party material listed in `THIRD_PARTY_LICENSES.md` — open source without putting a personal name in the licence; MIT requires keeping the isaac-save-edit-script notice.
- 2026-12-14 — Unlock chains parse bosses and characters anywhere in the requirement text, plus a short list of hand-written milestones — the first version only understood "Defeat X as Y" and missed most progression steps.
- 2026-12-14 — Hover cards are positioned with JS against the viewport and open on hover, focus or tap — CSS-only cards overflowed the screen and did not work on touch devices.
- 2026-12-14 — Dark-mode accent split into a lighter text colour and a darker fill colour — a single colour could not pass WCAG AA both as text and as a button background.
- 2026-12-14 — No game sprites (copyrighted, not covered by the wiki's CC BY-SA). A possible later option is reading them from the user's own game install, like the save.
- 2026-12-14 — Visit statistics with Cloudflare Web Analytics; the CSP allows only its script (`static.cloudflareinsights.com`) and beacon (`cloudflareinsights.com`) origins, and the privacy note says visits are counted — free on Pages, no cookies and no personal data (no consent banner), and the save file still never leaves the browser.
- 2026-12-14 — Referrer-Policy `strict-origin` instead of `no-referrer` — Web Analytics rejects beacons without a Referer (CORS error); `strict-origin` sends only the site's origin, never the path, and external links keep `rel="noreferrer"`.
