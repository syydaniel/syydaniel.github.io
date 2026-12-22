// What every page needs: the header, the menu, the language choice, and two hidden doors.
const root = document.documentElement;
const save = (lang: string) => { try { localStorage.setItem('site-lang', lang); } catch {} };
const saved = () => { try { return localStorage.getItem('site-lang'); } catch { return null; } };

const head = document.getElementById('site-head');
const stick = () => head?.classList.toggle('stuck', scrollY > 12);
addEventListener('scroll', stick, { passive: true }); stick();

const menu = document.getElementById('menu') as HTMLDialogElement | null;
document.getElementById('menu-open')?.addEventListener('click', () => { menu?.showModal(); document.body.classList.add('locked'); });
document.getElementById('menu-close')?.addEventListener('click', () => menu?.close());
menu?.addEventListener('close', () => document.body.classList.remove('locked'));
matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) menu?.close(); });

// ---- languages: English and Chinese are pages; 猫语 rewrites the English page in place ----
const mark = (code: string) => document.querySelectorAll<HTMLElement>('[data-set-lang]').forEach((a) => { if (a.dataset.setLang === code) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
const toCats = async () => { mark('cat'); (await import('./cat-page')).turnIntoCats(); };
document.querySelectorAll<HTMLAnchorElement>('[data-set-lang]').forEach((a) => a.addEventListener('click', (e) => {
  const code = a.dataset.setLang!;
  save(code);
  if (root.dataset.lang !== 'en') return; // a link from /zh goes to the other page
  if (code === 'cat') { e.preventDefault(); menu?.close(); if (!('cat' in root.dataset)) toCats(); }
  if (code === 'en') { e.preventDefault(); menu?.close(); if ('cat' in root.dataset) location.reload(); }
}));
if (saved() === 'cat' && root.dataset.lang === 'en') toCats();

// ---- the arcade: ↑↑↓↓←→←→BA, or five presses on the seal while at home ----
const arcade = async () => (await import('./arcade')).openArcade(root.dataset.lang === 'zh' ? 'zh' : 'en');
const CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let typed: string[] = [];
addEventListener('keydown', (e) => {
  typed = [...typed, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-CODE.length);
  if (CODE.every((k, i) => typed[i] === k)) { typed = []; arcade(); }
});
document.querySelectorAll('[data-arcade]').forEach((b) => b.addEventListener('click', arcade));
let presses = 0, timer = 0;
document.querySelector<HTMLAnchorElement>('[data-home][aria-current]')?.addEventListener('click', (e) => {
  e.preventDefault();
  scrollTo({ top: 0, behavior: 'smooth' });
  clearTimeout(timer); timer = window.setTimeout(() => (presses = 0), 1800);
  if (++presses === 5) { presses = 0; arcade(); }
});
