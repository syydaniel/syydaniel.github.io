// The other direction: Nya words back into their parts, and into plain English.
// Every word the engine makes can be taken apart again without a dictionary, because
// roots are open syllables and grammar is not; the dictionary only gives the meaning.
import { ROOTS, DIGITS, UNITS, COUNT, POINT, JOINT, SENSES, FORCE, CLASSES } from '../data/nya-roots.ts';
import { classOf, derive, glossOf, ownsBare, nyaToNumber, rootsOf, stems, type NyaWord } from './nyalang.ts';
import { PAST_OF, type Pos } from './nya-english.ts';

const TONE: Record<string, [string, Pos]> = { á: ['a', 'v'], í: ['i', 'v'], ú: ['u', 'v'], é: ['e', 'v'], ó: ['o', 'v'], à: ['a', 'q'], ì: ['i', 'q'], ù: ['u', 'q'], è: ['e', 'q'], ò: ['o', 'q'] };
const DIGIT = new Set(DIGITS), UNIT = new Set(UNITS.map((u) => u[1]));

/** Cut a word into syllables: waromun'yun -> wa ro mun yun */
export function syllables(s: string): string[] {
  const out: string[] = []; const plain = (c: string) => TONE[c]?.[0] ?? c; let i = 0;
  const vowel = (c?: string) => !!c && 'aiueo'.includes(plain(c));
  while (i < s.length) {
    if (s[i] === "'" || s[i] === '-') { i++; continue; }
    const st = i; if (/^(ny|mr|pr)/.test(s.slice(i, i + 2))) i += 2; else if (/[mnprwy]/.test(s[i])) i++;
    if (!vowel(s[i])) return []; const v = plain(s[i]); i++;
    if (s[i] === v) i++; // held: wòo
    else if (v === 'a' && s[st] === 'm' && s[i] === 'u') i++;
    if (/[nrm]/.test(s[i] ?? '') && !vowel(s[i + 1]) && !/^(ny|mr)/.test(s.slice(i, i + 2))) i++;
    out.push(s.slice(st, i));
  }
  return out;
}
const isRoot = (y: string) => /^([mnprwy][aiueo]|mau)$/.test(y);

export function parseWord(raw: string): NyaWord | null {
  const w: NyaWord = { kind: 'word', text: raw, roots: [], ends: [], en: '' };
  if (/^[.,!?;:\u2026]+$/.test(raw)) return { ...w, kind: 'punct' };
  if (/^ny[aiueo][nr]?$/.test(raw) && raw !== 'nyu') return { ...w, kind: 'end', sense: raw[2], force: raw[3] ?? '' };
  if (raw in JOINT) return { ...w, kind: 'joint', base: raw };
  const parts = raw.split('-');
  if (DIGIT.has(parts[0]) || UNIT.has(parts[0])) {
    let k = parts.length; while (k > 1 && !(DIGIT.has(parts[k - 1]) || UNIT.has(parts[k - 1]))) k--;
    const n = nyaToNumber(parts.slice(0, k).join('-')); return n === null ? null : { ...w, kind: 'num', num: n, ends: parts.slice(k).flatMap(syllables), en: String(n) };
  }
  if (/^[A-Z]/.test(raw)) return { ...w, kind: 'name', en: parts[0], ends: parts.slice(1).flatMap(syllables) };
  const y = syllables(raw); if (!y.length) return null;
  if (y[0] in POINT || /^mr[iueao][nrm]?$/.test(y[0])) { const being = y[1] === 'mau'; return { ...w, kind: 'point', base: y[0].slice(0, 3), roots: being ? ['mau'] : [], ends: y.slice(being ? 2 : 1) }; }
  let pos: Pos = 'n', i = 0;
  for (; i < y.length; i++) {
    let r = y[i]; const t = [...r].find((c) => c in TONE); if (t) { r = r.replace(t, TONE[t][0]); pos = TONE[t][1]; }
    const held = r.match(/^([mnprwy])([aiueo])\2$/); if (held) { r = held[1] + held[2]; w.long = true; }
    if (!isRoot(r)) break; w.roots.push(r); if (t) { i++; break; }
  }
  w.pos = pos; w.ends = y.slice(i); const n = w.roots.length;
  if (!n || w.ends.some(isRoot)) return null;
  if (pos === 'q' && n > 1 && w.roots[n - 1] === w.roots[n - 2]) { w.roots.pop(); w.more = true; }
  return w;
}
/** A line of romanised Nya into words. `bad` are the ones that are not possible words of Nya. */
export function parseNya(text: string): { words: NyaWord[]; bad: string[] } {
  const words: NyaWord[] = [], bad: string[] = [];
  for (const t of text.replace(/[\u2018\u2019]/g, "'").match(/[^\s.,!?;:\u2026]+|[.,!?;:\u2026]+/g) ?? []) {
    let w = parseWord(t); if (!w && /^[A-Z]/.test(t)) w = parseWord(t.toLowerCase());
    const p = words[words.length - 1];
    if (w?.kind === 'name' && p?.kind === 'name' && !p.ends.length) { p.en += ' ' + w.en; p.text += ' ' + w.text; p.ends = w.ends; } else if (w) words.push(w); else bad.push(t);
  }
  return { words, bad };
}

// ---------- the labels under a word ----------
export type ZhGloss = Record<Pos, Record<string, string>>;
export interface Part { s: string; g: string; long: string; role: 'root' | 'end' | 'small' }
const endGloss = (e: string) => COUNT[e] ?? (e.endsWith('n') ? ROOTS[e.slice(0, -1)]?.n : ROOTS[e.slice(0, -1)]?.r);
const PRONOUN: Record<string, [string, string]> = { mi: ['I', '我'], pami: ['you', '你'], wemi: ['you and I', '咱们'], rami: ['he/she', '他/她'], rapo: ['it (a place)', '它（能趴的）'], rama: ['it (a thing)', '它（东西）'], rari: ['it (a red dot)', '它（抓不住的）'] };
export function meaning(w: NyaWord, zh?: ZhGloss | null): string {
  const stem = w.roots.join('');
  if (w.kind === 'word' && w.pos === 'n' && stem in PRONOUN) return PRONOUN[stem][zh ? 1 : 0];
  if (w.kind === 'word' && zh && !zh[w.pos!]?.[stem] && w.roots.length > 1) { const a = w.roots.slice(0, -1).join(''), l = w.roots[w.roots.length - 1]; const k = zh.v[a] ?? zh.n[a] ?? zh.q[a]; if (k) return k.split(/[，（]/)[0] + '·' + ROOTS[l].zh.split(/[，]/)[0]; }
  if (w.kind === 'word') { const m = zh ? zh[w.pos!]?.[stem]?.split(/[，（]/)[0] : (known(w.en, stem) ? (w.ends.some((e) => e in COUNT || e === 'mun' || e === 'pin') ? w.en.replace(/([^s])s$/, '$1') : w.en) : glossOf(stem, w.pos!)); return m || w.roots.map((r) => (zh ? ROOTS[r].zh : ROOTS[r].en).split(/[,，]/)[0]).join(zh ? '·' : '+'); }
  if (w.kind === 'point') { const g = POINT[w.base!]; return (zh ? g.t : g.g) + (w.roots.length ? (zh ? '·活物' : ' being') : ''); }
  if (w.kind === 'joint') { const g = JOINT[w.base!]; return zh ? g.t : g.g; }
  if (w.kind === 'end') { const a = SENSES[w.sense!], b = FORCE[w.force!]; return (zh ? a.t : a.g) + (w.force ? (zh ? '·' + b.t : b.g) : ''); }
  if (w.kind === 'num') return String(w.num);
  return w.en;
}
const known = (en: string, stem: string) => !!en && /^[a-z' -]+$/.test(en) && !!stem;
/** river-many-in */
export const gloss = (w: NyaWord, zh?: ZhGloss | null) => (w.kind === 'punct' ? w.text : [(w.long ? (zh ? '很' : 'very ') : '') + (w.more ? (zh ? '更' : 'more ') : '') + meaning(w, zh), ...w.ends.map((e) => { const g = endGloss(e); return g ? (zh ? g.t : g.g) : e; })].join('-'));
/** Every piece of a word with its meaning, for the panel that opens when a word is pressed. */
export function parts(w: NyaWord, zh: boolean): Part[] {
  const out: Part[] = []; const L = (g: { en: string; zh: string }) => (zh ? g.zh : g.en);
  if (w.kind === 'point') { out.push({ s: w.base!, g: L(POINT[w.base!]), long: '', role: 'small' }); }
  if (w.kind === 'joint') out.push({ s: w.base!, g: L(JOINT[w.base!]), long: '', role: 'small' });
  if (w.kind === 'end') { out.push({ s: 'ny' + w.sense, g: L(SENSES[w.sense!]), long: '', role: 'small' }); if (w.force) out.push({ s: '-' + w.force, g: L(FORCE[w.force]), long: '', role: 'end' }); }
  if (w.kind === 'num') for (const p of w.text.split('-').slice(0, w.text.split('-').length - w.ends.length)) { const u = UNITS.find((x) => x[1] === p); const g = u?.[2] ?? COUNT[p] ?? (p === 'yin' ? ROOTS.yi.n : null); if (g) out.push({ s: p, g: u ? `${u[0]}, ${L(g)}` : L(g), long: '', role: 'small' }); }
  for (const r of w.roots) out.push({ s: r, g: L(ROOTS[r]), long: '', role: 'root' });
  for (const e of w.ends) { const g = endGloss(e); if (g) { const root = ROOTS[e.slice(0, -1)]; out.push({ s: '-' + e, g: L(g), long: COUNT[e] || !root ? '' : `${e.slice(0, -1)} ${L(root)}`, role: 'end' }); } }
  return out;
}

// ---------- into English ----------
const third = (v: string) => (/(s|x|z|ch|sh|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v === 'have' ? 'has' : v + 's');
const double = (v: string) => (/^[^aeiou]*[aeiou][bdgklmnprt]$/.test(v) && !/(w|x|y)$/.test(v) ? v + v.slice(-1) : v);
const each = (f: (v: string) => string) => (v: string) => v.split(' or ').map(f).join(' or '); // ate or drank
const past = (v: string): string => { if (v.includes(' or ')) return each(past)(v); const [a, ...r] = v.split(' '); return [PAST_OF[a]?.[0] ?? (a.endsWith('e') ? a + 'd' : /[^aeiou]y$/.test(a) ? a.slice(0, -1) + 'ied' : double(a) + 'ed'), ...r].join(' '); };
const part = (v: string): string => { if (v.includes(' or ')) return each(part)(v); const [a, ...r] = v.split(' '); return [PAST_OF[a]?.[1] ?? past(a), ...r].join(' '); };
const ing = (v: string): string => { if (v.includes(' or ')) return each(ing)(v); const [a, ...r] = v.split(' '); return [(/[^e]e$/.test(a) && a !== 'be' ? a.slice(0, -1) : double(a)) + 'ing', ...r].join(' '); };
const plural = (n: string) => ({ person: 'people', child: 'children', mouse: 'mice', foot: 'feet', leaf: 'leaves', fish: 'fish', sheep: 'sheep', deer: 'deer', tooth: 'teeth', knife: 'knives', 'I': 'we' } as Record<string, string>)[n] ?? (/(s|x|ch|sh)$/.test(n) ? n + 'es' : /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : n + 's');
const MINE: Record<string, string> = { my: 'mine', your: 'yours', his: 'his', its: 'its', our: 'ours', their: 'theirs' };
const PREP: Record<string, string> = { wan: 'some of', ron: 'to', win: 'than', rin: 'as', man: 'made of', nin: 'without', pon: 'at', pen: 'at', nen: 'for', yun: 'in', ren: 'through', yan: 'on', yon: 'next to', mon: 'under', run: 'against', wen: 'with', yen: 'like', nan: 'about', ran: 'from', men: 'with', pan: 'hey', ranpen: 'after', ronpen: 'until', ninpen: 'before', yunron: 'into', yanron: 'onto', yinpon: 'between' };
const CONJ: Record<string, string> = { pen: 'when', ran: 'because', nen: 'so that', ranpen: 'after', ninpen: 'before', ronpen: 'until', run: 'although', pon: 'where', yen: 'as if', wen: 'with', nan: 'about', nin: 'without' };
const PRO: Record<string, [string, string, string]> = { mi: ['I', 'me', 'my'], pami: ['you', 'you', 'your'], rami: ['he', 'him', 'his'], rapo: ['it', 'it', 'its'], rama: ['it', 'it', 'its'], rari: ['it', 'it', 'its'], wemi: ['you and I', 'us', 'our'] };
const MANY: Record<string, [string, string, string]> = { mi: ['we', 'us', 'our'], rami: ['they', 'them', 'their'], rapo: ['they', 'them', 'their'], rama: ['they', 'them', 'their'], rari: ['they', 'them', 'their'], pami: ['you', 'you', 'your'] };
// Things do not eat or write: with one of these verbs and nobody named, they have it done to them.
const MONTH = 'January February March April May June July August September October November December'.split(' ');
const TEND = new Set('hunt feed water scare chase meet visit follow wake wash hold catch help touch'.split(' '));
const LIVE_TO = new Set('love like hate know help see hear hunt feed water scare chase meet visit follow trust understand remember forget wake wash hold catch touch'.split(' '));
const DONE_TO = new Set('write eat drink make break push pull see sell buy give close open wash build find take carry catch read use pay publish draw paint cook choose throw send show teach lose hold keep cut fix hide bring share collect measure study record print plan protect steal borrow bury cover count clean eat plant invent burn kick touch bite tell say tie fold sew squeeze owe order name call feed wear eat'.split(' '));
const ADVERB: Record<string, string> = { we: 'also', yu: 'inside', ra: 'away', ya: 'up', niya: 'down', mu: 'a lot', yumu: 'enough', ne: 'well', mi: 'only', peme: 'around', re: 'long', niwemi: 'alone', nine: 'badly' };
const short = (h: string) => h.replace(/^can not$/, "can't").replace(/^will not$/, "won't").replace(/^am not$/, "aren't").replace(/ not$/, "n't");
const a1 = (s: string) => (/\b(best|worst|most|only|same|\w{2,}est|\d+(st|nd|rd|th))\b/.test(s) ? s : s.replace(/^the (?=([a-z]))|(?<= (?:and|or) )the (?=([a-z])[a-z]*$)/g, (_, a, b) => ('aeiou'.includes(a ?? b) ? 'an ' : 'a ')));
/** Nya does not say he or she. If the English did, keep to it; otherwise "they". */
const pro = (w: NyaWord): [string, string, string] | undefined => {
  const st = w.roots.join(''); if (w.kind !== 'word' || w.pos !== 'n' || !(st in PRO)) return undefined;
  if (w.ends.includes('mun')) return MANY[st] ?? PRO[st];
  if (st !== 'rami') return PRO[st];
  const e = w.en.toLowerCase(); return /^(she|hers?)$/.test(e) ? ['she', 'her', 'her'] : /^(he|him|his)$/.test(e) ? PRO.rami : e === 'self' ? ['itself', 'itself', 'its'] : /^its?$/.test(e) ? ['it', 'it', 'its'] : MANY.rami;
};
const ENDS_N = new Set(['pin', 'pim', 'wun', 'nyu', 'pri', 'mun', 'won', 'wan']);

interface Phrase { s: string; o: string; many?: boolean; me?: boolean; you?: boolean; whole?: boolean; thing?: boolean; inf?: string; with?: boolean; pair?: boolean; box?: boolean }
interface Frame { scene: string[]; prey?: Phrase; cat?: Phrase; adv: string[]; topic?: Phrase; mods: string[]; and: string[]; than?: string; most?: boolean; later?: string[]; done?: boolean; outer?: Phrase; alt?: string; year?: string; causee?: string }
const fresh = (): Frame => ({ scene: [], adv: [], mods: [], and: [] });
const DEG: Record<string, [string, string]> = { good: ['better', 'best'], bad: ['worse', 'worst'], many: ['more', 'most'], few: ['fewer', 'fewest'], far: ['further', 'furthest'] };
const degree = (a: string, most?: boolean) => DEG[a]?.[most ? 1 : 0] ?? (a.length > 6 || a.includes(' ') || /(ful|ous|ing|ed|ent|ant|al|ic)$/.test(a) ? (most ? 'most ' : 'more ') + a : (a.endsWith('e') ? a.slice(0, -1) : /[^aeiou]y$/.test(a) ? a.slice(0, -1) + 'i' : double(a)) + (most ? 'est' : 'er'));
const quality = (w: NyaWord, most?: boolean) => (w.long ? 'very ' : '') + (w.more ? degree(word(w), most) : word(w));
const word = (w: NyaWord): string => { const s = w.roots.join(''); const a = w.roots.slice(0, -1).join(''); return glossOf(s, w.pos!) ?? (w.pos === 'n' && w.roots.length > 1 && w.roots[w.roots.length - 1] === 'mau' && glossOf(a, 'v') ? glossOf(a, 'v')!.replace(/e$/, '') + 'er' : undefined) ?? w.roots.map((r) => ROOTS[r].en.split(',')[0]).join('-'); };

function verbEn(w: NyaWord, f: Frame, asks: boolean, sub: string): { subj: string; verb: string } {
  w = { ...w, ends: [...w.ends, ...(f.later ?? [])] }; const e = new Set(w.ends), who = f.cat ?? f.prey; const adj = w.pos === 'q'; let v = adj ? quality(w, f.most) : w.pos === 'n' ? '' : w.kind === 'name' ? w.en : word(w);
  if (e.has('war') && adj) v = 'too ' + v; if (f.alt) v = f.alt + ' or ' + v;
  const many = who?.many, I = who?.me, you = who?.you || many; const be = I ? 'am' : you ? 'are' : 'is', was = you ? 'were' : 'was';
  if (w.pos === 'v' && w.roots.join('') === 'po') { v = 'be'; if (e.has('por')) { v = 'stay'; e.delete('por'); } }
  const never = e.has('mur') && e.has('nir') && !e.has('rur') && !e.has('yer'), used = e.has('mur') && e.has('mor') && !never && !e.has('ror') && !asks;
  let head = '', tail = v, form: 'fin' | 'base' | 'ing' | 'pp' = 'fin';
  const wrap = (a: string) => { tail = a + (adj || v === 'be' ? (v === 'be' ? 'be' : 'be ' + tail) : tail); v = tail; form = 'base'; };
  if (e.has('mar')) { tail = v = 'make ' + (f.causee ?? f.prey?.o ?? 'someone') + ' ' + (adj ? word(w) : word(w)); }
  if (e.has('ner')) { wrap('want to '); } if (e.has('wir')) wrap('try to '); if (e.has('per')) wrap('begin to '); const still = e.has('por') && (adj || e.has('ror')); if (still) { v = tail = adj ? 'still ' + v : v; } else if (e.has('por')) { wrap('keep on '); tail = 'keep ' + (adj ? 'being ' + word(w) : ing(word(w))); v = tail; } if (e.has('rar') && !e.has('mor') && !adj) { tail = v; } else if (e.has('rar')) { v = tail = 'stop ' + (adj ? 'being ' + word(w) : ing(word(w))); form = 'base'; } if (e.has('pur')) { v = tail = 'finish ' + ing(word(w)); form = 'base'; }
  const adjective = adj && form === 'fin' && !e.has('mar'); const not = e.has('nir') && !never ? ' not' : '';
  const cop = adjective || w.pos === 'n' || v === 'be' || !!f.done; if (v === 'be') tail = ''; if (f.done) tail = part(v);
  if (e.has('rur')) return { subj: '', verb: (e.has('mur') && not ? 'never ' : not ? "don't " : '') + (cop ? 'be ' + tail : v) }; if (e.has('yer')) return { subj: sub === 'you and I' ? "let's" : '', verb: (sub === 'you and I' ? '' : 'please ') + (not ? "don't " : '') + (cop ? 'be ' + tail : v) };
  if (e.has('wor') && e.has('mor')) return { subj: '', verb: asks ? 'did' + not + '\u0000have to ' + (cop ? 'be ' + tail : v) : (not ? 'did not have to ' : 'had to ') + (cop ? 'be ' + tail : v) };
  const modal = e.has('yar') ? 'will' : e.has('nor') ? (e.has('mor') ? 'could' : 'can') : e.has('wor') ? 'must' : '';
  if (modal) { head = modal + not; form = 'base'; tail = cop ? 'be ' + tail : v; }
  else if (e.has('ror')) { head = (e.has('mor') ? was : be) + not; form = 'ing'; tail = (still ? 'still ' : '') + (cop ? 'being ' + tail : ing(v)); }
  else if (e.has('yor')) { head = (many || I || you ? 'have' : 'has') + not; tail = cop ? 'been ' + tail : part(v); }
  else if (cop) head = (e.has('mor') ? was : be) + not;
  else if (not || asks) { head = (e.has('mor') ? 'did' : many || I || you ? 'do' : 'does') + not; tail = v; }
  else tail = e.has('mor') ? past(v) : many || I || you ? v : each((x) => [third(x.split(' ')[0]), ...x.split(' ').slice(1)].join(' '))(v);
  if (e.has('rar') && !e.has('mor') && !adj) tail = 'no longer ' + tail;
  if (used) { head = ''; tail = 'used to ' + (cop ? 'be ' + (f.done ? part(v) : v === 'be' ? '' : v) : v); } else if (never) tail = 'never ' + tail; else if (e.has('mur')) tail = 'often ' + tail; if (e.has('pir')) tail += ' for a bit'; if (e.has('wur')) tail = 'almost ' + tail;
  if (e.has('war') && !adj) tail += ' too much';
  if (e.has('wer')) tail += ' each other'; if (e.has('mir')) tail += (w.roots.join('') === 'powi' ? ' at ' : ' ') + (I ? 'myself' : many ? 'themselves' : 'itself');
  return { subj: '', verb: asks && head ? head + '\u0000' + tail : (head + ' ' + tail).trim() };
}

/** A rough English version of a line of Nya: the word order put back, nothing polished. */
export function toEnglish(words: NyaWord[]): string {
  let f = fresh(); let out = ''; let lead = ''; const last = words.find((w) => w.kind === 'end'); const asks = last?.force === 'n'; let hold: string[] = []; let before: Phrase | undefined;
  const list = words.filter((w) => w.kind !== 'end');
  const flush = () => { const bits = [...f.and, ...f.mods, f.prey?.o, f.cat?.o, ...f.adv, ...f.scene].filter(Boolean); if (bits.length) out += (out && !/\s$/.test(out) ? ' ' : '') + bits.join(' '); f = fresh(); };
  const put = (p: Phrase, ends: string[]) => {
    const cases = ends.filter((e) => !ENDS_N.has(e) && !e.endsWith('r'));
    if (f.and.length) { p = { s: [...f.and, p.s].join(' '), o: [...f.and, p.o].join(' '), many: / and /.test(f.and.join(' ') + ' ') || p.many }; f.and = []; }
    const c = cases.join('');
    if (p.whole) f.scene.push(p.o); else if (c === 'ren' && /^the (day|night|week|month|year|morning|evening|afternoon|summer|winter|spring|autumn)$/.test(p.o)) f.scene.push('all ' + p.o.slice(4)); else if ((c === 'ron' || c === 'pon') && p.o === 'the outside') f.scene.push('outside'); else if (c === 'pen') f.scene.push((/^\d+$/.test(p.o) ? 'in ' : p.many ? 'for ' : /month|year|season|morning|evening|afternoon|summer|winter|spring|autumn/.test(p.o) ? 'in ' : 'at ') + p.o); else if (!c) { if (f.prey) f.outer = f.prey; f.prey = p; } else if (c === 'min' || (c === 'ren' && f.prey)) f.cat = p; else if (c === 'wen' && !p.with && (!f.prey || p.pair)) f.and.push(p.o + ' and'); else if (c === 'yin') f.and.push(p.o + ' or');
    else if (c === 'win') { if (/everything$/.test(p.o)) f.most = true; else f.than = 'than ' + p.o; } else f.scene.push((PREP[c] ?? cases.map((x) => PREP[x] ?? '').join(' ')).trim() + ' ' + p.o);
  };
  /** "cat-or dog-doer": a list of doers starts here, so the noun before it is the prey */
  const doers = (j: number) => { while (list[j] && /^(yin|wen)$/.test(list[j].ends[list[j].ends.length - 1] ?? '')) j++; return !!list[j]?.ends.some((e) => e === 'min' || e === 'ren'); };
  // A clause that goes into another one: in a box, quoted, or after "if".
  const boxed = (w: NyaWord, s: string, bare = false): boolean => {
    if (w.ends.includes('yir')) { f = fresh(); lead = ''; out += 'if ' + s.trim() + ', '; return true; }
    const k = Math.max(w.ends.indexOf('yur'), w.ends.indexOf('par')); if (k < 0) return false;
    const c = w.ends.slice(k + 1).filter((e) => e.endsWith('n')).join(''), that = bare ? s : w.ends[k] === 'par' ? '"' + (w.ends.includes('rur') || w.ends.includes('yer') ? '\u0002' : '') + s.trim() + '"' : 'that ' + s;
    const outer = f.outer; f = fresh(); if (c) f.prey = outer; if (!c) f.prey = { s: that, o: that, box: true }; else if (c === 'win') f.than = 'than ' + s; else f.scene.push((c === 'nen' && bare ? '' : CONJ[c] ?? PREP[c] ?? '') + ' ' + s); return true;
  };
  for (let i = 0; i < list.length; i++) {
    const w = list[i], next = list[i + 1];
    if (w.kind === 'punct') { flush(); out = out.trimEnd() + w.text + ' '; continue; }
    if (w.kind === 'joint') { if (w.base === 'pru' && !out && !f.prey && next && next.kind !== 'punct' && !list.some((q) => q.pos === 'v' || q.pos === 'q')) { out = 'welcome '; continue; } if (w.base === 'pre') { f.topic = f.prey; f.prey = undefined; } else if (w.base === 'pro') { flush(); out = out.trimEnd().replace(/,$/, '') + ', but '; } else if (!out && !f.prey && (!next || next.kind === 'punct')) out += 'hello'; else if (next && next.kind !== 'punct') lead = 'please, '; continue; }
    const isLast = !next || next.kind === 'punct' || next.kind === 'joint';
    if (w.pos === 'q' && w.ends.join() === 'war' && next?.pos === 'n') { f.mods.push('too ' + word(w)); continue; }
    const verbal = w.ends.some((e) => e.endsWith('r')) || w.pos === 'v' || (w.pos === 'q' && isLast && !w.ends.includes('yen')) || (!!f.topic && isLast);
    if (w.pos === 'q' && w.ends.includes('yen') && w.more && f.most) { f.most = false; f.adv.push('the ' + degree(word(w), true)); continue; }
    if (w.pos === 'q' && w.ends.includes('yen')) { f.adv.push(!w.more && !w.long && ADVERB[w.roots.join('')] ? ADVERB[w.roots.join('')] : (w.more ? 'more ' : '') + word(w).replace(/([^aeiou])y$/, w.more ? '$1y' : '$1i') + (w.more || ['fast', 'far', 'quick', 'hard'].includes(word(w)) ? '' : 'ly')); continue; }
    if (w.pos === 'q' && w.ends.join() === 'yur,yin') { f.alt = quality(w); continue; } // hungry or tired
    if (w.pos === 'v' && w.ends.join() === 'yur,yin' && next?.pos === 'v' && !f.prey && !f.cat) { i++; out += `to ${word(w)} or ${next.ends.includes('nir') ? 'not ' : ''}to ${word(next)} `; continue; } // to be or not to be
    if (w.pos === 'v' && w.ends.slice(-2).join() === 'yur,yin' && next?.pos === 'v' && !f.cat && f.prey && !f.prey.box) { f.alt = word(w); continue; } // eats or sleeps
    if (verbal) {
      if (f.topic && isLast && w.pos === 'v' && w.ends.join() === 'yur') { const t = f.topic; out += `${t.s} is ${[ing(word(w)), f.prey?.o, ...f.scene].filter(Boolean).join(' ')} `; f = fresh(); continue; } // to sleep is to dream
      if (w.pos === 'n' || w.kind === 'point' || w.kind === 'name' && !w.pos && f.topic) { // as for X: a Y
        const t = f.topic, det = [...f.mods]; const p = phrase(w, det, next); if (w.ends.includes('non')) { const q = p.s.replace(/^I$/, 'my').replace(/^you$/, 'your').replace(/^he$/, 'his').replace(/^we$/, 'our').replace(/^they$/, 'their'); p.s = MINE[q] ?? q + "'s"; } const v = verbEn({ ...w, pos: 'n' }, { ...f, prey: t, cat: undefined }, asks, ''); const [h, r] = v.verb.split('\u0000');
        if (!f.most && !w.ends.includes('non')) p.s = a1(p.s); const where = f.scene.reverse().join(' ');
        const said = (asks && /\b(what|who|which|how many)\b/.test(p.s) ? `${p.s.replace(/^(?:a |the )?how many$/, 'how much')} ${v.verb.replace('\u0000', '')} ${t?.s ?? ''}` : asks && r !== undefined && !/\b(what|who|which)\b/.test(t?.s ?? '') ? `${h} ${t?.s ?? ''} ${p.s}` : `${t?.s ?? ''} ${v.verb.replace('\u0000', '')} ${p.s}`) + (where ? ' ' + where : '');
        if (boxed(w, said)) { if (!t && f.prey) f.prey.inf = 'to be ' + p.s + (where ? ' ' + where : ''); continue; } if (w.ends.includes('rer') && next?.kind === 'punct') i++; out += lead + said + (w.ends.includes('rer') ? ' and ' : ' '); lead = ''; f = fresh(); continue;
      }
      if (w.ends.includes('rer') && !w.ends.some((e) => /^(ror|mor|yor|yar)$/.test(e))) f.later = list.slice(i + 1).find((q) => q.ends.some((e) => e.endsWith('r')))?.ends.filter((e) => /^(mor|yar)$/.test(e));
      if (!f.prey && !f.cat && w.pos === 'v' && /^(rain|snow|thunder)$/.test(word(w))) f.prey = { s: 'it', o: 'it' };
      const act = w.pos === 'v' ? word(w) : '';
      if (before && !f.cat && (f.prey ? (f.prey.thing && DONE_TO.has(act)) || LIVE_TO.has(act) || (act === 'look' && !f.scene.some((x) => /^at /.test(x))) : true)) f.cat = { ...before, s: '', o: '' }; // jumped up and pushed the cup
      f.done = !!f.prey?.thing && !f.cat && DONE_TO.has(act) && !w.ends.includes('nar') && !w.ends.includes('mar') && !w.ends.includes('rur') && !w.ends.includes('yer');
      if (/^(give|say|tell|send|show|teach|ask|sell|bring|read|write|pay|lend|offer|explain|promise)$/.test(act)) f.scene = f.scene.map((x) => x.replace(/^for /, 'to '));
      if (w.ends.includes('mar') && f.prey) { const k = f.scene.findIndex((x) => /^(for|to) (?!how|what|which)/.test(x)); if (k >= 0) f.causee = f.scene.splice(k, 1)[0].replace(/^\w+ /, ''); } // for me, it: make see
      f.scene.reverse();
      const wh = asks && [f.prey?.box ? '' : f.prey?.o, f.cat?.s, ...f.scene].find((x) => !/^(when|where|because|after|before|until|if) \S/.test(x ?? '') && /\b(what|who|which|where|when|why|how)\b/.test(x ?? ''));
      const caused = w.ends.includes('mar'), subj = f.cat ?? f.prey, obj = f.cat && !caused ? f.prey : undefined; const v = verbEn(w, f, asks && !w.ends.some((e) => /^(yur|par|nar)$/.test(e)) && !(wh && wh === subj?.s), subj?.s ?? ''); const [h, r] = v.verb.split('\u0000');
      const imp = w.ends.includes('rur') || w.ends.includes('yer'); let o = f.causee ? f.prey!.o : imp && caused ? '' : imp ? (f.prey && subj?.s !== 'you and I' ? f.prey.o : '') : obj?.o ?? '';
      let s: string; if (/^(want|need|forget|remember|hope|decide|plan|promise|refuse|agree|like|love|hate|prefer|learn|try|intend|choose)$/.test(act) && f.prey?.inf && f.cat && (/^(want|need)$/.test(act) || /^to /.test(f.prey.inf))) o = f.prey.inf; if (act === 'have') o = a1(o); if (act === 'search' && o) o = 'for ' + o; if (act === 'look' && o && !/^(that|what|how|if) /.test(o)) o = 'at ' + o; if (subj?.many) f.adv = f.adv.map((x) => (x === 'also' ? 'together' : x)); if (w.ends.includes('nir')) o = o.replace(/^some /, 'any ');
      if (act === 'ask') o = o.replace(/^that /, 'if ');
      const quote = /^("|(that|if|where|what|who|when|why|how|which) )/.test(o) && act !== 'want', to = quote ? f.scene.filter((x) => /^to /.test(x)) : [];
      const rest = [...to, o, ...f.adv, f.than, ...f.scene.filter((x) => !to.includes(x))].filter((x) => x && x !== wh);
      const there = act === 'be' && w.roots.join('') === 'po' && !w.ends.includes('por') && !f.cat && /^(no|one|two|three|some|\d+|something|nothing|enough|too many|many|few) |^(something|nothing)$/.test(f.prey?.s ?? '');
      if (there) s = (asks && r !== undefined ? [h, 'there', r, f.prey!.s.replace(/^some /, 'any '), ...f.adv, ...f.scene] : ['there', v.verb.replace('\u0000', ' '), f.prey!.s.replace(/^one /, 'a '), ...f.adv, ...f.scene]).filter(Boolean).join(' ');
      else if (asks && r !== undefined && wh === 'how' && w.pos === 'q') s = ['how', r, short(h), subj?.s, ...rest].filter(Boolean).join(' ');
      else if (asks && r !== undefined && wh === 'how' && f.adv.length) s = ['how', f.adv[0], short(h), subj?.s, r, ...rest.filter((x) => x !== f.adv[0])].filter(Boolean).join(' ');
      else if (asks && r !== undefined) s = [wh && wh !== subj?.s ? wh : '', short(h), subj?.s, r, ...rest].filter(Boolean).join(' ');
      else s = [v.subj || (imp ? '' : subj?.s), v.verb.replace('\u0000', ' '), ...rest].filter(Boolean).join(' ');
      const box = w.ends.indexOf('yur') >= 0 ? 'yur' : w.ends.includes('par') ? 'par' : ''; const mods = f.mods;
      if (box) {
        const inWh = [f.prey?.box ? '' : f.prey?.o, f.cat?.s, ...f.scene].find((x) => /\b(what|who|which|where|when|why|how)\b/.test(x ?? ''));
        const judged = next?.pos === 'q' || next?.base === 'pre' || list[i + 1]?.kind === 'punct'; const bare = !f.cat && w.pos === 'v' && word(w) !== 'be' && !w.ends.some((e) => e === 'rur' || e === 'yer') && (!f.prey || !judged || DONE_TO.has(act) || LIVE_TO.has(act)) && !f.prey?.s.match(/^(I|you|he|we|they|it)$/); const c0 = w.ends.slice(w.ends.indexOf(box) + 1).filter((e) => e.endsWith('n')).join('');
        if (inWh) s = [inWh, inWh === subj?.s ? '' : subj?.s, v.verb.replace('\u0000', ' '), inWh === o ? '' : o, ...f.adv, ...f.scene.filter((x) => x !== inWh)].filter(Boolean).join(' ');
        else if (bare && (!f.prey || c0 === 'nen' || (judged && !c0))) s = [c0 === 'nen' ? 'to ' + word(w) : ing(word(w)), f.prey?.o, ...f.adv, ...f.scene].filter(Boolean).join(' ');
        const plainBox = !!inWh || (bare && (!f.prey || c0 === 'nen' || (judged && !c0)));
        const base = w.roots.join('') === 'po' && w.pos === 'v' ? (w.ends.includes('por') ? 'stay' : 'be') : w.pos === 'q' ? 'be ' + word(w) : word(w);
        const inf = subj && !plainBox && !w.ends.includes('mor') ? [subj.o, w.ends.includes('nir') ? 'not to' : 'to', base, o, ...f.adv, ...f.scene].filter(Boolean).join(' ') : undefined; const doing = !f.cat && !f.prey && !inWh && !c0 && w.pos === 'q' && !/(mor|yar|nir)/.test(w.ends.join()) ? 'to be ' + quality(w) : !f.cat && !inWh && !c0 && w.pos === 'v' && !/(mor|yar|nir)/.test(w.ends.join()) && (!f.prey || (f.prey.thing && DONE_TO.has(act)) || (TEND.has(act) && !/^(I|you|he|we|they|it)$/.test(f.prey.s))) ? ['to', word(w), f.prey?.o, ...f.adv, ...f.scene].filter(Boolean).join(' ') : undefined;
        boxed(w, s, plainBox); if (f.prey) f.prey.inf = doing ?? inf; void mods; hold = []; continue; }
      if (w.ends.includes('nar')) {
        const head = list.slice(i + 1).find((q) => q.pos === 'n'), many = !!head?.ends.some((e) => /^(mun|nyu|pri)$/.test(e)); if (!f.cat && many && !(w.pos === 'q' && f.prey)) v.verb = verbEn(w, { ...f, cat: { s: '', o: '', many } }, false, '').verb;
        const gapSubj = w.pos === 'q' && f.prey ? `whose ${f.prey.s.replace(/^the /, '')} ${v.verb.replace('\u0000', ' ')}` : !!f.prey && !f.cat && w.pos === 'v' ? 'that ' + [v.verb.replace('\u0000', ' '), f.prey.o, ...f.scene].join(' ') : f.cat ? 'that ' + [f.cat.s, v.verb.replace('\u0000', ' '), f.prey?.o, ...f.scene].filter(Boolean).join(' ') : 'that ' + [v.verb.replace('\u0000', ' '), ...f.scene].join(' '); const later = list.slice(i + 1).find((q) => q.pos === 'v'), keep = later?.roots.join('') === 'po' ? f.scene : [], topic = f.topic; f = fresh(); f.topic = topic; f.scene = keep; f.mods = [...mods, '\u0001' + (keep.length ? gapSubj.replace(' ' + keep.join(' '), '') : gapSubj)]; continue; }
      if (boxed(w, s)) continue;
      out += lead + s + (w.ends.includes('rer') ? (next?.kind === 'punct' || w.pos === 'q' ? ' and ' : ' and then ') : ' '); lead = ''; before = w.ends.includes('rer') && subj?.s && !subj.thing ? subj : undefined; if (w.ends.includes('rer') && next?.kind === 'punct') i++; f = fresh(); continue;
    }
    if (w.pos === 'q') { f.mods.push(quality(w, f.most)); f.most = false; continue; }
    if (w.kind === 'num' && !w.ends.length && next && !isLast && (next.pos === 'n' || next.pos === 'q' && !next.ends.some((e) => e.endsWith('r')) || next.kind === 'name' || next.kind === 'num')) { f.mods.push(String(w.num)); continue; }
    if (w.kind === 'num' && w.ends[0] === 'non' && w.num! > 1000) { f.year = String(w.num); continue; }
    if (w.kind === 'num' && w.ends[0] === 'non') { f.mods.push(String(w.num) + (['', 'st', 'nd', 'rd'][w.num!] ?? 'th')); continue; }
    if (w.kind === 'point' && w.base === 'mru' && !w.roots.length && w.ends.join() === 'mun' && next && (f.prey ? next.pos === 'n' : (next.pos === 'n' || next.kind === 'name') && next.ends.some((e) => e === 'min' || e === 'ren'))) { if (f.prey) f.mods.push('how many'); else f.prey = { s: 'how much', o: 'how much' }; continue; } // a doer comes next, so this is what was done to: how much
    if (w.kind === 'point' && w.base === 'mru' && !w.roots.length && w.ends.join() === 'mun' && next?.pos === 'n') { f.mods.push('how many'); continue; }
    if (w.kind === 'point' && !w.ends.length && !w.roots.length && next && (next.pos === 'n' || next.pos === 'q' || next.kind === 'num' || next.kind === 'name') && !isLast && !(next.pos === 'q' && (next.ends.length || i + 1 === list.length - 1)) && !next.ends.some((e) => e === 'min' || e === 'ren' || e === 'win')) { f.mods.push(({ mri: 'this', mre: 'that', mra: 'that', mro: 'that', mru: 'which' } as Record<string, string>)[w.base!]); continue; }
    if (w.kind === 'word' && w.roots.join('') === 'womu' && w.pos === 'n' && w.ends.join() === 'win') { f.most = true; continue; } // than all: the most
    const p = phrase(w, f.mods, next); const cases = w.ends.filter((e) => !ENDS_N.has(e));
    if (cases[cases.length - 1] === 'non') { const c = cases.slice(0, -1).join(''); const stem = w.roots.join(''); void stem; const pr = pro(w); f.mods = c ? ['\u0001' + (PREP[c] ?? '') + ' ' + p.o] : [pr ? pr[2] : p.s + "'s"]; if (isLast) { f.prey = { s: pr ? pr[2] : p.s + "'s", o: '' }; f.mods = []; } continue; }
    if (!w.ends.length && f.prey && w.kind === 'word' && w.roots.join('') in PRO && next?.pos === 'n' && ownsBare(next.roots.join(''))) { f.mods = [pro(w)![2]]; continue; }
    if (!cases.length && w.kind !== 'point' && next && !isLast && (next.pos === 'n' && !(next.roots.join('') in PRO) || next.kind === 'name') && !next.ends.some((e) => e === 'min' || e === 'ren' || e === 'win') && !w.ends.length && !doers(i + 1)) { const pr = pro(w), bare = next.kind === 'word' && ownsBare(next.roots.join('')), n = w.kind === 'name' ? w.en : word(w); f.mods = pr ? [pr[2]] : bare ? [phrase(w, f.mods).s + "'s"] : [...f.mods, n]; continue; }
    if (w.ends[w.ends.length - 1] === 'wen' && w.kind === 'word') { const head = list.slice(i + 1).find((q) => q.kind === 'word' && q.pos === 'n' && !q.ends.includes('non')); p.with = !!head && (classOf(head.roots.join('')) === 'live') !== (classOf(w.roots.join('')) === 'live'); p.pair = !!next && next.ends.includes('min'); } // with friends a film; but: people and cats
    f.mods = []; if (f.year) { p.o += ' in ' + f.year; p.s += ' in ' + f.year; f.year = undefined; } put(p, w.ends);
  }
  if (lead && !out) out += lead; flush();
  const say = ({ o: 'I hear ', e: 'it looks as if ', i: 'maybe ' } as Record<string, string>)[last?.sense ?? ''] ?? '';
  if (/^leaves?[.!]?$/i.test(out.trim()) && words.some((w) => w.base === 'pru')) out = 'goodbye';
  let s = (say + out).replace(/\s+/g, ' ').replace(/ ([.,!?;:])/g, '$1').trim(); void hold;
  // an order inside a quote: told me to eat
  s = s.replace(/\b(said to|asked to|asks? to|asked|asks?|says? to) ((?:the |my |your |his |her |our |their )?[\w']+) "\u0002(?:please )?(don't |never )?([^"]+)"/gi, (m, v, who, no, what) => /\b(I|me|my|mine|you|your|yours)\b/.test(what) ? m : `${{ 'said to': 'told', 'says to': 'tells', 'say to': 'tell' }[v as string] ?? v.replace(/ to$/, '')} ${who} ${no ? (no === 'never ' ? 'never ' : 'not ') : ''}to ${what}`).replace(/\u0002/g, '');
  s = s.replace(/\bmore (many|much)\b/g, 'more').replace(/\btwo all\b/g, 'both').replace(/\b(?:for|at|in) how many times?\b/gi, 'how often').replace(/\bhow much time (?=do|does|did)/gi, 'how many times ').replace(/\bfor two times\b/g, 'twice').replace(/\blifes\b/g, 'lives').replace(/\bcan not\b/g, 'cannot').replace(/\b(is|are|was|were|am) same\b/g, '$1 the same').replace(/\bfor one time\b/g, 'once').replace(/\b(?:at|in|for) every (?=day|night|week|month|year|morning|evening|summer|winter|spring|autumn|weekend)/g, 'every ').replace(/\b(?:in|at|on) this (?=morning|evening|afternoon|night|week|month|year)/g, 'this ').replace(/\b(?:(?:in|at|on|for) )?(?:the )?(?:ancient|future) (night|week|month|year|summer|winter|spring|autumn|weekend|century)\b/g, (m, t) => (/ancient/.test(m) ? 'last ' : 'next ') + t).replace(/\bafraid from\b/g, 'afraid of').replace(/\b(long|high|tall|deep|wide) through (\d+ \w+)/g, '$2 $1').replace(/\b(up|down) through the\b/g, '$1 the').replace(/\bbegin(s?) to be\b/g, 'become$1').replace(/\bbegan to be\b/g, 'became').replace(/\bwho's\b/g, 'whose').replace(/s's\b/g, "s'").replace(/\b(ask|asks|asked|tell|tells|told) to (?=(me|you|him|her|it|us|them|the|my|your)\b)/g, '$1 ').replace(/\b((?:the|my|your|his|her) \w+)'s half\b/g, 'half of $1').replace(/\bat the long time\b/g, 'for a long time').replace(/\bhow many (water|milk|food|money|time|rain|snow|tea|coffee|bread|fish)s?\b/g, (m, n) => (n === 'fish' ? m : 'how much ' + n)).replace(/\bwhich time\b/g, 'what time').replace(/\b(is|are|was|were) (\w+est|most \w+)(?=[.,!?]| in | of |$)/g, '$1 the $2'); s = s.replace(/\bin the (\d+)(?:st|nd|rd|th) month's (\d+)(?:st|nd|rd|th) day(?: in (\d+))?/g, (m, a, b, c) => (MONTH[a - 1] ? `on ${b} ${MONTH[a - 1]}${c ? ' ' + c : ''}` : m)).replace(/\bthe (\d+)(?:st|nd|rd|th) month\b(?!')/g, (m, a) => MONTH[a - 1] ?? m);
  return s.replace(/(^|[.!?] )([a-z])/g, (_, a, b) => a + b.toUpperCase());
}
function phrase(w: NyaWord, mods: string[], next?: NyaWord): Phrase {
  void next; const pre = mods.filter((m) => m[0] !== '\u0001').join(' '), post = mods.filter((m) => m[0] === '\u0001').map((m) => m.slice(1)).join(' ');
  const wrap = (s: string, det = true) => [det && pre ? pre : pre || '', s, post].filter(Boolean).join(' ');
  if (w.kind === 'point') {
    const c = w.ends.join(''); const k = w.base!;
    const t: Record<string, string> = { mripon: 'here', mrepon: 'there', mrapon: 'over there', mropon: 'there', mrupon: 'where', mripen: 'now', mropen: 'then', mrupen: 'when', mrunen: 'why', mrumen: 'how', mruyen: 'how', mroran: 'therefore', mruron: 'where', mrumun: 'how many', mruwun: 'something', mrupim: 'nothing' };
    const full = !w.roots.length && t[k + c.replace(/(min|ren)$/, '')]; const x = full || (w.roots.length ? (w.ends.includes('wun') ? 'someone' : w.ends.includes('pim') ? 'nobody' : k === 'mru' ? 'who' : 'this one') : ({ mri: w.ends.includes('mun') ? 'these' : 'this', mre: w.ends.includes('mun') ? 'those' : 'that', mra: 'that', mro: 'that', mru: 'what' } as Record<string, string>)[k]); return { s: wrap(x), o: wrap(x), whole: !!full && /(pon|pen|nen|men|yen|ron|ran)$/.test(c), many: /how many/.test(x) || w.ends.includes('mun') };
  }
  if (w.kind === 'num' && /'s$/.test(pre)) { const s = `${w.num} of ${pre.slice(0, -2)}`; return { s, o: s, many: w.num !== 1 }; }
  if (w.kind === 'num') return { s: wrap(String(w.num)), o: wrap(String(w.num)), many: true };
  if (w.kind !== 'word') return { s: wrap(w.en), o: wrap(w.en) };
  const stem = w.roots.join(''), many = w.ends.some((e) => e === 'mun' || e === 'nyu' || e === 'pri') || /(^| )(\d{2,}|[2-9]|how many|many|few)( |$)/.test(pre);
  const p = pro(w); if (p) { return { s: p[0], o: p[1], many: w.ends.includes('mun') || stem === 'wemi' || p[0] === 'they', me: p[0] === 'I', you: stem === 'pami' }; }
  if (many && /(^| )(this|that)( |$)/.test(pre)) return phrase(w, mods.map((m) => (m === 'this' ? 'these' : m === 'that' ? 'those' : m)), next);
  let n = word(w); if (/^(today|yesterday|tomorrow|tonight|home)$/.test(n) && (n !== 'home' || w.ends.some((e) => e === 'pon' || e === 'ron')) && !pre) return { s: n, o: n, whole: n !== 'home' || w.ends.length > 0 };
  if (n === 'night' && w.ends.join() === 'pen' && !pre) return { s: 'at night', o: 'at night', whole: true };
  if (stem === 'womu') return { s: wrap('everything'), o: wrap('everything') };
  if (many) n = plural(n); else if (/(^| )all$/.test(pre)) return { s: pre.replace(/all$/, 'every ') + n, o: pre.replace(/all$/, 'every ') + n }; if (w.ends.includes('pin')) n = 'little ' + n;
  const num = w.ends.includes('pim') ? 'no ' : w.ends.includes('wun') ? 'one ' : w.ends.includes('nyu') ? 'two ' : w.ends.includes('pri') ? 'three ' : w.ends.includes('wan') ? 'some ' : '';
  const theOne = !num && !/\b(this|that|these|those|which|enough|many|few|my|your|her|his|its|our|their|all|\d+)\b|'s\b/.test(pre) && !many; void derive; void rootsOf; void stems; void CLASSES;
  if (/(^| )own$/.test(pre) && !num) return { s: `its ${pre} ${n}`, o: `its ${pre} ${n}`, many };
  const s = [num || (theOne ? 'the ' : ''), pre ? pre + ' ' : '', n, post ? ' ' + post : ''].join(''); return { s, o: s, many: many || /\b([2-9]|\d\d+|how many)\b/.test(pre), thing: classOf(stem) !== 'live' };
}
