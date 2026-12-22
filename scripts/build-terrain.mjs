#!/usr/bin/env node
/**
 * The mountains on the home page. Reads the Copernicus GLO-30 elevation model
 * (30 m, sea and lakes already flattened), samples a square around each place
 * below, and writes
 *   public/terrain/<id>.dat     heights in 4096 steps, stored as gzipped differences
 *                               (read by src/scripts/terrain.ts)
 *   src/data/terrain.json       size and range of each square
 * Run it only when a place is added or moved:  npm run terrain
 * Credit to print next to the picture: Copernicus GLO-30, DLR / Airbus / ESA.
 */
import { gzipSync } from 'node:zlib';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const N = 320; // samples along each side
const CACHE = 'node_modules/.cache/dem';
const PLACES = [
  { id: 'fogo', lon: -24.36, lat: 14.935, km: 32 },
  { id: 'kalsoy', lon: -6.775, lat: 62.31, km: 19 },
  { id: 'table-mountain', lon: 18.405, lat: -33.963, km: 14 },
  { id: 'longyearbyen', lon: 15.55, lat: 78.2, km: 19 },
  { id: 'wageningen', lon: 5.6645, lat: 51.9692, km: 14 }
];

const tiles = new Map();
function tile(lat, lon) {
  const name = `${lat < 0 ? 'S' : 'N'}${String(Math.abs(lat)).padStart(2, '0')}_00_${lon < 0 ? 'W' : 'E'}${String(Math.abs(lon)).padStart(3, '0')}_00`.replace(/_00$/, '');
  if (!tiles.has(name)) {
    tiles.set(name, (async () => {
      const file = `${CACHE}/${name}.tif`;
      const have = await access(file).then(() => true, () => false);
      if (!have) {
        const full = `Copernicus_DSM_COG_10_${name}_00_DEM`;
        const r = await fetch(`https://copernicus-dem-30m.s3.amazonaws.com/${full}/${full}.tif`);
        if (!r.ok) throw new Error(`${name}: ${r.status}`);
        await writeFile(file, Buffer.from(await r.arrayBuffer()));
      }
      const { data, info } = await sharp(await readFile(file), { limitInputPixels: false }).toColourspace('b-w').raw({ depth: 'float' }).toBuffer({ resolveWithObject: true });
      return { h: new Float32Array(data.buffer, data.byteOffset, data.byteLength / 4), w: info.width, rows: info.height, c: info.channels };
    })());
  }
  return tiles.get(name);
}
const rad = Math.PI / 180;
async function sample(lon, lat) {
  const lo = Math.floor(lon), la = Math.floor(lat);
  const t = await tile(la, lo);
  const px = (lon - lo) * t.w, py = (la + 1 - lat) * t.rows;
  const x0 = Math.min(t.w - 1, Math.floor(px)), y0 = Math.min(t.rows - 1, Math.floor(py)), x1 = Math.min(t.w - 1, x0 + 1), y1 = Math.min(t.rows - 1, y0 + 1), fx = px - x0, fy = py - y0;
  const at = (x, y) => t.h[(y * t.w + x) * t.c];
  return (at(x0, y0) * (1 - fx) + at(x1, y0) * fx) * (1 - fy) + (at(x0, y1) * (1 - fx) + at(x1, y1) * fx) * fy;
}

await mkdir('public/terrain', { recursive: true });
await mkdir(CACHE, { recursive: true });
const meta = {};
for (const p of PLACES) {
  let h = new Float32Array(N * N);
  const half = p.km / 2, kmLat = 111.2, kmLon = 111.32 * Math.cos(p.lat * rad);
  for (let j = 0; j < N; j++) {
    const lat = p.lat + ((0.5 - (j + 0.5) / N) * 2 * half) / kmLat;
    await Promise.all(Array.from({ length: N }, async (_, i) => {
      const lon = p.lon + (((i + 0.5) / N - 0.5) * 2 * half) / kmLon;
      h[j * N + i] = await sample(lon, lat);
    }));
  }
  // The sea floor is not what this is about: everything below the sea is the sea.
  h = h.map((v) => Math.max(0, v));
  // One light pass: a surface model has every roof and tree in it.
  const s = new Float32Array(h.length);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let sum = 0, w = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const y = j + dj, x = i + di;
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      const k = (di ? 1 : 2) * (dj ? 1 : 2);
      sum += h[y * N + x] * k; w += k;
    }
    s[j * N + i] = h[j * N + i] <= 0 ? 0 : sum / w;
  }
  const max = Math.max(...s);
  const q = Array.from(s, (v) => Math.round((v / max) * 4095));
  // Each height is written as its difference from what its neighbours suggest, the
  // small bytes first and the large bytes after them: slopes compress well that way.
  const lo = Buffer.alloc(N * N), hi = Buffer.alloc(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, left = i ? q[k - 1] : 0, up = j ? q[k - N] : 0, diag = i && j ? q[k - N - 1] : 0;
    const guess = i && j ? left + up - diag : left || up;
    const d = q[k] - guess, z = d >= 0 ? d * 2 : -d * 2 - 1;
    lo[k] = z & 255; hi[k] = z >> 8;
  }
  const packed = gzipSync(Buffer.concat([lo, hi]), { level: 9 });
  await writeFile(`public/terrain/${p.id}.dat`, packed);
  meta[p.id] = { km: p.km, max: Math.round(max * 10) / 10, lon: p.lon, lat: p.lat };
  console.log(p.id, 'max', max.toFixed(1), Math.round(packed.length / 1024) + ' KB', 'sea', (s.filter((v) => v <= 0).length / s.length * 100).toFixed(0) + '%');
}
await writeFile('src/data/terrain.json', JSON.stringify({ size: N, places: meta }, null, 2) + '\n');
