#!/usr/bin/env node
/**
 * Reads every picture in /photos/ and writes
 *   public/photos/<folder>/<name>.webp      1600 px, what the viewer opens
 *   public/photos/<folder>/<name>.m.webp     960 px, for the grids
 *   public/photos/<folder>/<name>.s.webp     420 px, for the map and small tiles
 *   src/data/photos.generated.json           place, date, caption, real width and height
 *
 * The published copies carry no EXIF: no camera serial number, no GPS. Place and
 * camera come from the sidecar `.meta.json` next to each photo (see photos/README.md).
 */
import { mkdir, readdir, readFile, rm, writeFile, stat } from 'node:fs/promises';
import { join, extname, basename, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import exifr from 'exifr';
import sharp from 'sharp';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PHOTOS_DIR = join(ROOT, 'photos');
const PUBLIC_DIR = join(ROOT, 'public');
const OUTPUT = join(ROOT, 'src', 'data', 'photos.generated.json');

const SUPPORTED = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function walk(dir, out = []) {
  if (!(await exists(dir))) return out;
  const entries = await readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name.startsWith('_') || e.name.startsWith('.')) continue;
      await walk(full, out);
    } else if (SUPPORTED.has(extname(e.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

// One picture in three sizes. A copy newer than its original is left alone.
const SIZES = [['', 1600, 82], ['.m', 960, 78], ['.s', 420, 74]];
async function publish(file, base) {
  await mkdir(join(base, '..'), { recursive: true });
  const made = (await stat(file)).mtimeMs;
  for (const [tag, width, quality] of SIZES) {
    const out = `${base}${tag}.webp`;
    if ((await exists(out)) && (await stat(out)).mtimeMs >= made) continue;
    await sharp(file).rotate().resize({ width, height: width, fit: 'inside', withoutEnlargement: true }).webp({ quality }).toFile(out);
  }
  const m = await sharp(`${base}.webp`).metadata();
  // The colour the frame shows before the picture arrives.
  const { data } = await sharp(`${base}.s.webp`).resize(1, 1).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: m.width, height: m.height, tone: '#' + [...data].slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('') };
}

async function readSidecar(photoPath) {
  const sidecar = photoPath.replace(extname(photoPath), '.meta.json');
  if (!(await exists(sidecar))) return null;
  try {
    return JSON.parse(await readFile(sidecar, 'utf8'));
  } catch (e) {
    console.warn(`⚠️  failed to parse ${sidecar}: ${e.message}`);
    return null;
  }
}

function slugify(p) {
  return basename(p, extname(p)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function main() {
  const photosDirExists = await exists(PHOTOS_DIR);
  if (!photosDirExists) {
    console.log('📷 /photos/ does not exist yet — skipping manifest (site will use seed).');
    await writeFile(OUTPUT, JSON.stringify([], null, 2));
    return;
  }

  const files = await walk(PHOTOS_DIR);
  if (files.length === 0) {
    console.log('📷 /photos/ is empty — skipping manifest (site will use seed).');
    await writeFile(OUTPUT, JSON.stringify([], null, 2));
    return;
  }

  const publicPhotos = join(PUBLIC_DIR, 'photos');
  const manifest = [];
  const keep = new Set();
  const one = async (file) => {
    const rel = relative(PHOTOS_DIR, file);
    const sidecar = await readSidecar(file);
    let exif = {};
    try {
      exif = (await exifr.parse(file, { gps: true, tiff: true, exif: true })) || {};
    } catch {}

    const coords =
      sidecar?.location?.coords ??
      (typeof exif.longitude === 'number' && typeof exif.latitude === 'number'
        ? [exif.longitude, exif.latitude]
        : null);

    if (!coords) {
      console.warn(`⚠️  ${rel} has no GPS EXIF and no .meta.json — skipping. Add a sidecar to include it.`);
      return;
    }

    const takenAt =
      sidecar?.takenAt ??
      (exif.DateTimeOriginal instanceof Date
        ? exif.DateTimeOriginal.toISOString()
        : exif.CreateDate instanceof Date
        ? exif.CreateDate.toISOString()
        : ''); // a photo without a date sorts last and shows none

    const stem = rel.slice(0, -extname(rel).length);
    const size = await publish(file, join(publicPhotos, stem));
    SIZES.forEach(([tag]) => keep.add(join(publicPhotos, `${stem}${tag}.webp`)));
    const url = '/photos/' + stem.split('\\').join('/');
    const photo = {
      id: sidecar?.id ?? slugify(rel.replace(/[\\/]/g, '-')),
      src: `${url}.webp`,
      mid: `${url}.m.webp`,
      thumb: `${url}.s.webp`,
      ...size,
      takenAt,
      location: {
        name: sidecar?.location?.name ?? 'Unknown location',
        country: sidecar?.location?.country ?? 'Unknown',
        coords
      },
      caption: sidecar?.caption,
      camera: sidecar?.camera ?? (exif.Make ? `${exif.Make} ${exif.Model ?? ''}`.trim() : undefined),
      tags: sidecar?.tags ?? [],
      exposure:
        sidecar?.exposure ??
        (exif.FNumber || exif.ExposureTime || exif.ISO
          ? [
              exif.FocalLength ? `${exif.FocalLength}mm` : null,
              exif.FNumber ? `f/${exif.FNumber}` : null,
              exif.ExposureTime ? `${exif.ExposureTime >= 1 ? exif.ExposureTime : `1/${Math.round(1 / exif.ExposureTime)}`}s` : null,
              exif.ISO ? `ISO${exif.ISO}` : null
            ]
              .filter(Boolean)
              .join(' · ')
          : undefined)
    };

    manifest.push(photo);
  };
  // A few at a time: resizing is most of the work.
  const queue = [...files];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.shift()); }));

  // public/photos is generated: anything in it that no longer has an original goes.
  if (await exists(publicPhotos)) {
    for (const e of await readdir(publicPhotos, { recursive: true, withFileTypes: true })) {
      const full = join(e.parentPath ?? e.path, e.name);
      if (e.isFile() && !keep.has(full)) await rm(full, { force: true });
    }
  }

  // Sort newest first
  manifest.sort((a, b) => (a.takenAt < b.takenAt ? 1 : -1));

  await writeFile(OUTPUT, JSON.stringify(manifest, null, 2));
  console.log(`✅ Wrote ${manifest.length} photos → ${relative(ROOT, OUTPUT)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
