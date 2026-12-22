// Day ink, night ink. The page follows the reader's device until they press the
// toggle; Base.astro sets html[data-theme] before first paint from the same rule.
// Drawings (the terrain, the maps) listen for `themechange` and read their
// colours from the tokens through `inkTokens()`.
export type Theme = 'light' | 'dark';

const root = document.documentElement;
const media = matchMedia('(prefers-color-scheme: dark)');
const KEY = 'theme';
const system = (): Theme => (media.matches ? 'dark' : 'light');
export const currentTheme = (): Theme => (root.dataset.theme === 'dark' ? 'dark' : 'light');
function stored(): Theme | null {
  try { const t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : null; } catch { return null; }
}

// Tokens as concrete colours: light-dark() and color-mix() stay unresolved on the root.
function plainRgb(c: string): string {
  const m = c.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/);
  if (!m) return c;
  const [r, g, b] = [m[1], m[2], m[3]].map((v) => Math.round(Number(v) * 255));
  const a = m[4] === undefined ? 1 : Number(m[4]);
  return a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
}
const probe = document.createElement('i');
probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;transition:none';
export function resolveColor(expr: string): string {
  if (!probe.isConnected) document.body.appendChild(probe);
  probe.style.color = expr;
  return plainRgb(getComputedStyle(probe).color);
}
export function inkTokens<T extends string>(names: readonly T[]): Record<T, string> {
  return Object.fromEntries(names.map((n) => [n, resolveColor(`var(--${n})`)])) as Record<T, string>;
}
export function rgbOf(color: string): [number, number, number] {
  const m = color.match(/[\d.]+/g);
  return m && m.length >= 3 ? [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255] : [0, 0, 0];
}

const paintMeta = (theme: Theme) => document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { m.content = theme === 'dark' ? '#121516' : '#f3efe6'; });

export function applyTheme(theme: Theme, from?: { x: number; y: number }) {
  if (currentTheme() === theme) return;
  const swap = () => { root.dataset.theme = theme; paintMeta(theme); dispatchEvent(new CustomEvent('themechange', { detail: theme })); };
  if (!from || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return swap();
  // The new ink spreads out from the button.
  const radius = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y));
  root.style.setProperty('--theme-x', `${from.x}px`); root.style.setProperty('--theme-y', `${from.y}px`); root.style.setProperty('--theme-radius', `${Math.ceil(radius)}px`);
  root.dataset.transition = 'theme';
  const vt = document.startViewTransition(swap);
  vt.ready.catch(() => {});
  const done = () => { delete root.dataset.transition; };
  vt.finished.then(done, done);
}

paintMeta(currentTheme());
document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((el) => el.addEventListener('click', (e) => {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark', b = el.getBoundingClientRect();
  // Choosing what the device already gives is just following it again.
  try { if (next === system()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch {}
  applyTheme(next, { x: e.clientX || b.left + b.width / 2, y: e.clientY || b.top + b.height / 2 });
}));
media.addEventListener('change', () => applyTheme(stored() ?? system()));
addEventListener('storage', (e) => { if (e.key === KEY) applyTheme(stored() ?? system()); });
