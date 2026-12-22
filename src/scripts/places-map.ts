// The map of where I have been. Each column stands on a 10 km square of my GPS
// tracks, taller the longer I stayed. Zoomed out, the same time is summed into
// larger squares so the columns stay wide enough to see. Closer in, small round
// photographs show where pictures were taken.
import { createAtlas } from './atlas';

export interface Spot { at: [number, number]; id: string; thumb: string; name: string; n: number }
type Cell = [number, number, number];

export async function mountPlaces(el: HTMLElement, version: string, spots: Spot[], photoPage: string) {
  const [atlas, data] = await Promise.all([
    createAtlas(el, { center: [20, 35], zoom: 1.2, minZoom: 0.6, maxZoom: 8, pitch: 42, bearing: -14, rotate: true, detail: false }),
    fetch(`/travel.json?v=${version}`).then((r) => r.json())
  ]);
  const { map, maplibregl } = atlas;
  // The page scrolls past the map; zooming takes ⌘/Ctrl + scroll, the buttons, or two fingers.
  map.scrollZoom.disable();
  el.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { if (!map.scrollZoom.isEnabled()) map.scrollZoom.enable(); } else if (map.scrollZoom.isEnabled()) map.scrollZoom.disable(); }, { capture: true, passive: true });
  if (matchMedia('(pointer: coarse)').matches) map.dragPan.disable();
  el.addEventListener('touchstart', (e) => { if (e.touches.length > 1) map.dragPan.enable(); else if (matchMedia('(pointer: coarse)').matches) map.dragPan.disable(); }, { capture: true, passive: true });

  const cells: Cell[] = data.cells;
  const squares = (list: Cell[], step: number) => {
    const top = Math.log1p(Math.max(...list.map((c) => c[2]))), h = step / 2;
    return { type: 'FeatureCollection' as const, features: list.map(([x, y, n], id) => ({ type: 'Feature' as const, id, properties: { w: Math.log1p(n) / top, c: Math.cos((y * Math.PI) / 180) }, geometry: { type: 'Polygon' as const, coordinates: [[[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h], [x - h, y - h]]] } })) };
  };
  const summed = (step: number) => {
    const sum = new Map<string, Cell>();
    for (const [x, y, n] of cells) {
      const i = Math.floor(x / step), j = Math.floor(y / step), k = `${i},${j}`, c = sum.get(k);
      if (c) c[2] += n; else sum.set(k, [i * step + step / 2, j * step + step / 2, n]);
    }
    return squares([...sum.values()], step);
  };
  const layers = [
    { id: 'coarse', data: summed(1), zoom: { maxzoom: 3.4 }, base: 260000, span: 2500000 },
    { id: 'mid', data: summed(0.25), zoom: { minzoom: 3.4, maxzoom: 5 }, base: 200000, span: 1700000 },
    { id: 'fine', data: squares(cells, 0.1), zoom: { minzoom: 5 }, base: 150000, span: 1200000 }
  ];
  type Ink = ReturnType<typeof atlas.ink>;
  const column = (ink: Ink): any => ['case', ['boolean', ['feature-state', 'hover'], false], ink.zhusha, ['interpolate', ['linear'], ['get', 'w'], 0, ink.daiqing2, 0.6, ink.daiqing, 1, ink.seal]];
  // Columns keep their height on screen: metres halve as the scale
  // doubles, and a little more than that, so a close-up is not a wall. `c` takes out
  // the stretch of the Mercator map, or Svalbard would tower over everything.
  const tall = (base: number, span: number): any => ['*', ['get', 'c'], ['+', base, ['*', ['get', 'w'], span]]];
  const height = (base: number, span: number): any => ['interpolate', ['exponential', 2], ['zoom'], 2, tall(base, span), 9, tall(base / 400, span / 400)];
  const paint = () => {
    const ink = atlas.ink();
    for (const l of layers) map.setPaintProperty(l.id, 'fill-extrusion-color', column(ink));
    map.setPaintProperty('country', 'fill-color', ink.daiqing);
    map.setPaintProperty('country-line', 'line-color', ink.daiqing);
    map.setLight({ anchor: 'viewport', color: ink.dark ? '#ffffff' : ink.paperHi, intensity: ink.dark ? 0.6 : 0.35, position: [1.4, 120, 55] });
  };

  await atlas.ready;
  map.addSource('outlines', { type: 'geojson', data: data.outlines });
  map.addLayer({ id: 'country', type: 'fill', source: 'outlines', filter: ['==', 'a3', ''], paint: { 'fill-opacity': 0.14 } }, 'graticule');
  map.addLayer({ id: 'country-line', type: 'line', source: 'outlines', filter: ['==', 'a3', ''], paint: { 'line-opacity': 0.7, 'line-width': 1.2 } });
  for (const l of layers) {
    map.addSource(l.id, { type: 'geojson', data: l.data });
    map.addLayer({ id: l.id, type: 'fill-extrusion', source: l.id, ...l.zoom, paint: { 'fill-extrusion-height': height(l.base, l.span), 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 0.9, 'fill-extrusion-vertical-gradient': true } });
  }
  paint();
  atlas.onTheme(paint);

  // The whole table: Europe and Asia across it, Vancouver at the left edge, the Cape at the front.
  const wide = el.clientWidth > 700;
  const home = (duration: number) => map.easeTo({ center: wide ? [2, 34] : [14, 36], zoom: Math.max(0.7, Math.log2(el.clientWidth / (wide ? 405 : 270))), pitch: wide ? 46 : 38, bearing: wide ? -10 : -12, duration });
  home(0);

  let lit: { source: string; id: number } | null = null;
  const dark = () => { if (lit) map.setFeatureState(lit, { hover: false }); lit = null; };
  for (const l of layers) {
    map.on('mousemove', l.id, (e) => {
      const id = e.features?.[0]?.id as number | undefined;
      if (id === undefined || (lit?.id === id && lit.source === l.id)) return;
      dark(); lit = { source: l.id, id }; map.setFeatureState(lit, { hover: true });
    });
    map.on('mouseleave', l.id, dark);
  }

  for (const s of spots) {
    const a = document.createElement('a');
    a.className = 'spot'; a.href = `${photoPage}#${s.id}`; a.setAttribute('aria-label', s.name);
    a.style.backgroundImage = `url("${s.thumb}")`;
    if (s.n > 1) a.dataset.n = String(s.n);
    new maplibregl.Marker({ element: a, anchor: 'center' }).setLngLat(s.at).addTo(map);
  }
  const near = () => el.classList.toggle('near', map.getZoom() >= 3.6);
  map.on('zoom', near); near();

  const mark = (a3: string) => { map.setFilter('country', ['==', 'a3', a3]); map.setFilter('country-line', ['==', 'a3', a3]); };
  // Frame the part of the country I was in, not all of it: Canada is wide. The outlines are
  // coarse, so a square in a fjord may lie outside every one of them; those are found by the
  // box around each island or mainland.
  const shapes = new Map<string, number[][][]>(data.outlines.features.map((f: any) => [f.properties.a3, (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((p: number[][][]) => p[0])]));
  const loose = cells.filter(([x, y]) => ![...shapes.values()].flat().some((r) => within(x, y, r)));
  const go = (a3: string) => {
    mark(a3);
    const rings = shapes.get(a3) ?? [];
    let mine = cells.filter(([x, y]) => rings.some((r) => within(x, y, r)));
    if (a3 === 'NOR') mine = mine.filter(([, y]) => y > 75); // Svalbard; the rest is the odd square across the border from Abisko
    if (!mine.length) mine = loose.filter(([x, y]) => rings.some((r) => { const xs = r.map((q) => q[0]), ys = r.map((q) => q[1]); return x >= Math.min(...xs) - 0.3 && x <= Math.max(...xs) + 0.3 && y >= Math.min(...ys) - 0.3 && y <= Math.max(...ys) + 0.3; }));
    const box = new maplibregl.LngLatBounds();
    for (const [x, y] of mine.length ? mine : rings.flat()) box.extend([x, y] as [number, number]);
    if (!box.isEmpty()) map.fitBounds(box, { padding: 90, maxZoom: 6, duration: 1500, pitch: 40 });
  };
  return { mark, go };
}
function within(x: number, y: number, ring: number[][]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
