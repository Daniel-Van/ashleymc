# ASHLEYMC

Ashley's art site, with a pixel house and garden you can play in.

## Edit it from the browser

Once the server below is running, `/admin` on its address is a page for adding, changing and deleting paintings, words and exhibitions, and for taking down visitor drawings. Pressing Publish saves the changes here as one commit, and the site rebuilds in a few minutes.

The steps below do the same thing by hand.

## Add a piece

1. Put the image in `src/content/works/`, for example `blue-hour.jpg`. About 2000 px on the long side is plenty.
2. Next to it, add `blue-hour.md`:

```md
---
title: "Blue hour"
image: ./blue-hour.jpg
alt: "What the picture shows, for people who can't see it"
series: faces
order: 1
featured: true
year: "2026"
medium: "Gouache on paper"
size: "30 × 40 cm"
---

Anything you want to say about it.
```

It appears on the Home and Work pages, gets its own page, and is hung in the house. The house adds rooms by itself as pieces are added, up to 200 pieces. The pixel version is made automatically. `year`, `medium`, `size`, `order` and `featured` are optional.

To remove a piece, delete both files. All 12 current pieces are stand-ins from the Cleveland Museum of Art's public-domain collection and have a `standIn` block. Delete them once the real work is in.

## Change the words

`src/site.json` holds the name, bio, email, Instagram handle, exhibitions, series, and the main buttons and headings under `words`. Each series is a section on the site. Its `wall` can be `indigo`, `butter`, `pink` or `green`.

An exhibition looks like `{ "year": "2026", "title": "Show name", "place": "Gallery, City" }`.

Set `hiddenFromSearch` to `false` when the site is ready for Google.

## Run it

```sh
npm install
npm run dev
```

Every push runs the types, unit tests, crowd simulation, 400 live connections to the shared house, a security scan, and the browser tests on desktop, Safari and phone. On the default branch, if all of that passes, the same build goes to GitHub Pages and the live site is checked. If that check fails, the last good version is put back.

`npm test` runs the tests here. The first time, run `npx playwright install chromium webkit` and `npm ci` in `server/`.

For a custom domain, set it under Settings, Pages, then set `SITE_URL` to the domain and `SITE_BASE` to `/` in `.github/workflows/deploy.yml`.

## The shared house

`server/` is a small Cloudflare Worker that lets everyone in the house see each other, share one garden and hang drawings for others to see. It also runs the editing page. Each house holds 40 people. When it fills, two more open, then four, then eight, up to `FLOORS` in `server/wrangler.jsonc` (8 floors is 255 houses, about 10,000 people). Raising it raises the most the server can cost. While `liveHouse` in `src/site.json` is empty, or the server can't be reached, each visitor plays alone with their own garden.

To try it, run these in two terminals and open two windows:

```sh
cd server && npm install && npm run dev
PUBLIC_LIVE_HOUSE=ws://localhost:8787/house npm run dev
```

To turn it on:

1. In `server/`, run `npx wrangler login`, then `npm run deploy`.
2. Set `liveHouse` to the address it prints, as `wss://…/house`, and publish the site.

3. For the editing page, make a fine-grained GitHub token for this repository only, with Contents set to read and write and Actions set to read. Then run `npx wrangler secret put GITHUB_TOKEN` and `npx wrangler secret put ADMIN_PASSWORD`. Use a long password. Changing it signs everyone out.

The free plan covers normal days. For a busy show, switch the Cloudflare account to Workers Paid for that month.

A new site address must be added to `ORIGINS` in `server/wrangler.jsonc`.

## Fonts

Belleza, Albert Sans and Mali, all under the SIL Open Font License.
