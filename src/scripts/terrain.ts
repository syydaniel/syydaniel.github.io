// The mountains at the top of the home page: real elevation (scripts/build-terrain.mjs)
// drawn as a contour map you can turn. Plain WebGL2, no library, about 40 KB of
// heights per place. One red line is drawn at the height under the pointer, all
// the way round the mountain; left alone, it climbs from the sea to the summit
// and starts again.
import { inkTokens, rgbOf } from './theme';

export type TerrainPlace = { id: string; km: number; max: number; step: number };
type Loaded = { place: TerrainPlace; h: Float32Array; tex: WebGLTexture };

const VERT = `#version 300 es
precision highp float;
in vec2 aUv;
uniform sampler2D uA, uB;
uniform float uMix, uRise, uScaleA, uScaleB;
uniform mat4 uView;
out vec2 vUv;
out float vA, vB;
void main() {
  vUv = aUv;
  vA = texture(uA, aUv).r; vB = texture(uB, aUv).r;
  float y = mix(max(vA, 0.) * uScaleA, max(vB, 0.) * uScaleB, uMix) * uRise;
  gl_Position = uView * vec4(aUv.x * 2. - 1., y, aUv.y * 2. - 1., 1.);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in float vA, vB;
uniform sampler2D uA, uB;
uniform float uMix, uRise, uScaleA, uScaleB, uStep, uLevel, uLevelOn, uTexel, uDark;
uniform vec3 uPaper, uInk, uSea, uRed;
uniform vec2 uLight;
out vec4 o;
float slopeAt(vec2 p) { return mix(max(texture(uA, p).r, 0.) * uScaleA, max(texture(uB, p).r, 0.) * uScaleB, uMix); }
float line(float v, float w) { float f = fwidth(v); return f < 1e-6 ? 0. : 1. - smoothstep(w - .5, w + .5, abs(v) / f); }
void main() {
  float r = length(vUv * 2. - 1.);
  float edge = 1. - smoothstep(.70, .97, r);
  if (edge <= .003) discard;
  float h = mix(vA, vB, uMix);
  float land = smoothstep(-.02, .02, h);
  // Light from the upper left, as printed relief maps have it.
  float e = uTexel * 1.5;
  float dx = slopeAt(vUv + vec2(e, 0.)) - slopeAt(vUv - vec2(e, 0.));
  float dz = slopeAt(vUv + vec2(0., e)) - slopeAt(vUv - vec2(0., e));
  vec3 n = normalize(vec3(-dx * uRise, e * 4., -dz * uRise));
  float lit = dot(n, normalize(vec3(uLight.x, .9, uLight.y)));
  float shade = clamp(.78 - lit, 0., 1.);
  vec3 c = mix(uPaper, uInk, shade * mix(.42, .30, uDark) * land);
  // Contours: a thin line each step, a heavier one every fifth.
  float s = h / uStep, fw = fwidth(s);
  float thin = (1. - smoothstep(.35, 1.15, abs(fract(s - .5) - .5) / max(fw, 1e-5))) * (1. - smoothstep(.25, .7, fw));
  float s5 = s / 5., fw5 = fwidth(s5);
  float thick = (1. - smoothstep(.6, 1.5, abs(fract(s5 - .5) - .5) / max(fw5, 1e-5))) * (1. - smoothstep(.3, .8, fw5));
  float morph = 1. - .8 * sin(3.14159 * uMix);
  c = mix(c, uInk, max(thin * .34, thick * .72) * land * morph * step(uStep * .5, h));
  // The sea: water lines that follow the coast and thin out, as on old charts.
  float d = max(-h, 0.);
  float w = sqrt(d) * 2.6, fww = fwidth(w);
  float wl = (1. - smoothstep(.3, 1.2, abs(fract(w) - .5) / max(fww, 1e-5))) * (1. - smoothstep(.3, .8, fww));
  float sea = 1. - land;
  float near = exp(-d * .55);
  c = mix(c, uSea, sea * (wl * .55 * near + .10 * near));
  float coast = line(h, 1.) * (1. - uMix * (1. - uMix) * 3.);
  c = mix(c, uSea, coast * .95);
  float lv = line(h - uLevel, 1.15) * land * uLevelOn;
  c = mix(c, uRed, lv);
  float seaAlpha = clamp(wl * near + .30 * near, 0., 1.);
  float a = edge * mix(max(seaAlpha, coast), 1., land);
  o = vec4(c * a, a);
}`;

const N = 320;
async function heights(id: string): Promise<Float32Array> {
  const r = await fetch(`/terrain/${id}.dat`);
  if (!r.ok || !r.body) throw new Error('terrain ' + r.status);
  let bytes = new Uint8Array(await r.arrayBuffer());
  // Some servers unpack .gz-like bodies themselves; the magic number tells.
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const q = new Int32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, z = bytes[k] | (bytes[N * N + k] << 8);
    const left = i ? q[k - 1] : 0, up = j ? q[k - N] : 0;
    q[k] = (i && j ? left + up - q[k - N - 1] : left || up) + (z & 1 ? -((z + 1) >> 1) : z >> 1);
  }
  return Float32Array.from(q, (v) => v / 4095);
}
// Metres above the sea on land; below zero, the distance to the coast in kilometres.
function field(unit: Float32Array, p: TerrainPlace): Float32Array {
  const out = Float32Array.from(unit, (v) => v * p.max);
  if (!unit.some((v) => v === 0)) return out;
  const far = 1e6, d = Float32Array.from(unit, (v) => (v > 0 ? 0 : far)), D = Math.SQRT2;
  const get = (x: number, y: number) => (x < 0 || y < 0 || x >= N || y >= N ? far : d[y * N + x]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x; if (d[k]) d[k] = Math.min(d[k], get(x - 1, y) + 1, get(x, y - 1) + 1, get(x - 1, y - 1) + D, get(x + 1, y - 1) + D); }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const k = y * N + x; if (d[k]) d[k] = Math.min(d[k], get(x + 1, y) + 1, get(x, y + 1) + 1, get(x + 1, y + 1) + D, get(x - 1, y + 1) + D); }
  const km = p.km / N;
  for (let k = 0; k < out.length; k++) if (!unit[k]) out[k] = -Math.min(d[k], far) * km;
  return out;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export type Terrain = { show: (id: string) => Promise<void>; destroy: () => void };

export async function mountTerrain(canvas: HTMLCanvasElement, places: TerrainPlace[], first: string, onLevel: (metres: number, x: number, y: number) => void): Promise<Terrain | null> {
  if (!('DecompressionStream' in window)) return null;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const linear = gl.getExtension('OES_texture_float_linear');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(hover: none)').matches;

  const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  gl.useProgram(prog);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const u = Object.fromEntries(['uA', 'uB', 'uMix', 'uRise', 'uScaleA', 'uScaleB', 'uView', 'uStep', 'uLevel', 'uLevelOn', 'uTexel', 'uDark', 'uPaper', 'uInk', 'uSea', 'uRed', 'uLight'].map((n) => [n, U(n)])) as Record<string, WebGLUniformLocation | null>;

  const M = touch ? 200 : 300;
  const uv = new Float32Array((M + 1) * (M + 1) * 2);
  for (let j = 0, k = 0; j <= M; j++) for (let i = 0; i <= M; i++) { uv[k++] = i / M; uv[k++] = j / M; }
  const idx = new Uint32Array(M * M * 6);
  for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i, b = a + 1, c = a + M + 1, d = c + 1; idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aUv'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

  const cache = new Map<string, Promise<Loaded>>();
  const load = (id: string) => {
    if (!cache.has(id)) cache.set(id, (async () => {
      const place = places.find((p) => p.id === id)!;
      const h = field(await heights(id), place);
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, linear ? gl.R32F : gl.R16F, N, N, 0, gl.RED, gl.FLOAT, h);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return { place, h, tex };
    })());
    return cache.get(id)!;
  };

  let from = await load(first), to = from, mix = 1, rise = still.matches ? 1 : 0;
  let yaw = -0.5, spin = 0, level = 0, levelOn = 0, pointer: { x: number; y: number } | null = null, held: { id: number; x: number; yaw: number } | null = null;
  let view = new Float32Array(16), eye = [0, 0, 0], dirty = true, frame = 0, last = 0, clock = 0, seen = true, gone = false, moved = 0;
  // Heights are drawn at twice their real size, the same for every place.
  const scale = (p: TerrainPlace) => (2 / 1000) / (p.km / 2);

  let ink = { paper: [1, 1, 1], ink: [0, 0, 0], sea: [0, 0, 0], red: [1, 0, 0], dark: 0 };
  const readInk = () => {
    const t = inkTokens(['paper', 'ink', 'daiqing', 'zhusha'] as const);
    ink = { paper: rgbOf(t.paper), ink: rgbOf(t.ink), sea: rgbOf(t.daiqing), red: rgbOf(t.zhusha), dark: document.documentElement.dataset.theme === 'dark' ? 1 : 0 };
    dirty = true; wake();
  };

  function camera() {
    const w = canvas.width, h = canvas.height, asp = w / h, tilt = 0.62, dist = 5.1;
    const fit = Math.max(1, 1.2 / asp); // a tall frame steps back until the map fits
    const fov = 2 * Math.atan(0.168 * fit), f = 1 / Math.tan(fov / 2);
    eye = [Math.sin(yaw) * Math.cos(tilt) * dist, Math.sin(tilt) * dist, Math.cos(yaw) * Math.cos(tilt) * dist];
    const at = [0, 0.08, 0];
    const z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    const v = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
    const near = 1, farr = 12, p = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (farr + near) / (near - farr), -1, 0, 0, (2 * farr * near) / (near - farr), 0];
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += p[k * 4 + r] * v[c * 4 + k]; view[c * 4 + r] = s; }
    basis = { x, y, z, f, asp };
  }
  let basis = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], f: 1, asp: 1 };
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function norm(a: number[]) { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }

  // The height under the pointer: walk along the ray until it meets the ground.
  function pick(px: number, py: number): number | null {
    const nx = px * 2 - 1, ny = 1 - py * 2, { x, y, z, f, asp } = basis;
    const dir = norm([0, 1, 2].map((i) => (x[i] * nx * asp) / f + (y[i] * ny) / f - z[i]));
    const s = scale(to.place) * rise;
    for (let t = 3; t < 8; t += 0.012) {
      const X = eye[0] + dir[0] * t, Y = eye[1] + dir[1] * t, Z = eye[2] + dir[2] * t;
      if (Math.abs(X) > 1 || Math.abs(Z) > 1 || Y > 0.7) continue;
      const i = clamp(Math.round(((X + 1) / 2) * N - 0.5), 0, N - 1), j = clamp(Math.round(((Z + 1) / 2) * N - 0.5), 0, N - 1);
      const m = to.h[j * N + i];
      if (Y <= Math.max(0, m) * s) return Math.hypot(X, Z) > 0.88 || m <= 0 ? null : m;
      if (Y < -0.05) return null;
    }
    return null;
  }

  // Where the red line reaches furthest to the right of the screen: its height is written there.
  let tag: [number, number] | null = null;
  function labelAt(m: number): [number, number] {
    const s = scale(to.place) * rise, { x, y, z, f, asp } = basis;
    let best: [number, number] | null = null;
    for (let a = -1.2; a <= 1.2; a += 0.1) {
      const dx = x[0] * Math.cos(a) + z[0] * Math.sin(a), dz = x[2] * Math.cos(a) + z[2] * Math.sin(a);
      for (let r = 0.84; r > 0.02; r -= 0.02) {
        const X = dx * r, Z = dz * r, i = clamp(Math.round(((X + 1) / 2) * N - 0.5), 0, N - 1), j = clamp(Math.round(((Z + 1) / 2) * N - 0.5), 0, N - 1);
        if (to.h[j * N + i] < m) continue;
        const v = [X - eye[0], m * s - eye[1], Z - eye[2]], d = -dot(v, z), px = 0.5 + (dot(v, x) * f) / asp / d / 2, py = 0.5 - (dot(v, y) * f) / d / 2;
        if (!best || px > best[0]) best = [px, py];
        break;
      }
    }
    if (best) tag = tag && !still.matches ? [tag[0] + (best[0] - tag[0]) * 0.12, tag[1] + (best[1] - tag[1]) * 0.12] : best;
    return tag ?? [0.8, 0.3];
  }

  function draw(now: number) {
    frame = 0;
    if (gone) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    if (touch && now - last < 30) { wake(); return; } // 30 frames a second is plenty on a phone
    last = now;
    const calm = still.matches;
    if (rise < 1) { rise = Math.min(1, rise + dt / 1.7); dirty = true; }
    if (mix < 1) { mix = Math.min(1, mix + dt / 1.25); dirty = true; if (mix === 1) from = to; }
    if (!held && !calm) { yaw += (spin + 0.035) * dt; spin *= 0.94; dirty = true; }
    if (canvas.width !== Math.round(canvas.clientWidth * dpr()) || canvas.height !== Math.round(canvas.clientHeight * dpr())) {
      canvas.width = Math.round(canvas.clientWidth * dpr()); canvas.height = Math.round(canvas.clientHeight * dpr());
      gl!.viewport(0, 0, canvas.width, canvas.height); dirty = true;
    }
    if (dirty) camera();
    const hit = pointer && !held && mix === 1 ? pick(pointer.x, pointer.y) : null;
    if (hit !== null) { level += (hit - level) * (calm ? 1 : Math.min(1, dt * 14)); moved = now; dirty = true; }
    else if (!calm && mix === 1 && rise === 1) {
      if (now - moved > 900) { clock += dt / 15; const k = 0.5 - 0.5 * Math.cos(clock * Math.PI * 2); const goal = to.place.max * (0.03 + 0.9 * k); level += (goal - level) * Math.min(1, dt * 3); dirty = true; }
    } else if (calm && !level) { level = to.place.max * 0.5; }
    levelOn = calm ? 1 : levelOn + ((rise > 0.96 && mix > 0.9 ? 1 : 0) - levelOn) * Math.min(1, dt * 6);
    if (dirty || levelOn < 0.99) {
      const [lx, ly] = labelAt(level); onLevel(level, lx, ly);
      gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
      gl!.activeTexture(gl!.TEXTURE0); gl!.bindTexture(gl!.TEXTURE_2D, from.tex); gl!.uniform1i(u.uA, 0);
      gl!.activeTexture(gl!.TEXTURE1); gl!.bindTexture(gl!.TEXTURE_2D, to.tex); gl!.uniform1i(u.uB, 1);
      gl!.uniform1f(u.uMix, from === to ? 1 : ease(mix)); gl!.uniform1f(u.uRise, 1 - (1 - rise) ** 3);
      gl!.uniform1f(u.uScaleA, scale(from.place)); gl!.uniform1f(u.uScaleB, scale(to.place));
      gl!.uniform1f(u.uStep, (mix < 0.5 ? from : to).place.step); gl!.uniform1f(u.uLevel, level); gl!.uniform1f(u.uLevelOn, levelOn);
      gl!.uniform1f(u.uTexel, 1 / N); gl!.uniform1f(u.uDark, ink.dark);
      gl!.uniform3fv(u.uPaper, ink.paper); gl!.uniform3fv(u.uInk, ink.ink); gl!.uniform3fv(u.uSea, ink.sea); gl!.uniform3fv(u.uRed, ink.red);
      // The light stays at the upper left of the screen while the map turns under it.
      gl!.uniform2f(u.uLight, -Math.cos(yaw) * 0.75 - Math.sin(yaw) * 0.45, Math.sin(yaw) * 0.75 - Math.cos(yaw) * 0.45);
      gl!.uniformMatrix4fv(u.uView, false, view);
      gl!.drawElements(gl!.TRIANGLES, idx.length, gl!.UNSIGNED_INT, 0);
      dirty = false;
    }
    if (!calm || rise < 1 || mix < 1 || levelOn < 0.99) wake();
  }
  const dpr = () => Math.min(devicePixelRatio || 1, touch ? 1.75 : 2);
  function wake() { if (!frame && seen && !document.hidden && !gone) frame = requestAnimationFrame(draw); }

  const at = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }; };
  const onMove = (e: PointerEvent) => {
    if (held && held.id === e.pointerId) { const next = held.yaw - ((e.clientX - held.x) / canvas.clientWidth) * 3.2; spin = clamp((next - yaw) * 12, -1.2, 1.2); yaw = next; }
    if (e.pointerType !== 'touch') pointer = at(e);
    dirty = true; wake();
  };
  const onDown = (e: PointerEvent) => { if (e.button) return; held = { id: e.pointerId, x: e.clientX, yaw }; spin = 0; canvas.setPointerCapture(e.pointerId); canvas.dataset.held = ''; };
  const onUp = () => { held = null; delete canvas.dataset.held; wake(); };
  const onLeave = () => { pointer = null; dirty = true; wake(); };
  canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp); canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); yaw += e.key === 'ArrowLeft' ? 0.12 : -0.12; dirty = true; wake(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gone = true; canvas.dispatchEvent(new CustomEvent('terrain:lost')); });
  const io = new IntersectionObserver((es) => { seen = es[0].isIntersecting; wake(); }); io.observe(canvas);
  const ro = new ResizeObserver(() => { dirty = true; wake(); }); ro.observe(canvas);
  const onVisible = () => wake();
  document.addEventListener('visibilitychange', onVisible); addEventListener('themechange', readInk); addEventListener('skychange', readInk);
  readInk();

  let asked = first;
  return {
    async show(id) {
      asked = id;
      const next = await load(id);
      if (asked !== id || next === to) return;
      from = to; to = next; level = clamp(level, 0, next.place.max); clock = 0; moved = 0;
      if (still.matches) { from = to; mix = 1; level = to.place.max * 0.5; } else mix = 0;
      dirty = true; wake();
    },
    destroy() { gone = true; cancelAnimationFrame(frame); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', onVisible); removeEventListener('themechange', readInk); removeEventListener('skychange', readInk); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}
