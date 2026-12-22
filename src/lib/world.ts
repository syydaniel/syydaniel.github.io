// Points on a small world map, drawn as SVG while the site is being built.
// Equal Earth projection: areas keep their true proportions.
import { feature } from 'topojson-client';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const A = [1.340264, -0.081106, 0.000893, 0.003796], M = Math.sqrt(3) / 2;
export const W = 1000, H = 420, NORTH = 78, SOUTH = -56;
const raw = (lon: number, lat: number) => {
  const l = (lon * Math.PI) / 180, th = Math.asin(M * Math.sin((lat * Math.PI) / 180)), t2 = th * th, t6 = t2 ** 3;
  return [(l * Math.cos(th)) / (M * (A[0] + 3 * A[1] * t2 + t6 * (7 * A[2] + 9 * A[3] * t2))), th * (A[0] + A[1] * t2 + t6 * (A[2] + A[3] * t2))];
};
const K = W / (raw(180, 0)[0] * 2), TOP = raw(0, NORTH)[1];
export const HEIGHT = Math.round((TOP - raw(0, SOUTH)[1]) * K);
export const place = (lon: number, lat: number): [number, number] => { const [x, y] = raw(lon, lat); return [+(W / 2 + x * K).toFixed(1), +((TOP - y) * K).toFixed(1)]; };
const topo = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('world-atlas/land-110m.json'), 'utf8'));
const land = feature(topo, topo.objects.land) as unknown as { features?: { geometry: any }[]; geometry?: any };
const polys: number[][][][] = (land.features ? land.features.map((f) => f.geometry) : [land.geometry]).flatMap((g: any) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates));
export const coast = polys.filter((p) => p[0].some(([, lat]) => lat > SOUTH)).map((p) => p.map((ring) => 'M' + ring.map(([lon, lat]) => place(lon, Math.max(SOUTH, Math.min(NORTH, lat))).join(' ')).join('L') + 'Z').join('')).join('');
