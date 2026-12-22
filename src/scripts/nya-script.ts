// Writing Nya: one word, one cat. The cat's body says everything the ear hears, and
// two things the ear has to work for: what kind of word it is, and what it is made of.
//
//   pose       sitting = a thing, pouncing = a deed, loaf = a quality, kitten = a small word
//   belly      the last root: what it is          forehead  the roots in front of it
//   ears       first consonant     eyes  first vowel     whiskers  how many roots
//   tail       aspect              kittens at the side  how many
//   underfoot  the case, or what ties this word to the next one
//   overhead   the other verb endings, each written with the mark of its root
//
// Each cat is one <svg> with two or three <path>s (a line, a fine line, a fill), so a page of a few
// thousand cats stays light. Below 34px the line is heavier and the finest details go.
import { numberToBase4, toNyaTokens, type NyaWord } from './nyalang.ts';

// ---------- a very small pen: absolute M L Q C Z, plus O (circle) and D (dot) ----------
class Pen {
  line = ''; fill = ''; thin = ''; fine = false;
  private k = 1; private x = 0; private y = 0;
  at(x: number, y: number, k = 1) { this.x = x; this.y = y; this.k = k; return this; }
  home() { return this.at(0, 0, 1); }
  draw(d: string, solid = false) {
    let out = ''; const n = (v: number) => String(Math.round(v * 10) / 10);
    for (const m of d.matchAll(/([MLQCZOD])([^MLQCZOD]*)/g)) {
      const a = (m[2].match(/-?[\d.]+/g) ?? []).map(Number);
      if (m[1] === 'O' || m[1] === 'D') {
        const [cx, cy, r, ry = r] = [a[0] * this.k + this.x, a[1] * this.k + this.y, a[2] * this.k, (a[3] ?? a[2]) * this.k];
        const c = `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(ry)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(ry)} 0 1 0 ${n(-2 * r)} 0`;
        if (m[1] === 'D') this.fill += c; else out += c; continue;
      }
      out += m[1] + a.map((v, i) => n(v * this.k + (i % 2 ? this.y : this.x))).join(' ');
    }
    if (solid) this.fill += out; else if (this.fine) this.thin += out; else this.line += out;
    return this;
  }
}

// ---------- the marks: one for each root, drawn inside -10..10 ----------
export const MARKS: Record<string, string> = {
  mi: 'D0 0 5.4', wa: 'M-10 -3Q-5 -10 0 -3Q5 4 10 -3M-10 5Q-5 -2 0 5Q5 12 10 5', ro: 'M-10 0L9 0M2 -7L9.5 0L2 7', wo: 'O0 0 10',
  pi: 'O0 0 4.2', wi: 'M-11 0Q0 -11 11 0Q0 11 -11 0ZD0 0 3', ri: 'M0 -10L0 10M-8.7 -5L8.7 5M-8.7 5L8.7 -5', ma: 'M-8 -8L8 -8L8 8L-8 8Z',
  ni: 'M-7.5 -7.5L7.5 7.5M7.5 -7.5L-7.5 7.5', po: 'M-10 9L10 9M0 9L0 -9', nu: 'M0 10L0 0Q-1 -8 -10 -8Q-9 0 0 1Q1 -8 10 -8Q9 0 0 1', pe: 'M-7 -9L7 -9L-7 9L7 9Z',
  mu: 'D-6.5 5 3.4D6.5 5 3.4D0 -6 3.4', pa: 'M-8 -4Q-4 0 -8 4M-2 -7Q4 0 -2 7M4 -10Q12 0 4 10', ne: 'M0 9C-15 -1 -8 -12 0 -4C8 -12 15 -1 0 9Z',
  yu: 'M-9 -8L-9 8L9 8L9 -8', re: 'M-10 7C2 8 9 0 4 -7C0 -12 -7 -4 0 2C3 5 7 6 10 6', yi: 'M-9 8L-5 -8M-2 8L2 -8M5 8L9 -8', ya: 'M-9 1L0 -9L9 1M-9 9L0 -1L9 9',
  yo: 'M1 -10C9 -3 9 9 0 9C-9 9 -8 0 -3 -3C-2 -1 -1 0 0 0C2 -3 2 -7 1 -10Z', mo: '*M4 -10C-12 -10 -12 10 4 10C-3 5 -3 -5 4 -10Z', pu: 'M-10 0Q-2 -10 5 0Q-2 10 -10 0ZM5 0L10.5 -6L10.5 6Z',
  ru: '*M-10 8Q-10 -8 0 -8Q10 -8 10 8Z', we: 'O-4.5 0 6.5O4.5 0 6.5', ye: 'M-10 -5L-5 6L0 -5L5 6L10 -5', na: 'M1 1C1 -4 -6 -3 -5 3C-4 10 8 9 8 0C8 -10 -5 -11 -9 -5',
  no: 'M4 -10L4 2C4 11 -8 10 -7 1M-7 1L-10 4M-7 1L-4 4', ra: 'M-3 -7L-9 -7L-9 9L7 9L7 3M-2 2L9 -9M2 -9L9 -9L9 -2', me: 'D0 5 6 4.6D-8 -2 2.8D0 -6.5 2.8D8 -2 2.8',
  wu: 'M-10 -2L5 -2C11 -2 10 -10 5 -9M-10 5L8 5', mau: '*M-9 -10L-9 2C-9 11 9 11 9 2L9 -10L3 -5L-3 -5Z'
};
const mark = (p: Pen, root: string, x: number, y: number, k: number) => { const m = MARKS[root]; if (!m) return; p.at(x, y, k); if (m[0] === '*') p.draw(m.slice(1), true); else p.draw(m); p.home(); };

// ---------- ears and eyes: what the word sounds like ----------
const EARS: Record<string, string> = {
  m: 'M-9 4L-7 -17L7 2', n: 'M-10 4L-10 -9L6 1', p: 'M-10 4C-14 -10 2 -14 6 1', r: 'M-10 4C-10 -4 -4 -8 5 1M-9 0L1 -1', w: 'M-9 6L-18 -8L6 1', y: 'M-9 4L-8 -11L7 2M-8 -11L-11 -18'
};
function ears(p: Pen, x: number, y: number, k: number, c: string, dx: number) {
  const e = EARS[c] ?? EARS.n; p.at(x - dx, y, k).draw(e);
  // the right ear is the left one in a mirror
  p.at(x + dx, y, k).draw(e.replace(/([MLQC])([^MLQC]*)/g, (_, t, n) => t + (n.match(/-?[\d.]+/g) ?? []).map((v: string, i: number) => (i % 2 ? v : String(-Number(v)))).join(' '))); p.home();
}
function eyes(p: Pen, x: number, y: number, v: string, k: number, small: boolean) {
  for (const s of [-1, 1]) {
    p.at(x + s * 9 * k, y, k);
    if (v === '-') p.draw('M-5 0Q0 5 5 0'); // shut
    else if (v === 'a') p.draw(small ? 'D0 0 4.6' : 'O0 0 4.8D0 0 1.9'); else if (v === 'i') p.draw('M0 -5L0 5'); else if (v === 'u') p.draw(small ? 'D0 1 3.2' : 'D0 1 2.6');
    else if (v === 'e') p.draw('M-5 2Q0 -6 5 2'); else p.draw(small ? 'O0 0 4.6' : 'O0 0 6D0 0 2.4');
  }
  p.home();
}
interface Face { x: number; y: number; k: number; ear: string; eye: string; n: number; none?: boolean }
function face(p: Pen, f: Face, small: boolean) {
  const { x, y, k } = f;
  p.at(x, y, k).draw('M-14 -13C-22 -8 -24 4 -18 11C-12 18 12 18 18 11C24 4 22 -8 14 -13C7 -17 -7 -17 -14 -13').home();
  ears(p, x, y - 14 * k, k, f.ear, 13 * k);
  if (f.none) return;
  eyes(p, x, y + 1 * k, f.eye, k, small);
  p.at(x, y, k).draw(small ? 'D0 9 2.6' : 'M-2.6 7L2.6 7L0 10ZM0 10L0 12M0 12Q-3 15 -6 12.5M0 12Q3 15 6 12.5');
  if (!small) for (let i = 0; i < Math.min(f.n, 4); i++) { const d = (i - (Math.min(f.n, 4) - 1) / 2) * 5; p.draw(`M-15 ${7 + d * .4}L-29 ${5 + d}M15 ${7 + d * .4}L29 ${5 + d}`); }
  p.home();
}

// ---------- the tail, from where it leaves the body ----------
const TAILS: Record<string, string> = {
  '': 'M0 0C14 2 18 -12 11 -22', cold: 'M0 0C12 -2 17 8 12 18', warm: 'M0 0C14 2 18 -12 11 -20', will: 'M0 0C6 -4 8 -14 9 -34M4 -30L9 -36L15 -31', ing: 'M0 0C16 0 15 -10 8 -13C1 -17 6 -28 16 -26', often: 'M0 0C16 0 20 -26 8 -26C-2 -25 4 -12 16 -18'
};
const TAIL_OF: Record<string, string> = { mor: 'cold', yor: 'warm', yar: 'will', ror: 'ing', mur: 'often' };
function tail(p: Pen, x: number, y: number, k: number, ends: string[]) {
  const kinds = ends.map((e) => TAIL_OF[e]).filter(Boolean); const t = kinds.includes('will') ? 'will' : kinds.includes('ing') ? 'ing' : kinds.includes('often') ? 'often' : kinds[0] ?? '';
  p.at(x, y, k).draw(TAILS[t]).home();
  if (kinds.includes('warm')) mark(p, 'yo', x + 11 * k, y - 29 * k, .62 * k);
  if (kinds.includes('cold') && t !== 'cold') p.at(x + 12 * k, y - 32 * k, k).draw('D0 0 2.8').home(); // going on, or often, but long ago
}

// ---------- underfoot ----------
const BOX = 'M10 66L10 97L90 97L90 66M10 66L1 74M90 66L99 74M10 66L90 66';
const FLOOR: Record<string, (p: Pen, w: number) => void> = {
  yan: (p, w) => p.draw(`M6 93L${w - 6} 93L${w - 6} 99L6 99Z`, true),
  pon: (p, w) => p.draw(`M8 97L${w - 8} 97`),
  ron: (p, w) => p.draw(`M8 95L${w - 9} 95M${w - 18} 89L${w - 8} 95L${w - 18} 101`),
  ran: (p, w) => p.draw(`M${w - 8} 95L9 95M18 89L8 95L18 101`),
  ren: (p, w) => p.draw(`M6 96Q${w * .17} 88 ${w * .28} 96Q${w * .39} 104 ${w * .5} 96Q${w * .61} 88 ${w * .72} 96Q${w * .83} 104 ${w - 6} 96`),
  yon: (p, w) => p.draw(`M8 97L${w - 3} 97L${w - 3} 46`),
  mon: (p, w) => { p.draw(`M2 1L${w - 2} 1L${w - 2} 5L2 5Z`, true); p.draw(`M4 4L4 97M${w - 4} 4L${w - 4} 97`); },
  non: (p, w) => p.draw(`D${w * .5} 96 3.4M${w * .5} 96L${w} 96`),
  nar: (p, w) => p.draw(`D${w * .5} 96 3.4M${w * .5} 96L${w} 96`),
  rer: (p, w) => p.draw(`D${w * .5} 97 2.8D${w * .7} 97 2.8D${w * .9} 97 2.8`),
  yin: (p, w) => p.draw(`M8 96L${w * .5} 96L${w - 6} 91M${w * .5} 96L${w - 6} 101`),
  yir: (p, w) => p.draw(`M8 96L${w * .5} 96L${w - 6} 91M${w * .5} 96L${w - 6} 101`)
};
const NUMBER = new Set(['pim', 'wun', 'nyu', 'pri', 'mun']);
const ON_CAT = new Set(['min', 'yer', 'nir', 'yun', 'yur', 'pen', 'won', 'pin', ...NUMBER, ...Object.keys(TAIL_OF), ...Object.keys(FLOOR)]);
const kitten = (p: Pen, x: number, y: number, k = .62) => mark(p, 'mau', x, y, k);

/** The endings that every pose shares. */
function extras(p: Pen, w: NyaWord, width: number, neck: [number, number]) {
  const e = w.ends, has = (x: string) => e.includes(x);
  if (has('min')) p.at(neck[0], neck[1], 1).draw('M-15 -4Q0 11 15 -4Q0 3 -15 -4Z', true).draw('D0 6 4').home();
  if (has('won')) p.at(neck[0], neck[1] - 42, 1).draw('M-9 6L-11 -5L-4 0L0 -8L4 0L11 -5L9 6Z', true).home();
  const n = has('nyu') ? 1 : has('pri') ? 2 : has('mun') ? 3 : 0; const inBox = (has('yun') || has('yur')) && w.pos !== 'v'; for (let i = 0; i < n; i++) if (inBox) kitten(p, [17, 83, 83][i], [57, 57, 41][i]); else kitten(p, 11, 86 - i * 16);
  if (has('wun')) p.draw('D10 88 4');
  let floor = false; for (const x of e) if (FLOOR[x] && !(floor && x !== 'mon')) { if (!(has('yun') || has('yur')) || /^(non|nar|rer|ron)$/.test(x)) FLOOR[x](p, width); floor = true; }
  if (has('pen')) p.at(width - 13, 14, 1).draw('O0 0 10M0 -6L0 0L5 3').home();
  // endings without a picture of their own: the root's mark, overhead for verbs, by the feet for nouns
  let up = 0, by = 0; for (const x of e) { if (ON_CAT.has(x)) continue; const r = x.slice(0, -1); if (!MARKS[r]) continue; if (x.endsWith('r')) mark(p, r, 10 + up++ * 17, 12, .72); else mark(p, r, width - 10 - by++ * 17, 90, .68); }
  if (has('nir')) p.draw(`M${width * .14} 90L${width * .86} 10`);
}
const roots = (p: Pen, rs: string[], x: number, y: number, k: number, gap: number) => { p.fine = true; rs.forEach((r, i) => mark(p, r, x + (i - (rs.length - 1) / 2) * gap, y, k)); p.fine = false; };

function draw(w: NyaWord, small: boolean): { p: Pen; width: number } {
  const p = new Pen(); const e = w.ends, has = (x: string) => e.includes(x); let width = 100;
  const name = w.kind === 'name' || w.kind === 'raw'; const rs = name ? [] : w.roots; const snd = name ? w.text.toLowerCase() : rs[0] ?? 'nya';
  const f = { ear: snd[0], eye: has('yer') ? '-' : (snd.match(/[aiueo]/) ?? ['a'])[0], n: name ? (snd.match(/[aiueo]/g) ?? []).length : rs.length, none: has('pim') };
  const head = rs[rs.length - 1], rest = rs.slice(0, -1); const boxed = has('yun') || has('yur');
  if (w.kind === 'end') return { p: purr(p, w, small), width };
  if (w.kind === 'joint' || w.kind === 'point') return { p: little(p, w, small), width: 84 };
  if (w.kind === 'num') return paws(p, w);
  if (w.pos === 'v') { // the pounce, towards the prey on the left
    const F = { ...f, x: 30, y: boxed ? 40 : 46, k: .92 };
    face(p, F, small);
    if (boxed) { p.draw('M47 34C60 20 82 24 84 46C85 54 84 60 84 66'); p.draw(BOX); } else p.draw('M47 38C60 20 86 24 86 46C86 62 88 76 90 88L78 88C77 78 74 71 68 68C60 72 52 70 46 66M38 61C36 72 32 80 28 88L17 88C19 78 21 70 22 60');
    tail(p, boxed ? 82 : 84, 38, .9, e);
    if (boxed) { mark(p, head, 50, 82, small ? 1.15 : 1); if (!small) roots(p, rest, 66, 44, .6, 14); } else { mark(p, head, 67, 48, small ? 1.1 : .98); if (!small) roots(p, rest, 30, 36.5, .4, 10); }
    extras(p, w, 100, [F.x, F.y + 17]);
  } else if (w.pos === 'q') { // the loaf; the longer, the more so
    const L = w.long ? 42 : 0; width = 100 + L;
    const F = { ...f, x: 32, y: 44, k: .92 }; face(p, F, small);
    if (w.more) p.draw(`M52 27C${64 + L} 17 ${88 + L} 30 ${90 + L} 50`);
    p.draw(`M50 36C${66 + L} 28 ${84 + L} 42 ${84 + L} 66C${84 + L} 80 ${82 + L} 88 ${74 + L} 88L22 88C10 88 9 72 18 58`);
    tail(p, 83 + L, 74, .82, e);
    mark(p, head, 62 + L, 65, small ? 1.15 : 1.02); if (!small) roots(p, rest, 32, 34.5, .4, 10);
    if (L) p.draw('M54 58L54 74M66 58L66 74');
    extras(p, w, width, [F.x, F.y + 17]);
  } else { // sitting
    const k = has('pin') ? .8 : 1; const X = (v: number) => 50 + (v - 50) * k, Y = (v: number) => 92 + (v - 92) * k;
    const F = { ...f, x: X(50), y: Y(31), k }; face(p, F, small);
    p.at(50 - 50 * k, 92 - 92 * k, k);
    if (boxed) p.draw('M36 46C32 52 29 58 28 66M64 46C68 52 71 58 72 66'); else p.draw('M36 46C24 58 20 78 26 91L74 91C80 78 76 58 64 46');
    p.home(); if (boxed) p.draw(BOX);
    if (!boxed) tail(p, X(76), Y(82), .95 * k, e);
    if (name) { p.at(F.x, F.y + 17 * k, k).draw('M-14 -3Q0 7 14 -3M0 2L0 7M-7 7L7 7L7 19L-7 19Z').home(); }
    else { mark(p, head, 50, boxed ? 82 : Y(71), (small ? 1.25 : 1.1) * k); if (!small) roots(p, rest, F.x, Y(20.5), .42 * k, 10.5 * k); }
    extras(p, w, 100, [F.x, F.y + 18 * k]);
  }
  return { p, width };
}

/** nya: the whole face, and the sense it trusts */
function purr(p: Pen, w: NyaWord, small: boolean) {
  const s = w.sense ?? 'a'; const x = 50, y = 56;
  p.at(x, y, 1.45).draw('M-14 -13C-22 -8 -24 4 -18 11C-12 18 12 18 18 11C24 4 22 -8 14 -13C7 -17 -7 -17 -14 -13').home();
  ears(p, x, y - 20, s === 'o' ? 1.7 : 1.35, s === 'o' ? 'w' : 'n', s === 'o' ? 20 : 19);
  if (s === 'a') p.draw(small ? 'D36 56 7.5D64 56 7.5' : 'O36 56 8D36 56 4.4O64 56 8D64 56 4.4'); else p.draw('M29 55Q36 62 43 55M57 55Q64 62 71 55');
  if (s === 'e') p.draw('M41 63L59 63L50 73Z', true).draw('M50 73L50 77M28 74Q34 69 38 74M62 74Q66 69 72 74'); else p.draw('D50 67 3').draw('M50 69Q45 76 40 71M50 69Q55 76 60 71');
  if (s === 'i') p.draw('M34 68L1 58M34 71L1 72M34 74L3 86M66 68L99 58M66 71L99 72M66 74L97 86'); else p.draw('M27 69L14 66M27 73L15 76M73 69L86 66M73 73L85 76');
  if (w.force === 'n') p.at(87, 26, 1).draw('D0 5 7 5.6D-8.5 -4 3.2D0 -9 3.2D8.5 -4 3.2').home();
  if (w.force === 'r') p.draw('M10 40L2 34M8 52L-1 50M90 40L98 34M92 52L101 50M50 20L50 6M41 19L37 8M59 19L63 8');
  return p;
}
/** Pointing words and joints: a kitten and its paw */
function little(p: Pen, w: NyaWord, small: boolean) {
  const X = 34, Y = 52; const point = w.kind === 'point';
  const f: Face = { x: X, y: Y, k: .82, ear: point ? 'n' : 'p', eye: w.base === 'pru' ? '-' : point ? w.base![2] : (w.base!.match(/[aiueo]/) ?? ['a'])[0], n: 1 };
  face(p, f, small); p.draw('M22 66C16 74 16 84 20 90L48 90C52 84 52 74 46 66');
  if (point) {
    if (w.roots.length) mark(p, 'mau', 34, 79, .7);
    const v = w.base![2]; p.draw('M48 76C54 76 56 74 60 72');
    if (v === 'i') p.draw('D67 71 5.4'); if (v === 'e') p.draw('D64 71 1.6D76 71 5.4'); if (v === 'a') p.draw('M66 56L66 86D77 71 5.4'); if (v === 'o') p.draw('M66 71L69 65M73 62L79 65M81 71L79 77M73 80L68 77'); if (v === 'u') p.draw('M64 62C64 53 78 53 77 62C76 68 70 68 70 75').draw('D70 83 2.8');
  } else if (w.base === 'pre') p.draw('M58 58L70 71L58 84M68 58L80 71L68 84'); else if (w.base === 'pro') p.draw('M80 82C80 64 66 62 57 70M64 60L56 70L68 75'); else mark(p, 'ne', 67, 70, .85);
  const e = { ...w, roots: [], ends: w.ends }; extras(p, e, 84, [X, Y + 15]);
  return p;
}
/** A number is a row of paw prints: each paw holds none, one, two or three beans. */
function paws(p: Pen, w: NyaWord) {
  const n = w.num!, whole = Math.trunc(Math.abs(n)), frac = Number.isInteger(n) ? '' : String(Math.abs(n)).split('.')[1]; const digits: (number | '.')[] = [...numberToBase4(whole), ...(frac ? ['.' as const, ...numberToBase4(Number(frac))] : [])];
  const step = 36, width = Math.max(56, digits.length * step + 14);
  digits.forEach((d, i) => { const x = width / 2 + (i - (digits.length - 1) / 2) * step; if (d === '.') { p.draw(`D${x} 78 4`); return; } p.draw(`O${x} 62 14 11`); for (let j = 0; j < d; j++) p.draw(`D${x + (j - (d - 1) / 2) * 12} 41 5`); });
  extras(p, w, width, [width / 2, 60]); return { p, width };
}

// ---------- into the page ----------
const cache = new Map<string, string>();
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
/** One word as an <svg>. `size` is the height in pixels; 0 lets the page decide. */
export function catSvg(w: NyaWord, size = 0, fine = false): string {
  const small = !fine && size > 0 && size < 34, big = size >= 120; const key = `${small ? 's' : big ? 'b' : 'l'}|${w.kind}|${w.kind === 'num' ? w.num : w.kind === 'word' ? w.roots.join('') : w.kind === 'name' || w.kind === 'raw' ? w.text.split('-')[0] : ''}|${w.pos ?? ''}|${w.base ?? ''}${w.roots.length && w.kind === 'point' ? 'm' : ''}|${w.sense ?? ''}${w.force ?? ''}|${w.more ? '+' : ''}${w.long ? 'L' : ''}|${w.ends.join('.')}`;
  let s = cache.get(key);
  if (s === undefined) {
    const { p, width } = draw(w, small); if (cache.size > 6000) cache.clear();
    s = `viewBox="0 0 ${width} 102" style="aspect-ratio:${width}/102" fill="none"><path stroke="currentColor" stroke-width="${small ? 5.4 : big ? 2.5 : 3}" stroke-linecap="round" stroke-linejoin="round" d="${p.line}"/>${p.thin ? `<path stroke="currentColor" stroke-width="${big ? 1.5 : 2}" stroke-linecap="round" stroke-linejoin="round" d="${p.thin}"/>` : ''}${p.fill ? `<path fill="currentColor" d="${p.fill}"/>` : ''}</svg>`; cache.set(key, s);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" ${size ? `height="${size}" ` : ''}${s}`;
}
/** Just the mark of one root. */
export const markSvg = (root: string, size = 40) => { const p = new Pen(); mark(p, root, 12, 12, .95); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none"><path stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="${p.line}"/><path fill="currentColor" d="${p.fill}"/></svg>`; };

/** English text as a row of cats, in the order Nya puts them. */
export function renderCatText(text: string, opts: { size?: number } = {}): string {
  const size = opts.size ?? 26; let html = '';
  for (const w of toNyaTokens(text)) {
    if (w.kind === 'punct') { if (/^[,;:]$/.test(w.text)) html += '<span class="nya-gap"> </span>'; continue; }
    html += `<span class="nya-cat" title="${esc(w.text)}${w.en ? ' · ' + esc(w.en) : ''}">${catSvg(w, size)}</span> `;
  }
  return html;
}
export default { catSvg, markSvg, renderCatText };
