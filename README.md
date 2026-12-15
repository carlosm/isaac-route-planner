# Isaac Route Planner

Upload your *The Binding of Isaac: Repentance / Repentance+* save file to see exactly what is left to 100% the game, and get the best step-by-step route to finish it.

- **Private by design**: the save file is read in your browser and never uploaded anywhere. Read-only: it never modifies your save. The hosted site counts visits with Cloudflare Web Analytics (no cookies, no personal data); your save is never part of it.
- Works with **Repentance** and **Repentance+** saves (the version is read from the file).
- Follows the 274-step route of the *The Road to Dead God* infographic: it ticks off what your save already has, shows your next steps, skips characters you have not unlocked yet and lets you tick steps by hand between uploads.
- **Search** any item, trinket, card, rune or soul stone and see how to unlock it with *your* save, in order (e.g. unlock the character → open the area → complete the challenge → the item).
- Hover any reward to see its description, what kind of unlock it is and a link to the wiki.
- **What is missing**: an item grid like the in-game collection page ("?" for items never picked up), plus challenges and achievements left.
- **No save at hand?** Start from a fresh game and follow the whole route, ticking steps as you go.
- English and Spanish UI.

> Work in progress.

How it works under the hood (save parsing, route engine, data formats, deploy): [`docs/how-it-works.md`](docs/how-it-works.md).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test
npm run build      # static site in dist/
npm run inspect -- path/to/rep+persistentgamedata1.dat   # summary + next steps in the terminal
```

With Docker:

```bash
docker compose up --build   # http://localhost:8080
```

### Data generation

`src/data/route.json` and `src/data/wiki/wiki.json` are generated and committed:

```bash
npm run build:route   # from docs/sources/road-to-dead-god.txt
npm run fetch:wiki    # downloads the wiki tables once into .cache/wiki (only to refresh the data)
npm run build:wiki    # cleans them into src/data/wiki/wiki.json
```

## Deploy

The build is a static site. On Cloudflare Pages: `npm run deploy` (runs `wrangler pages deploy dist --project-name isaac-route-planner`; it needs a Cloudflare login or a scoped API token in `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`), or connect the repository in the Cloudflare dashboard with build command `npm run build` and output directory `dist`.

Visit statistics: enable **Web Analytics** in the Pages project (Metrics tab) and redeploy; Cloudflare injects its beacon script. The Content-Security-Policy in `public/_headers` (and `nginx.conf`) already allows `static.cloudflareinsights.com` (script) and `cloudflareinsights.com` (beacon); without those two origins the browser blocks it and no visits are counted.

## Licence

The code is under the [MIT licence](LICENSE). Some data is under other terms — see [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md):
the wiki data is CC BY-SA 4.0 and the route texts belong to the infographic's author.

## Credits
- Route: *The Road to Dead God* infographic by [u/imivani](https://www.reddit.com/user/imivani/), [shared on r/bindingofisaac](https://www.reddit.com/r/bindingofisaac/comments/1ykhfn2/). The step order and the route texts are transcribed (the author has been informed); the image itself is not reproduced.
- Item descriptions and unlock data: [The Binding of Isaac: Rebirth Wiki](https://bindingofisaacrebirth.wiki.gg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) (see `src/data/wiki/LICENSE.md`).
- Save format offsets and achievement/item names: [isaac-save-edit-script](https://github.com/jamesthejellyfish/isaac-save-edit-script) (MIT). See `docs/save-format.md`.

Fan project, not affiliated with Nicalis or Edmund McMillen. No game assets are included.
