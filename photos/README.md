# Photos

Drop your photo files directly into this folder. They can be nested in subfolders
(e.g. `photos/lapland/`, `photos/vancouver/`).

Supported: `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`.

## Two ways to geo-tag a photo

### 1. EXIF GPS (easiest)

Most photos from phones and modern cameras already have GPS baked in. Just drop the file here.
The build script reads it automatically.

### 2. Sidecar `.meta.json` (for photos without GPS, or to override)

Next to `wageningen-canal.jpg`, create `wageningen-canal.meta.json`:

```json
{
  "location": {
    "name": "Wageningen Canal",
    "country": "Netherlands",
    "coords": [5.6645, 51.9692]
  },
  "takenAt": "2024-10-15T16:20:00Z",
  "caption": "Mist over the lowland canals.",
  "camera": "Fujifilm X-T5",
  "exposure": "35mm · f/2.8 · 1/125s · ISO400"
}
```

All fields are optional except `location.coords` (if the photo has no GPS EXIF).
**Coords are `[longitude, latitude]`** — MapLibre order, not Google Maps order.

`takenAt` is in UTC; the site shows the date in the time zone of the country. Leave it out when you are not
sure of the day.

## Rebuild

`npm run build` does this by itself. To do only this part:

```bash
npm run photos:manifest
```

It writes three WebP sizes of every photograph into `public/photos/` (420, 960 and 1600 px) and the list into
`src/data/photos.generated.json`. The WebP files carry no metadata. The files in this folder do, and this
repository is public, so take GPS positions and serial numbers out before committing.
