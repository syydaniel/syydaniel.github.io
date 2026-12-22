# syydaniel.github.io

Personal site of Yiyang Shen (Daniel, 沈亦旸): research, photographs, videos, and a map of where I've been.

**Live**: https://syydaniel.github.io

## Develop

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # reads photos/, writes dist/
npm run preview   # serves dist/
```

Built with [Astro 5](https://astro.build) and plain CSS. [MapLibre](https://maplibre.org) loads only on
`/places/`, [three.js](https://threejs.org) only on `/gallery/`. There are no other libraries in the browser.

## Pages

| Address | What is there | Text and data |
| --- | --- | --- |
| `/` | Terrain, seven photographs, the thesis, latest videos and note | `src/pages/[...lang]/index.astro`, `src/data/terrain.json` |
| `/research/` | The thesis and earlier projects | `src/data/research.ts`, `src/data/thesis-sites.json` |
| `/photography/` | Every photograph, by trip | `src/data/trips.ts`, `src/data/photo-captions.ts`, `photos/` |
| `/films/` | Every video on Bilibili | `src/data/films.ts`, `src/data/film-titles.ts` |
| `/places/` | GPS tracks as columns on a map | `src/data/travel.generated.json`, `public/travel.json` |
| `/notes/` | Short versions of LinkedIn posts | `src/data/notes.ts` |
| `/about/` | Studies, cameras, contact, two games | `src/data/profile.ts` |
| `/gallery/` | Twelve photographs in a 3D room | `src/data/gallery.ts` |
| `/nya-translator/` | The cat language | see that page's own files |

Each page exists twice, in English at the address above and in Chinese under `/zh/`. Both come from the same
file in `src/pages/[...lang]/`; the two texts sit next to each other as `t('English', '中文')` and are written
separately, not translated. The third language, 喵, rewrites the English page in the browser.

Addresses from the old one-page site (`/#films`, `/#places` and so on) are sent on to the right page by a few
lines in `src/layouts/Base.astro`.

## Photographs

Put a file in `photos/<folder>/` and a `<name>.meta.json` beside it; see [photos/README.md](photos/README.md).
`npm run build` makes three WebP sizes in `public/photos/` and writes `src/data/photos.generated.json`. Nothing
else from the file is copied: no GPS, no serial number. Chinese captions go in `src/data/photo-captions.ts`.

Rows of photographs are worked out at build time (`src/lib/rows.ts`) for three widths, so every row is full and
nothing moves while the page loads.

## Videos

`scripts/fetch-bilibili.mjs` reads the Bilibili space and writes `src/data/bilibili.generated.json`.
`.github/workflows/sync-bilibili.yml` runs it every morning, so a new video appears by itself with its Chinese
title. Add an English title and a kind in `src/data/film-titles.ts`.

## Places

```bash
npm run travel -- path/to/backUpData-all.gpx
```

`scripts/build-travel.mjs` snaps every point to a square of about 10 km, drops fixes made in the air and tiny
isolated groups, and looks up countries and cities in Natural Earth. Only the squares are committed; `*.gpx` is
gitignored. Countries only flown over go in `EXCLUDE_COUNTRIES` at the top of the script.

## Terrain

The five places on the front page are real heights, cut out and reduced by `npm run terrain`
(`scripts/build-terrain.mjs`) and drawn with WebGL in `src/scripts/terrain.ts`. With reduced motion switched on
it is one still picture.

## Fonts

Fraunces, Instrument Sans and Noto Serif SC, served from here. `npm run fonts` fetches them. The Chinese
headings use a file with only the characters that occur in them; after changing a Chinese heading or caption run

```bash
npm run build && npm run fonts:zh
```

## Colours

All colours are in `src/styles/theme.css`, each as a light and a dark value. `node scripts/check-contrast.mjs`
checks text against its background in both.

## Deploy

`.github/workflows/deploy.yml` builds and publishes on every push to `main`.

`src/content/blog/` holds old journal posts that are not published. `notify-social.yml` announces new files
there on Bluesky if its secrets are set, so leave that folder alone unless you mean to post.
