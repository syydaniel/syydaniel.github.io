// Nya (猫语), version 1. English in, Nya out.
//
//   nya-english.ts  reads the English: words, parts of speech, clauses
//   this file       says it again the way a cat would: scene, prey, cat, pounce, purr
//   nya-script.ts   draws every word as one cat
//
// The grammar is written up in docs/nya-grammar.md, and scripts/check-nya.mjs makes sure
// that every example there is what this file really says. The vowels, consonants, roots
// and endings are in src/data/nya-roots.ts; the words are in src/data/nya-lexicon.txt.
import { ROOTS, DIGITS, UNITS, COUNT, POINT, JOINT, SENSES, FORCE, CLASSES, type Class } from '../data/nya-roots.ts';
import { Reader, CASES, type Clause, type Entry, type Mod, type NP, type Obl, type Pos } from './nya-english.ts';

export const VERSION = '1.0.0';
export { ROOTS, POINT, JOINT, SENSES, FORCE, COUNT, CLASSES };

export interface NyaWord {
  kind: 'word' | 'name' | 'num' | 'point' | 'joint' | 'end' | 'punct' | 'raw';
  text: string;
  /** The roots of a content word; for a pointing word, the being it points at. */
  roots: string[];
  pos?: Pos;
  /** Endings, in order. */
  ends: string[];
  /** wowò: more so. wòo: very. */
  more?: boolean; long?: boolean;
  base?: string; num?: number; sense?: string; force?: string;
  /** The English it came from. */
  en: string;
}

// ---------- the dictionary ----------
export interface LexiconFile { n: Record<string, string>; v: Record<string, string>; q: Record<string, string>; a: Record<string, string>; own: string }
const WORDS = new Map<string, Entry>();
const GLOSS = new Map<string, string>(); // 'waro n' -> 'river'
const OWN = new Set<string>();
/** Add a dictionary (public/nya-lexicon.json). Words that are already known are kept. */
export function mergeLexicon(extra?: Partial<LexiconFile> | null) {
  if (!extra) return;
  for (const p of ['n', 'v', 'q', 'a'] as const) for (const stem in extra[p] ?? {}) {
    const list = extra[p]![stem].split(' ');
    if (p !== 'a' && !GLOSS.has(stem + ' ' + p)) GLOSS.set(stem + ' ' + p, list[0].replace(/-/g, ' '));
    for (const w of list) { let e = WORDS.get(w); if (!e) WORDS.set(w, (e = {})); e[p] ??= stem; }
  }
  for (const s of (extra.own ?? '').split(' ')) if (s) OWN.add(s);
  reader.clear(); derived.clear();
}
export const lookup = (w: string) => WORDS.get(w.toLowerCase());
export const glossOf = (stem: string, pos: Pos) => GLOSS.get(stem + ' ' + pos);
export const ownsBare = (stem: string) => OWN.has(stem);
export const stems = () => [...GLOSS.keys()];

// ---------- sound ----------
const ROOT = /mau|[mnprwy][aiueo]/g;
export const rootsOf = (stem: string) => stem.match(ROOT) ?? [];
export const classOf = (stem: string): Class => { const r = rootsOf(stem); return ROOTS[r[r.length - 1]]?.cls ?? 'dot'; };
const UP: Record<string, string> = { a: 'á', i: 'í', u: 'ú', e: 'é', o: 'ó' }, DOWN: Record<string, string> = { a: 'à', i: 'ì', u: 'ù', e: 'è', o: 'ò' };
/** The last root carries the pitch: level for a thing, rising for a deed, falling for a quality. */
export function pitch(stem: string, pos: Pos, more = false, long = false) {
  const r = [...rootsOf(stem)]; let last = r.pop() ?? '';
  const plain = last;
  if (pos !== 'n') last = last.replace(/[aiueo]/, (v) => (pos === 'v' ? UP : DOWN)[v]);
  if (long) last += plain.slice(-1);
  return r.join('') + (more ? plain : '') + last;
}
/** Endings are simply added. An apostrophe goes in where two letters would be read as one sound. */
export function glue(head: string, ends: string[], hyphen = false) {
  let s = head;
  for (const e of ends) { if (hyphen) s += '-'; else if ((/n$/.test(s) && e[0] === 'y') || (/m$/.test(s) && e[0] === 'r')) s += "'"; s += e; hyphen = false; }
  return s;
}
// A name keeps its own sound as far as a cat's mouth allows: no s, no k, no t.
const EAR: [RegExp, string][] = [
  [/ph/g, 'p'], [/th/g, 'r'], [/[sc]h|tch|dg/g, 'y'], [/ck|qu?/g, 'w'], [/ng/g, 'n'], [/gh/g, ''], [/x/g, 'wy'], [/[bfv]/g, 'p'], [/[dtl]/g, 'r'], [/[kgc]/g, 'w'], [/[szj]/g, 'y'], [/h/g, ''], [/[^aiueomnprwy]/g, '']
];
export function loan(name: string) {
  return name.split(/[\s-]+/).map((part) => {
    let s = part.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/æ/g, 'e').replace(/ß/g, 's').replace(/ł/g, 'l').replace(/ð|þ/g, 'd').replace(/y(?![aiueo])/g, 'i').replace(/w(?![aiueo])/g, 'u');
    for (const [a, b] of EAR) s = s.replace(a, b);
    let out = '';
    for (let i = 0; i < s.length && out.length < 14; ) {
      const c = /[mnprwy]/.test(s[i]) ? s[i++] : ''; if (c) while (s[i] === c) i++;
      if (/[aiueo]/.test(s[i] ?? '')) { const v = s[i++]; while (/[aiueo]/.test(s[i] ?? '')) i++; out += (c || (out ? 'w' : '')) + v; if (/[nmr]/.test(s[i] ?? '') && !/[aiueo]/.test(s[i + 1] ?? '')) { out += s[i] === 'm' ? 'n' : s[i]; i++; } } else if (c && i < s.length) out += c + 'u'; else if (c && out && /[aiueo]$/.test(out) && c === 'r') out += 'r'; else if (c && !out) out += c + 'u';
    }
    return out ? out[0].toUpperCase() + out.slice(1) : '';
  }).filter(Boolean).join(' ');
}

// ---------- counting in fours ----------
export function numberToBase4(n: number): number[] { n = Math.abs(Math.trunc(n)) || 0; const d: number[] = []; do { d.unshift(n % 4); n = Math.floor(n / 4); } while (n > 0); return d; }
/** 6 is a paw and two: pra-nyu. A smaller number in front multiplies, one behind adds. */
export function numberToNya(n: number): string {
  if (!Number.isFinite(n)) return DIGITS[0];
  if (!Number.isInteger(n)) { const [a, b] = String(Math.abs(n)).split('.'); return numberToNya(Number(a)) + '-yin-' + numberToNya(Number(b)); }
  n = Math.abs(n); if (n < 4) return DIGITS[n];
  const [size, name] = UNITS.find(([s]) => n >= s)!; const k = Math.floor(n / size), r = n % size;
  return (k > 1 ? numberToNya(k) + '-' : '') + name + (r ? '-' + numberToNya(r) : '');
}
export function nyaToNumber(s: string): number | null {
  if (s.includes('-yin-')) { const [a, b] = s.split('-yin-').map(nyaToNumber); return a === null || b === null ? null : Number(a + '.' + b); }
  const p = s.split('-');
  const val = (from: number, to: number): number => {
    if (to <= from) return 0; if (to - from === 1 && DIGITS.includes(p[from])) return DIGITS.indexOf(p[from]);
    let bi = -1, bs = 0; for (let i = from; i < to; i++) { const u = UNITS.find((x) => x[1] === p[i]); if (!u && !DIGITS.includes(p[i])) return NaN; if (u && u[0] > bs) { bs = u[0]; bi = i; } }
    return bi < 0 ? NaN : (bi === from ? 1 : val(from, bi)) * bs + val(bi + 1, to);
  };
  const v = val(0, p.length); return Number.isNaN(v) ? null : v;
}

// ---------- new words from old ones ----------
const PRE: [RegExp, string][] = [[/^(?:un|in|im|il|ir|dis|non)(?=...)/, 'ni'], [/^re(?=...)/, 'pe'], [/^(?:micro|mini)(?=...)/, 'pi'], [/^(?:super|mega|over)(?=...)/, 'wo'], [/^multi(?=...)/, 'mu'], [/^(?:under|sub)(?=...)/, 'mo'], [/^(?:inter|co)(?=...)/, 'we'], [/^bio(?=...)/, 'nu'], [/^geo(?=...)/, 'ru'], [/^hydro(?=...)/, 'wa'], [/^tele(?=...)/, 'ra'], [/^photo(?=...)/, 'ri'], [/^self(?=...)/, 'mi']];
const derived = new Map<string, { stem: string; pos: Pos | 'a' } | null>();
export function derive(w: string): { stem: string; pos: Pos | 'a' } | null {
  let r = derived.get(w); if (r !== undefined) return r;
  r = derive0(w, 0); if (r && rootsOf(r.stem).length > 5) r = null; derived.set(w, r); return r;
}
function derive0(w: string, depth: number): { stem: string; pos: Pos | 'a' } | null {
  const e = WORDS.get(w); if (depth && e) { const p = e.q ? 'q' : e.v ? 'v' : e.n ? 'n' : 'a'; return { stem: (e[p] ?? e.a)!, pos: p }; }
  if (depth > 2 || w.length < 4) return null;
  const forms = (x: string) => [x, x + 'e', x.replace(/i$/, 'y'), x.replace(/(.)\1$/, '$1'), x.replace(/bil$/, 'ble')];
  const get = (x: string, ...ps: Pos[]) => { for (const f of forms(x)) { const y = WORDS.get(f); if (y) for (const p of ps) if (y[p]) return y[p]!; } return null; };
  let m: RegExpMatchArray | null, s: string | null;
  if ((m = w.match(/^(.{3,})ly$/)) && (s = get(m[1], 'q') ?? get(m[1].replace(/i$/, 'y'), 'q'))) return { stem: s, pos: 'a' };
  if ((m = w.match(/^(.{3,})(?:less)$/)) && (s = get(m[1], 'n', 'v'))) return { stem: 'ni' + s, pos: 'q' };
  if ((m = w.match(/^(.{3,})(?:able|ible)$/)) && (s = get(m[1], 'v'))) return { stem: s + 'no', pos: 'q' };
  if ((m = w.match(/^(.{3,})(?:ness|ity|ment|ation|ition|tion|ion|sion|ance|ence|ship|hood|al|age|ure|dom)$/)) && (s = get(m[1], 'q', 'v', 'n'))) return { stem: s, pos: 'n' };
  if ((m = w.match(/^(.{3,})(?:er|or|ist|ian|ant|ent|eer)$/)) && (s = get(m[1], 'v', 'n'))) return { stem: s + (s.endsWith('mau') ? '' : 'mau'), pos: 'n' };
  if ((m = w.match(/^(.{3,})(?:ful|ous|ic|ical|ive|ish|y|al|ary|ern|en|some|like)$/)) && (s = get(m[1], 'n', 'v', 'q'))) return { stem: s, pos: 'q' };
  for (const [re, root] of PRE) if (re.test(w)) { const x = derive0(w.replace(re, '').replace(/^-/, ''), depth + 1); if (x && x.stem) return { stem: root + x.stem, pos: x.pos }; }
  for (let i = w.length - 3; i >= 3; i--) { const a = WORDS.get(w.slice(0, i)), b = WORDS.get(w.slice(i)); const x = a && (a.n ?? a.q ?? a.v), y = b && (b.n ?? b.v ?? b.q); if (x && y) return { stem: x + y, pos: b!.n ? 'n' : b!.v ? 'v' : 'q' }; }
  return null;
}
const reader = new Reader((w) => WORDS.get(w), derive);

// ---------- building words ----------
/** The order of verb endings, whatever the order in English. */
export const VERB_ORDER = ['mar', 'mir', 'wer', 'pur', 'wur', 'war', 'pir', 'wir', 'ner', 'nor', 'wor', 'per', 'por', 'rar', 'mur', 'ror', 'yor', 'mor', 'yar', 'nir', 'rur', 'yer', 'par', 'yur', 'nar', 'yir', 'rer'];
const ASPECT = new Set(['ror', 'yor', 'mor', 'yar']);
const rank = (e: string) => VERB_ORDER.indexOf(e);
export const make = (stem: string, pos: Pos, ends: string[] = [], en = '', o: { more?: boolean; long?: boolean } = {}): NyaWord =>
  ({ kind: 'word', roots: rootsOf(stem), pos, ends, en, more: o.more, long: o.long, text: glue(pitch(stem, pos, o.more, o.long), ends) });
const point = (base: string, ends: string[] = [], en = '', being = false): NyaWord => ({ kind: 'point', base, roots: being ? ['mau'] : [], ends, en, text: glue(base + (being ? 'mau' : ''), ends) });
const joint = (base: string, en = ''): NyaWord => ({ kind: 'joint', base, roots: [], ends: [], en, text: base });
const named = (en: string, ends: string[] = []): NyaWord => ({ kind: 'name', roots: [], ends, en, text: glue(loan(en) || 'Nya', ends, true) });
const count = (n: number, ends: string[] = [], en = String(n)): NyaWord => ({ kind: 'num', num: n, roots: [], ends, en, text: glue(numberToNya(n), ends, ends.length > 0) });
const last = (sense: string, force: string): NyaWord => ({ kind: 'end', sense, force, roots: [], ends: [], en: '', text: 'ny' + sense + force });
const punct = (text: string): NyaWord => ({ kind: 'punct', text, roots: [], ends: [], en: text });
/** A word written in the grammar's own syllables: 'mripon', 'mrupon wun', 'womu pon'. */
function small(s: string, more: string[] = [], en = ''): NyaWord {
  if (s === 'womu pon') return make('womupo', 'n', ['pon', ...more], en || 'everywhere');
  const m = s.replace(' ', '').match(/^(mr[iueao])(mau)?(.*)$/)!;
  return point(m[1], [...(m[3].match(/[mnprwy][aiueo][nrm]|pri|nyu/g) ?? []), ...more], en, !!m[2]);
}

interface Ctx { it: Class; prey?: Class }
const alive = (np?: NP): boolean => !!np && (!!np.pro ? np.pro !== 'it' && !/^mr[iueao]($|w|p|m(?!au))/.test(np.pro) : np.wh ? np.wh === 'who' || (np.wh === 'which' && !!np.lex?.stem && classOf(np.lex.stem) === 'live') : !!np.lex && (np.lex.stem ? classOf(np.lex.stem) === 'live' : /^[A-Z]/.test(np.lex.loan ?? '')));

function modifier(m: Mod, ends: string[], x: Ctx): NyaWord[] {
  if (m.kind === 'part') return clause(m.clause!, ['nar'], x);
  if (m.kind === 'num') return [count(m.num!, ['non'], String(m.num))];
  if (m.kind === 'name' || (m.lex && !m.lex.stem)) return [named(m.lex?.loan ?? m.lex?.w ?? '', ends)];
  if (m.kind === 'n') return [make(m.lex!.stem!, 'n', ends, m.lex!.w)];
  const out: NyaWord[] = [];
  if (m.deg === 'most') out.push(make('womu', 'n', ['win'], 'than all'));
  if (m.deg === 'how') out.push(point('mru', ['yen'], 'how'));
  out.push(make(m.lex!.stem!, 'q', m.too ? ['war', ...ends] : ends, m.lex!.w, { more: m.deg === 'more' || m.deg === 'most', long: m.very }));
  return out;
}

// Everything that belongs to a noun comes before it: the clause, the owner, the rest, the noun.
function noun(np: NP, ends: string[], x: Ctx): NyaWord[] {
  if (np.and?.length) {
    const all = [np, ...np.and.map((a) => a.np)], or = np.and.some((a) => a.or);
    return all.flatMap((n, i) => noun({ ...n, and: undefined }, i < all.length - 1 ? [or ? 'yin' : 'wen'] : ends, x));
  }
  if (np.box) return clause(np.box, [np.quote ? 'par' : 'yur', ...ends], x);
  const out: NyaWord[] = [];
  if (np.rel) out.push(...clause(np.rel.clause, ['nar'], x));
  const stem = np.lex?.stem;
  if (np.poss) out.push(...noun(np.poss, stem && OWN.has(stem) ? [] : ['non'], x));
  for (const g of np.gen) out.push(...noun(g.np, [...g.c.split(' ').filter(Boolean), 'non'], x));
  if (np.wh === 'which' && (np as NP & { howmany?: boolean }).howmany) out.push(point('mru', ['mun'], 'how many'));
  else if (np.wh === 'which') out.push(point('mru', [], 'which'));
  if (np.dem && (np.lex || np.num !== undefined)) out.push(point(np.dem, [], np.dem));
  for (const m of np.mods) if (np.lex || np.num !== undefined || m !== np.mods[np.mods.length - 1]) out.push(...modifier(m, [], x));
  if (np.raw) { out.push({ kind: 'raw', text: np.raw, roots: [], ends, en: np.raw }); if (ends.length) out[out.length - 1].text += '-' + glue('', ends); return out; }
  if (np.pro) {
    let p = np.pro;
    if (p.endsWith('*')) { out.push(p.startsWith('mrumau') ? make('womu', 'q', [], 'every') : make('womu', 'n', ends, 'everything')); if (p.startsWith('mrumau')) out.push(make('mau', 'n', ends, 'everyone')); return out; }
    if (/^mr/.test(p)) { out.push(small(p, ends, np.src)); return out; }
    if (p === 'self') p = 'mi'; if (p === 'each') return out;
    const pl = p.endsWith('mun'); if (pl) p = p.slice(0, -3);
    if (p === 'it') p = CLASSES[x.it].pro;
    out.push(make(p, 'n', pl ? ['mun', ...ends] : ends, np.src)); return out;
  }
  if (np.wh === 'who') { out.push(point('mru', ends, 'who', true)); return out; }
  if (np.wh === 'what') { out.push((np as NP & { howmany?: boolean }).howmany ? point('mru', ['mun', ...ends], 'how much') : point('mru', ends, 'what')); return out; }
  if (np.num !== undefined && np.lex) out.push(count(np.num));
  if (!np.lex) {
    if (np.num !== undefined) out.push(count(np.num, ends, np.src));
    else if (np.dem) out.push(point(np.dem, ends, np.src));
    else if (np.count !== undefined) out.push(point('mru', [DIGITS[np.count], ...ends], np.src));
    else if (np.mods.length) out.push(...modifier(np.mods[np.mods.length - 1], ends, x)); // "the young"
    else if (np.poss && out.length) { const o = out[out.length - 1]; o.ends = [...(o.ends.includes('non') ? o.ends : [...o.ends, 'non']), ...ends]; o.text = o.kind === 'word' ? glue(pitch(o.roots.join(''), 'n'), o.ends) : o.text; }
    else if (np.some) out.push(point('mru', ['wan', ...ends], np.src));
    return out;
  }
  const own = [...(np.dim ? ['pin'] : []), ...(np.count !== undefined ? [DIGITS[np.count]] : np.plural && np.num === undefined ? ['mun'] : []), ...(np.hon ? ['won'] : []), ...(np.some ? ['wan'] : []), ...ends];
  out.push(stem ? make(stem, 'n', own, np.lex.w) : named(np.lex.loan ?? np.lex.w, own));
  return out;
}

const caseOf = (o: Obl) => o.c.split(' ').filter(Boolean);
const timely = (o: Obl) => (o.clause ? 0 : o.word ? (/pen/.test(o.word) ? 1 : 2) : /pen/.test(o.c) ? 1 : 2);

/** One clause: scene, prey, cat, pounce. `link` is what ties it to whatever comes next. */
function clause(c: Clause, link: string[], x: Ctx): NyaWord[] {
  const out: NyaWord[] = [];
  if (c.next) { // did this and then did that
    const n = c.next, shared = n.ends.filter((e) => ASPECT.has(e));
    const first: Clause = { ...c, next: undefined, ends: c.ends.filter((e) => !(shared.includes(e) && ASPECT.has(e))) };
    out.push(...clause(first, n.join === 'or' ? ['yur', 'yin'] : ['rer'], x));
    out.push(...clause({ ...n, ev: n.ev ?? c.ev, imp: n.imp ?? c.imp, soft: n.soft ?? c.soft }, link, x)); return out;
  }
  for (const w of c.interj ?? []) {
    if (w === 'no') out.push(make('ni', 'q', [], 'no'));
    if (w === 'thanks') { const i = c.adv.findIndex((a) => a.stem === 'mu'); if (i >= 0) { c.adv.splice(i, 1); out.push(make('mu', 'q', ['yen'], 'much')); } }
    if (w === 'thanks') out.push(make('yonepa', 'v', [], 'thank'), joint('pru', 'thanks'));
    if (w === 'hello') out.push(joint('pru', 'hello'));
    if (w === 'bye') out.push(make('ra', 'v', [], 'leave'), joint('pru', 'goodbye'));
    if (w === 'ok') out.push(make('ne', 'q', [], 'good'));
  }
  if (c.join === 'but') out.push(joint('pro', 'but'));
  // its own tail: mì reme. English "its" leaves open whose it is; a cat means its own.
  const third = c.subj && !/^(mi|pami)/.test(c.subj.pro ?? '') && !c.subj.wh;
  const own = (np?: NP): void => { if (!np) return; const p = np.poss; if (third && p?.pro && /^(rami|it|ramimun)$/.test(p.pro) && !p.lex) { np.poss = undefined; np.mods = [{ kind: 'q', lex: { stem: 'mi', w: 'own' } }, ...np.mods]; } for (const a of np.and ?? []) own(a.np); };
  own(c.obj); for (const o of c.obl) { own(o.np); if (o.c === 'wen' && o.np && !o.np.and && c.verb && !alive(o.np)) o.c = 'men'; }
  const says = c.verb || c.q || c.pred || c.place;
  for (const l of c.loose) { out.push(...noun(l, [], x)); if (c.topic) { out.push(joint('pre', 'as for')); if (alive(l)) x.it = 'live'; else if (l.lex?.stem) x.it = classOf(l.lex.stem); } }
  // ---- the scene
  const by = c.obl.find((o) => o.c === 'by');
  const scene = c.obl.filter((o) => o !== by).map((o, i) => ({ o, i })).sort((a, b) => timely(a.o) - timely(b.o) || a.i - b.i);
  const place: NyaWord[] = [];
  const sky = (k?: Clause) => k?.subj?.pro === 'it' && /^(cold|hot|warm|dark|late|early|windy|sunny|wet)$/.test(k.q?.lex?.w ?? '');
  if (c.subj?.lex?.stem && scene.some(({ o }) => o.clause)) x.it = scene.some(({ o }) => sky(o.clause)) ? 'dot' : classOf(c.subj.lex.stem); // "it" in a clause up front looks ahead
  for (const { o } of scene) {
    if (o.clause) { const e = caseOf(o); place.push(...clause(o.clause, e[0] === 'yir' ? ['yir'] : e[0] === 'yur' ? ['yur'] : ['yur', ...e], x)); }
    else if (o.word) place.push(small(o.word, [], ''));
    else if (o.np) { if (o.ago) place.push(make('rape', 'q', [], 'ago')); place.push(...noun(o.np, o.np.through && o.c === 'pen' ? ['ren'] : caseOf(o), x)); }
  }
  if (!says) { // a heading, a label: no verb, so no hunt
    const np = c.subj ?? c.obj;
    if (np) { const e = scene.length && !c.obl.some((o) => o.clause || o.word); if (e) { for (const { o } of scene) out.push(...noun(o.np!, [...caseOf(o), 'non'], x)); } else out.push(...place); out.push(...noun(np, link.filter((l) => l[2] === 'n'), x)); }
    else out.push(...place);
    for (const a of c.adv) out.push(make(a.stem, 'q', ['yen'], a.w, { more: a.more }));
    return out;
  }
  if (c.obj?.box && c.subj?.lex?.stem) x.it = classOf(c.subj.lex.stem);
  if (c.obj?.box) out.push(...noun(c.obj, [], x)); // a box goes to the front, whatever is in it
  out.push(...place);
  // ---- the prey and the cat
  let prey = c.obj, cat = c.obj || c.gap === 'obj' ? c.subj : undefined;
  if (!prey && !cat) prey = c.subj;
  if (c.passive) { prey = c.subj ?? c.obj; cat = by?.np; }
  if (c.imp && c.subj && !c.obj) prey = c.subj;
  const agent = (np: NP) => noun(np, [c.accident || !(np.pro === 'it' ? x.it === 'live' : alive(np)) ? 'ren' : 'min'], x);
  const ends = [...c.ends]; if (c.neg && !(c.obj?.count === 0) && !ends.includes('nir')) ends.push('nir');
  if (c.imp || c.soft) ends.push(c.soft ? 'yer' : 'rur');
  const tail = [...new Set([...ends, ...link.filter((l) => l[2] === 'r')])].filter((e) => rank(e) >= 0).sort((a, b) => rank(a) - rank(b));
  const cases = link.filter((l) => rank(l) < 0);
  const next = x.it;
  if (c.pred && !c.verb && !c.q) { // X is a Y: as for X, a Y
    if (c.subj) out.push(...noun(c.subj, [], x), joint('pre', 'is'));
    const p = noun(c.pred, [], x); const w = p[p.length - 1]; w.ends = [...w.ends, ...tail, ...cases]; w.text = retext(w); out.push(...p);
    if (c.subj?.lex?.stem) x.it = classOf(c.subj.lex.stem);
    return out;
  }
  if (prey && !(prey === c.obj && prey.box)) out.push(...noun(prey, [], x));
  if (cat) out.push(...agent(cat));
  if (c.than) out.push(...noun(c.than, ['win'], x));
  for (const a of c.adv) if (a.most) out.push(make('womu', 'n', ['win'], 'than all'), make(a.stem, 'q', ['yen'], a.w, { more: true })); else if (a.stem) out.push(make(a.stem, 'q', ['yen'], a.w, { more: a.more }));
  // ---- the pounce
  if (c.q && !c.verb) {
    const all = [...((c.q as Mod & { also?: Mod[] }).also ?? [])]; const list = [c.q, ...all];
    list.forEach((m, i) => out.push(...modifier(m, i < list.length - 1 ? [...(c.neg ? ['nir'] : []), ...((c.q as Mod & { or?: boolean }).or ? ['yur', 'yin'] : ['rer'])] : [...tail, ...cases], x)));
    if (list.length === 1 && c.q.too) { const w = out[out.length - 1]; w.text = retext(w); }
  } else if (c.verb) {
    if (c.q) out.push(...modifier(c.q, ['yen'], x));
    if (c.verb.stem) out.push(make(c.verb.stem, 'v', [...tail, ...cases], c.verb.w)); else { const w = named(c.verb.loan ?? c.verb.w, [...tail, ...cases]); w.pos = 'v'; out.push(w); }
  } else out.push(make('po', 'v', [...tail, ...cases], 'be there'));
  x.it = prey?.lex?.stem ? classOf(prey.lex.stem) : prey?.box ? 'dot' : prey?.pro && prey.pro !== 'it' && prey.pro !== 'mi' && prey.pro !== 'pami' ? (alive(prey) ? 'live' : 'dot') : next;
  return out;
}
function retext(w: NyaWord): string {
  if (w.kind === 'word') return glue(pitch(w.roots.join(''), w.pos!, w.more, w.long), w.ends);
  if (w.kind === 'point') return glue(w.base! + (w.roots.length ? 'mau' : ''), w.ends);
  if (w.kind === 'name') return glue(loan(w.en) || 'Nya', w.ends, true);
  if (w.kind === 'num') return glue(numberToNya(w.num!), w.ends, w.ends.length > 0);
  return w.text;
}

/** English text -> Nya words, one sentence after another. */
export function toNya(text: string): NyaWord[][] {
  const x: Ctx = { it: 'dot' };
  return reader.read(text).map((s) => {
    const out: NyaWord[] = []; let ev = '', blink = false;
    const real = s.clauses;
    real.forEach((c, i) => {
      const n = real[i + 1]; const pred = c.verb || c.q || c.pred || c.place;
      const chain = n && pred && !c.box && (n.verb || n.q || n.pred || n.place) && n.join !== 'but' && n.join !== 'or';
      const or = !!c.box && !!c.verb && n?.join === 'or'; // to be or not to be
      const w = clause(c, chain ? ['rer'] : or ? ['yur', 'yin'] : [], x);
      out.push(...w); if (n && w.length && !or) out.push(punct(','));
      if (c.ev) ev = c.ev; if (c.blink && !c.imp) blink = true;
    });
    while (out.length && out[out.length - 1].text === ',') out.pop();
    if (blink) out.push(joint('pru', 'please'));
    // Nothing but small words ("About", "In the"): say what can be said rather than nothing.
    if (!out.length && s.raw) for (const w of s.raw.match(/[\p{L}\p{M}']+/gu) ?? []) { const c = CASES[w.toLowerCase()]; out.push(c ? make('mi', 'n', c.split(' '), w) : named(w)); }
    const stop = /[.!?\u2026]/.test(s.end);
    if (stop || ev) out.push(last(ev || 'a', s.end.includes('?') ? 'n' : s.end.includes('!') ? 'r' : ''));
    if (s.end) out.push(punct(s.end));
    return out;
  });
}
export const toNyaTokens = (text: string) => toNya(text).flat();
export const spell = (words: NyaWord[]) => words.map((w) => w.text).join(' ').replace(/ ([.,!?;:\u2026]+)/g, '$1');
export const translate = (text: string) => toNya(text).map(spell).join(' ');
