# ASHLEYMC

Ashley's art site, with a pixel house and garden you can play in.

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

It appears on the Home and Work pages, gets its own page, and is hung in the house. The pixel version is made automatically. `year`, `medium`, `size`, `order` and `featured` are optional.

To remove a piece, delete both files. All 12 current pieces are stand-ins from the Cleveland Museum of Art's public-domain collection and have a `standIn` block. Delete them once the real work is in.

## Change the words

`src/site.json` holds the name, bio, email, Instagram handle, exhibitions and series. Each series is a section on the site. Its `wall` can be `indigo`, `butter`, `pink` or `green`.

An exhibition looks like `{ "year": "2026", "title": "Show name", "place": "Gallery, City" }`.

Set `hiddenFromSearch` to `false` when the site is ready for Google.

## Run it

```sh
npm install
npm run dev
```

Pushing to the default branch publishes the site through GitHub Pages. For a custom domain, set it under Settings, Pages, then set `SITE_URL` to the domain and `SITE_BASE` to `/` in `.github/workflows/deploy.yml`.

## Fonts

Belleza, Albert Sans and Pixelify Sans, all under the SIL Open Font License.
