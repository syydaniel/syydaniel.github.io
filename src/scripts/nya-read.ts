// The other direction: Nya words back into their parts, and into plain English.
// Every word the engine makes can be taken apart again without a dictionary, because
// roots are open syllables and grammar is not; the dictionary only gives the meaning.
import { ROOTS, DIGITS, UNITS, COUNT, POINT, JOINT, SENSES, FORCE, CLASSES } from '../data/nya-roots.ts';
import { derive, glossOf, ownsBare, nyaToNumber, rootsOf, stems, type NyaWord } from './nyalang.ts';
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
const past = (v: string) => { const [a, ...r] = v.split(' '); return [PAST_OF[a]?.[0] ?? (a.endsWith('e') ? a + 'd' : /[^aeiou]y$/.test(a) ? a.slice(0, -1) + 'ied' : double(a) + 'ed'), ...r].join(' '); };
const part = (v: string) => { const [a, ...r] = v.split(' '); return [PAST_OF[a]?.[1] ?? past(a), ...r].join(' '); };
const ing = (v: string) => { const [a, ...r] = v.split(' '); return [(/[^e]e$/.test(a) && a !== 'be' ? a.slice(0, -1) : double(a)) + 'ing', ...r].join(' '); };
const plural = (n: string) => ({ person: 'people', child: 'children', mouse: 'mice', foot: 'feet', leaf: 'leaves', fish: 'fish', sheep: 'sheep', deer: 'deer', tooth: 'teeth', knife: 'knives', 'I': 'we' } as Record<string, string>)[n] ?? (/(s|x|ch|sh)$/.test(n) ? n + 'es' : /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : n + 's');
const MINE: Record<string, string> = { my: 'mine', your: 'yours', his: 'his', its: 'its', our: 'ours', their: 'theirs' };
const PREP: Record<string, string> = { wan: 'some of', ron: 'to', win: 'than', rin: 'as', man: 'made of', nin: 'without', pon: 'at', pen: 'at', nen: 'for', yun: 'in', ren: 'through', yan: 'on', yon: 'next to', mon: 'under', run: 'against', wen: 'with', yen: 'like', nan: 'about', ran: 'from', men: 'with', pan: 'hey', ranpen: 'after', ronpen: 'until', ninpen: 'before', yunron: 'into', yanron: 'onto', yinpon: 'between' };
const CONJ: Record<string, string> = { pen: 'when', ran: 'because', nen: 'so that', ranpen: 'after', ninpen: 'before', ronpen: 'until', run: 'although', pon: 'where', yen: 'as if', wen: 'with', nan: 'about', nin: 'without' };
const PRO: Record<string, [string, string, string]> = { mi: ['I', 'me', 'my'], pami: ['you', 'you', 'your'], rami: ['he', 'him', 'his'], rapo: ['it', 'it', 'its'], rama: ['it', 'it', 'its'], rari: ['it', 'it', 'its'], wemi: ['you and I', 'us', 'our'] };
const MANY: Record<string, [string, string, string]> = { mi: ['we', 'us', 'our'], rami: ['they', 'them', 'their'], rapo: ['they', 'them', 'their'], rama: ['they', 'them', 'their'], rari: ['they', 'them', 'their'], pami: ['you', 'you', 'your'] };
const ENDS_N = new Set(['pin', 'pim', 'wun', 'nyu', 'pri', 'mun', 'won', 'wan']);

interface Phrase { s: string; o: string; many?: boolean; me?: boolean; you?: boolean; whole?: boolean }
interface Frame { scene: string[]; prey?: Phrase; cat?: Phrase; adv: string[]; topic?: Phrase; mods: string[]; and: string[]; than?: string; most?: boolean; later?: string[] }
const fresh = (): Frame => ({ scene: [], adv: [], mods: [], and: [] });
const DEG: Record<string, [string, string]> = { good: ['better', 'best'], bad: ['worse', 'worst'], many: ['more', 'most'], few: ['fewer', 'fewest'], far: ['further', 'furthest'] };
const degree = (a: string, most?: boolean) => DEG[a]?.[most ? 1 : 0] ?? (a.length > 6 || a.includes(' ') || /(ful|ous|ing|ed|ent|ant|al|ic)$/.test(a) ? (most ? 'most ' : 'more ') + a : (a.endsWith('e') ? a.slice(0, -1) : /[^aeiou]y$/.test(a) ? a.slice(0, -1) + 'i' : double(a)) + (most ? 'est' : 'er'));
const quality = (w: NyaWord, most?: boolean) => (w.long ? 'very ' : '') + (w.more ? degree(word(w), most) : word(w));
const word = (w: NyaWord): string => { const s = w.roots.join(''); const a = w.roots.slice(0, -1).join(''); return glossOf(s, w.pos!) ?? (w.pos === 'n' && w.roots.length > 1 && w.roots[w.roots.length - 1] === 'mau' && glossOf(a, 'v') ? glossOf(a, 'v')!.replace(/e$/, '') + 'er' : undefined) ?? w.roots.map((r) => ROOTS[r].en.split(',')[0]).join('-'); };

function verbEn(w: NyaWord, f: Frame, asks: boolean, sub: string): { subj: string; verb: string } {
  w = { ...w, ends: [...w.ends, ...(f.later ?? [])] }; const e = new Set(w.ends), who = f.cat ?? f.prey; const adj = w.pos === 'q'; let v = adj ? quality(w, f.most) : w.pos === 'n' ? '' : w.kind === 'name' ? w.en : word(w);
  if (e.has('war')) v = 'too ' + v;
  const many = who?.many, I = who?.me, you = who?.you || many; const be = I ? 'am' : you ? 'are' : 'is', was = you ? 'were' : 'was';
  if (w.pos === 'v' && w.roots.join('') === 'po') v = 'be';
  let head = '', tail = v, form: 'fin' | 'base' | 'ing' | 'pp' = 'fin';
  const wrap = (a: string) => { tail = a + (adj || v === 'be' ? (v === 'be' ? 'be' : 'be ' + tail) : tail); v = tail; form = 'base'; };
  if (e.has('mar')) { tail = v = 'make ' + (f.prey?.o ?? 'someone') + ' ' + (adj ? word(w) : word(w)); }
  if (e.has('ner')) { wrap('want to '); } if (e.has('wir')) wrap('try to '); if (e.has('per')) wrap('begin to '); if (e.has('por')) { wrap('keep on '); tail = 'keep ' + (adj ? 'being ' + word(w) : ing(word(w))); v = tail; } if (e.has('rar')) { v = tail = 'stop ' + (adj ? 'being ' + word(w) : ing(word(w))); form = 'base'; } if (e.has('pur')) { v = tail = 'finish ' + ing(word(w)); form = 'base'; }
  const adjective = adj && form === 'fin' && !e.has('mar'); const not = e.has('nir') ? ' not' : '';
  const cop = adjective || w.pos === 'n' || v === 'be'; if (v === 'be') tail = '';
  if (e.has('rur')) return { subj: '', verb: (not ? "don't " : '') + (cop ? 'be ' + tail : v) }; if (e.has('yer')) return { subj: sub === 'you and I' ? "let's" : '', verb: (sub === 'you and I' ? '' : 'please ') + (not ? "don't " : '') + (cop ? 'be ' + tail : v) };
  const modal = e.has('yar') ? 'will' : e.has('nor') ? (e.has('mor') ? 'could' : 'can') : e.has('wor') ? 'must' : '';
  if (modal) { head = modal + not; form = 'base'; tail = cop ? 'be ' + tail : v; }
  else if (e.has('ror')) { head = (e.has('mor') ? was : be) + not; form = 'ing'; tail = cop ? 'being ' + tail : ing(v); }
  else if (e.has('yor')) { head = (many || I || you ? 'have' : 'has') + (e.has('mur') && not ? ' never' : not); tail = cop ? 'been ' + tail : part(v); }
  else if (cop) head = (e.has('mor') ? was : be) + not;
  else if (not || asks) { head = (e.has('mor') ? 'did' : many || I || you ? 'do' : 'does') + not; tail = v; }
  else tail = e.has('mor') ? past(v) : many || I || you ? v : [third(v.split(' ')[0]), ...v.split(' ').slice(1)].join(' ');
  if (e.has('mur') && !(e.has('yor') && not)) tail = 'often ' + tail; if (e.has('pir')) tail += ' for a bit'; if (e.has('wur')) tail = 'almost ' + tail;
  if (e.has('wer')) tail += ' each other'; if (e.has('mir')) tail += ' ' + (I ? 'myself' : many ? 'themselves' : 'itself');
  return { subj: '', verb: asks && head ? head + '\u0000' + tail : (head + ' ' + tail).trim() };
}

/** A rough English version of a line of Nya: the word order put back, nothing polished. */
export function toEnglish(words: NyaWord[]): string {
  let f = fresh(); let out = ''; let lead = ''; const last = words.find((w) => w.kind === 'end'); const asks = last?.force === 'n'; let hold: string[] = [];
  const list = words.filter((w) => w.kind !== 'end');
  const flush = () => { const bits = [...f.and, ...f.mods, f.prey?.o, f.cat?.o, ...f.adv, ...f.scene].filter(Boolean); if (bits.length) out += (out && !/\s$/.test(out) ? ' ' : '') + bits.join(' '); f = fresh(); };
  const put = (p: Phrase, ends: string[]) => {
    const cases = ends.filter((e) => !ENDS_N.has(e) && !e.endsWith('r'));
    if (f.and.length) { p = { s: [...f.and, p.s].join(' '), o: [...f.and, p.o].join(' '), many: / and /.test(f.and.join(' ') + ' ') || p.many }; f.and = []; }
    const c = cases.join('');
    if (p.whole) f.scene.push(p.o); else if (c === 'pen') f.scene.push((/^\d+$/.test(p.o) ? 'in ' : p.many ? 'for ' : /month|year|season|morning|evening|afternoon|summer|winter|spring|autumn/.test(p.o) ? 'in ' : 'at ') + p.o); else if (!c) f.prey = p; else if (c === 'min' || (c === 'ren' && f.prey)) f.cat = p; else if (c === 'wen' && !f.prey) f.and.push(p.o + ' and'); else if (c === 'yin') f.and.push(p.o + ' or');
    else if (c === 'win') { if (/everything$/.test(p.o)) f.most = true; else f.than = 'than ' + p.o; } else f.scene.push((PREP[c] ?? cases.map((x) => PREP[x] ?? '').join(' ')).trim() + ' ' + p.o);
  };
  for (let i = 0; i < list.length; i++) {
    const w = list[i], next = list[i + 1];
    if (w.kind === 'punct') { flush(); out = out.trimEnd() + w.text + ' '; continue; }
    if (w.kind === 'joint') { if (w.base === 'pre') { f.topic = f.prey; f.prey = undefined; } else if (w.base === 'pro') { flush(); out = out.trimEnd().replace(/,$/, '') + ', but '; } else if (!out && !f.prey && (!next || next.kind === 'punct')) out += 'hello'; else if (next && next.kind !== 'punct') lead = 'please, '; continue; }
    const isLast = !next || next.kind === 'punct' || next.kind === 'joint';
    const verbal = w.ends.some((e) => e.endsWith('r')) || w.pos === 'v' || (w.pos === 'q' && isLast && !w.ends.includes('yen')) || (!!f.topic && isLast);
    if (w.pos === 'q' && w.ends.includes('yen')) { f.adv.push(w.roots.join('') === 'we' ? 'also' : (w.more ? 'more ' : '') + word(w) + (w.more || ['fast', 'far', 'quick'].includes(word(w)) ? '' : 'ly')); continue; }
    if (verbal) {
      if (w.pos === 'n' || w.kind === 'point' || w.kind === 'name' && !w.pos && f.topic) { // as for X: a Y
        const t = f.topic, det = [...f.mods]; const p = phrase(w, det, next); if (w.ends.includes('non')) { const q = p.s.replace(/^I$/, 'my').replace(/^you$/, 'your').replace(/^he$/, 'his').replace(/^we$/, 'our').replace(/^they$/, 'their'); p.s = MINE[q] ?? q + "'s"; } const v = verbEn({ ...w, pos: 'n' }, { ...f, prey: t, cat: undefined }, asks, ''); const [h, r] = v.verb.split('\u0000');
        out += lead + (asks && /\b(what|who|which)\b/.test(p.s) ? `${p.s} ${v.verb.replace('\u0000', '')} ${t?.s ?? ''}` : asks && r !== undefined ? `${h} ${t?.s ?? ''} ${p.s}` : `${t?.s ?? ''} ${v.verb.replace('\u0000', '')} ${p.s}`) + ' '; lead = ''; f = fresh(); continue;
      }
      if (w.ends.includes('rer') && !w.ends.some((e) => /^(ror|mor|yor|yar)$/.test(e))) f.later = list.slice(i + 1).find((q) => q.ends.some((e) => e.endsWith('r')))?.ends.filter((e) => /^(mor|yar)$/.test(e));
      if (!f.prey && !f.cat && w.pos === 'v' && /^(rain|snow|thunder)$/.test(word(w))) f.prey = { s: 'it', o: 'it' };
      if (/^(give|say|tell|send|show|teach|ask)$/.test(word(w))) f.scene = f.scene.map((x) => x.replace(/^for /, 'to '));
      f.scene.reverse();
      const wh = asks && [f.prey?.o, f.cat?.s, ...f.scene].find((x) => /\b(what|who|which|where|when|why|how)\b/.test(x ?? ''));
      const caused = w.ends.includes('mar'), subj = f.cat ?? f.prey, obj = f.cat && !caused ? f.prey : undefined; const v = verbEn(w, f, asks && !(wh && wh === subj?.s), subj?.s ?? ''); const [h, r] = v.verb.split('\u0000');
      const imp = w.ends.includes('rur') || w.ends.includes('yer'); const o = imp ? (f.prey && subj?.s !== 'you and I' ? f.prey.o : '') : obj?.o ?? '';
      let s: string;
      const rest = [o, ...f.adv, f.than, ...f.scene].filter((x) => x && x !== wh);
      if (asks && r !== undefined) s = [wh && wh !== subj?.s ? wh : '', h, subj?.s, r, ...rest].filter(Boolean).join(' ');
      else s = [v.subj || (imp ? '' : subj?.s), v.verb.replace('\u0000', ' '), ...rest].filter(Boolean).join(' ');
      const box = w.ends.indexOf('yur') >= 0 ? 'yur' : w.ends.includes('par') ? 'par' : ''; const mods = f.mods;
      if (box) {
        const inWh = [f.prey?.o, f.cat?.s, ...f.scene].find((x) => /\b(what|who|which|where|when|why|how)\b/.test(x ?? ''));
        const bare = !f.cat && w.pos === 'v' && word(w) !== 'be' && !f.prey?.s.match(/^(I|you|he|we|they|it)$/); const c0 = w.ends.slice(w.ends.indexOf(box) + 1).filter((e) => e.endsWith('n')).join('');
        if (inWh) s = [inWh, inWh === subj?.s ? '' : subj?.s, v.verb.replace('\u0000', ' '), inWh === o ? '' : o, ...f.adv, ...f.scene.filter((x) => x !== inWh)].filter(Boolean).join(' ');
        else if (bare && (!f.prey || c0 === 'nen')) s = [c0 === 'nen' ? 'to ' + word(w) : ing(word(w)), f.prey?.o, ...f.adv, ...f.scene].filter(Boolean).join(' ');
        const plainBox = inWh || (bare && (!f.prey || c0 === 'nen')); const c = w.ends.slice(w.ends.indexOf(box) + 1).filter((e) => e.endsWith('n')).join(''); f = fresh(); f.mods = []; const that = plainBox ? s : 'that ' + s; if (!c) f.prey = { s: that, o: that }; else f.scene.push((c === 'nen' && plainBox ? '' : CONJ[c] ?? PREP[c] ?? '') + ' ' + s); hold = []; continue; }
      if (w.ends.includes('nar')) { const gapSubj = !!f.prey && !f.cat && w.pos === 'v' ? 'that ' + [v.verb.replace('\u0000', ' '), f.prey.o, ...f.scene].join(' ') : f.cat ? 'that ' + [f.cat.s, v.verb.replace('\u0000', ' '), f.prey?.o, ...f.scene].filter(Boolean).join(' ') : 'that ' + [v.verb.replace('\u0000', ' '), ...f.scene].join(' '); f = fresh(); f.mods = [...mods, '\u0001' + gapSubj]; continue; }
      if (w.ends.includes('yir')) { f = fresh(); lead = ''; out += 'if ' + s + ', '; continue; }
      out += lead + s + (w.ends.includes('rer') ? (next?.kind === 'punct' ? ' and ' : ' and then ') : ' '); lead = ''; if (w.ends.includes('rer') && next?.kind === 'punct') i++; f = fresh(); continue;
    }
    if (w.pos === 'q') { f.mods.push(quality(w, f.most)); f.most = false; continue; }
    if (w.kind === 'num' && !w.ends.length && next && !isLast) { f.mods.push(String(w.num)); continue; }
    if (w.kind === 'num' && w.ends[0] === 'non') { f.mods.push(String(w.num) + (['', 'st', 'nd', 'rd'][w.num!] ?? 'th')); continue; }
    if (w.kind === 'point' && w.base === 'mru' && !w.roots.length && w.ends.join() === 'mun' && next?.pos === 'n') { f.mods.push('how many'); continue; }
    if (w.kind === 'point' && !w.ends.length && !w.roots.length && next && (next.pos === 'n' || next.pos === 'q' || next.kind === 'num' || next.kind === 'name') && !isLast && !(next.pos === 'q' && next.ends.length) && !next.ends.some((e) => e === 'min' || e === 'ren' || e === 'win')) { f.mods.push(({ mri: 'this', mre: 'that', mra: 'that', mro: 'that', mru: 'which' } as Record<string, string>)[w.base!]); continue; }
    const p = phrase(w, f.mods, next); const cases = w.ends.filter((e) => !ENDS_N.has(e));
    if (cases[cases.length - 1] === 'non') { const c = cases.slice(0, -1).join(''); const stem = w.roots.join(''); const pr = w.kind === 'word' && (w.ends.includes('mun') ? MANY : PRO)[stem]; f.mods = c ? ['\u0001' + (PREP[c] ?? '') + ' ' + p.o] : [pr ? pr[2] : p.s + "'s"]; if (isLast) { f.prey = { s: pr ? pr[2] : p.s + "'s", o: '' }; f.mods = []; } continue; }
    if (!w.ends.length && f.prey && w.kind === 'word' && w.roots.join('') in PRO && next?.pos === 'n' && ownsBare(next.roots.join(''))) { f.mods = [PRO[w.roots.join('')][2]]; continue; }
    if (!cases.length && w.kind !== 'point' && next && !isLast && (next.pos === 'n' || next.kind === 'name') && !next.ends.some((e) => e === 'min' || e === 'ren' || e === 'win') && !w.ends.length) { const pr = w.kind === 'word' && PRO[w.roots.join('')]; f.mods = pr ? [pr[2]] : [...f.mods, w.kind === 'name' ? w.en : word(w)]; continue; }
    f.mods = []; put(p, w.ends);
  }
  if (lead && !out) out += lead; flush();
  const say = ({ o: 'I hear ', e: 'it looks as if ', i: 'maybe ' } as Record<string, string>)[last?.sense ?? ''] ?? '';
  if (/^leaves?[.!]?$/i.test(out.trim()) && words.some((w) => w.base === 'pru')) out = 'goodbye';
  let s = (say + out).replace(/\s+/g, ' ').replace(/ ([.,!?;:])/g, '$1').trim(); void hold;
  s = s.replace(/\bmore (many|much)\b/g, 'more'); return s.replace(/(^|[.!?] )([a-z])/g, (_, a, b) => a + b.toUpperCase());
}
function phrase(w: NyaWord, mods: string[], next?: NyaWord): Phrase {
  void next; const pre = mods.filter((m) => m[0] !== '\u0001').join(' '), post = mods.filter((m) => m[0] === '\u0001').map((m) => m.slice(1)).join(' ');
  const wrap = (s: string, det = true) => [det && pre ? pre : pre || '', s, post].filter(Boolean).join(' ');
  if (w.kind === 'point') {
    const c = w.ends.join(''); const k = w.base!;
    const t: Record<string, string> = { mripon: 'here', mrepon: 'there', mrapon: 'over there', mropon: 'there', mrupon: 'where', mripen: 'now', mropen: 'then', mrupen: 'when', mrunen: 'why', mrumen: 'how', mruyen: 'how', mruron: 'where', mrumun: 'how many', mruwun: 'something', mrupim: 'nothing' };
    const full = !w.roots.length && t[k + c.replace(/(min|ren)$/, '')]; const x = full || (w.roots.length ? (w.ends.includes('wun') ? 'someone' : w.ends.includes('pim') ? 'nobody' : k === 'mru' ? 'who' : 'this one') : ({ mri: 'this', mre: 'that', mra: 'that', mro: 'that', mru: 'what' } as Record<string, string>)[k]); return { s: wrap(x), o: wrap(x), whole: !!full && /(pon|pen|nen|men|yen|ron)$/.test(c), many: /how many/.test(x) };
  }
  if (w.kind === 'num') return { s: wrap(String(w.num)), o: wrap(String(w.num)), many: true };
  if (w.kind !== 'word') return { s: wrap(w.en), o: wrap(w.en) };
  const stem = w.roots.join(''), many = w.ends.some((e) => e === 'mun' || e === 'nyu' || e === 'pri') || /(^| )(\d{2,}|[2-9]|how many|many|few)( |$)/.test(pre);
  if (stem in PRO && w.pos === 'n') { const p = (w.ends.includes('mun') && MANY[stem]) || PRO[stem]; return { s: p[0], o: p[1], many: w.ends.includes('mun') || stem === 'wemi', me: p[0] === 'I', you: stem === 'pami' }; }
  let n = word(w); if (/^(today|yesterday|tomorrow|tonight|home)$/.test(n) && w.ends.some((e) => e === 'pen' || e === 'ron') && !pre) return { s: n, o: n, whole: true };
  if (stem === 'womu') return { s: wrap('everything'), o: wrap('everything') };
  if (many) n = plural(n); else if (/(^| )all$/.test(pre)) return { s: pre.replace(/all$/, 'every ') + n, o: pre.replace(/all$/, 'every ') + n }; if (w.ends.includes('pin')) n = 'little ' + n;
  const num = w.ends.includes('pim') ? 'no ' : w.ends.includes('wun') ? 'one ' : w.ends.includes('nyu') ? 'two ' : w.ends.includes('pri') ? 'three ' : w.ends.includes('wan') ? 'some ' : '';
  const theOne = !num && !/\b(this|that|which|my|your|his|its|our|their|all|\d+)\b|'s\b/.test(pre) && !many; void derive; void rootsOf; void stems; void CLASSES;
  if (/(^| )own$/.test(pre) && !num) return { s: `its ${pre} ${n}`, o: `its ${pre} ${n}`, many };
  const s = [num || (theOne ? 'the ' : ''), pre ? pre + ' ' : '', n, post ? ' ' + post : ''].join(''); return { s, o: s, many: many || /\b([2-9]|\d\d+|how many)\b/.test(pre) };
}
