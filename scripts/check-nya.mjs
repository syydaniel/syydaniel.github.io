// The dictionary, the grammar and the engine have to agree with each other.
//   node scripts/check-nya.mjs           check everything (under a second)
//   node scripts/check-nya.mjs --write   first rebuild public/nya-lexicon.json and src/data/nya-zh.json from
//                                        src/data/nya-lexicon.txt, and the examples and tables in the grammar
// Needs Node 22.18 or newer, which runs TypeScript as it is.
import fs from 'node:fs';
import { ROOTS } from '../src/data/nya-roots.ts';

const at = (p) => new URL('../' + p, import.meta.url);
const bad = []; const say = (m) => bad.push(m);

// ---------- 1. the dictionary ----------
const POS = { n: 'n', 'n*': 'n', v: 'v', q: 'q', a: 'a' };
export function parseLexicon(text) {
  const lex = { n: {}, v: {}, q: {}, a: {}, own: [] }, zh = { n: {}, v: {}, q: {} }, seen = new Map(), stems = new Set();
  text.split('\n').forEach((line, i) => {
    if (!line.trim() || line.startsWith('#')) return;
    const here = `nya-lexicon.txt:${i + 1}`;
    const [, stem, rest] = line.match(/^(\S+)\s+(.*)$/) ?? [];
    if (!stem || !/^(mau|[mnprwy][aiueo])+$/.test(stem)) return say(`${here} "${stem}" is not made of roots`);
    if (stems.has(stem)) say(`${here} "${stem}" has two lines: two meanings, one sound`); stems.add(stem);
    const roots = stem.match(/mau|[mnprwy][aiueo]/g);
    if (roots.length > 5) say(`${here} "${stem}" is longer than five roots`);
    for (const sense of rest.split('|')) {
      const m = sense.trim().match(/^(n\*|n|v|q|a) (.+?) ?=(.+)$/); if (!m) { say(`${here} cannot read "${sense}"`); continue; }
      const p = POS[m[1]], words = m[2].trim().split(/\s+/);
      if (p === 'q' && roots.length > 1 && roots.at(-1) === roots.at(-2)) say(`${here} quality "${stem}" would sound like a comparative`);
      if (lex[p][stem]) say(`${here} "${stem}" has two senses "${p}"`);
      for (const w of words) { const k = w + ' ' + p; if (seen.has(k)) say(`${here} "${w}" (${p}) is already ${seen.get(k)}`); seen.set(k, stem); }
      lex[p][stem] = words.join(' '); if (p !== 'a') zh[p][stem] = m[3].trim(); if (m[1] === 'n*') lex.own.push(stem);
    }
  });
  lex.own = lex.own.join(' ');
  return { lex, zh, stems: stems.size, words: new Set([...seen.keys()].map((k) => k.split(' ')[0])).size };
}
const { lex, zh, stems, words } = parseLexicon(fs.readFileSync(at('src/data/nya-lexicon.txt'), 'utf8'));
const built = [['public/nya-lexicon.json', JSON.stringify(lex)], ['src/data/nya-zh.json', JSON.stringify(zh)]];
if (process.argv.includes('--write')) for (const [p, s] of built) fs.writeFileSync(at(p), s + '\n');
for (const [p, s] of built) if (!fs.existsSync(at(p)) || fs.readFileSync(at(p), 'utf8').trim() !== s) say(`${p} is out of date: run node scripts/check-nya.mjs --write`);
for (const r of 'mnprwy') for (const v of 'aiueo') if (!ROOTS[r + v]) say(`no root "${r + v}"`);

console.log(`dictionary: ${stems} stems, ${words} English words`);

// ---------- 2. the grammar: every example is what the engine says ----------
const N = await import('../src/scripts/nyalang.ts'), R = await import('../src/scripts/nya-read.ts'), S = await import('../src/scripts/nya-script.ts');
const { STORY, STEPS, TRY } = await import('../src/data/nya-examples.ts');
N.mergeLexicon(lex);
const line = (en) => { const w = N.toNya(en).flat(); return [N.spell(w), w.filter((x) => x.kind !== 'punct').map((x) => R.gloss(x, zh)).join(' ')]; };
const cell = (e, x) => (x ? `\`-${e}\` ${x.zh}` : '');
const TABLES = {
  roots: () => ['| 词根 | 意思 | 名词词尾 | 动词词尾 |', '|---|---|---|---|', ...Object.entries(ROOTS).map(([r, x]) => `| \`${r}\` | ${x.zh} | ${cell(r + 'n', x.n)} | ${cell(r + 'r', x.r)} |`)],
  classes: () => ['| 类 | 代词 | 词根 |', '|---|---|---|', ...Object.entries(N.CLASSES).map(([k, c]) => `| ${c.zh} | \`${c.pro}\` | ${Object.keys(ROOTS).filter((r) => ROOTS[r].cls === k).map((r) => `\`${r}\``).join(' ')} |`)],
  verbs: () => [N.VERB_ORDER.map((e) => `\`-${e}\` ${ROOTS[e.slice(0, -1)].r.t}`).join(' → ')]
};
const file = at('docs/nya-grammar.md'); const doc = fs.readFileSync(file, 'utf8'); let examples = 0;
const right = doc.replace(/```nya\n([\s\S]*?)```/g, (_, body) => '```nya\n' + body.trim().split(/\n\s*\n/).map((b) => {
  const l = b.split('\n'), last = l.at(-1), en = last.split(' | ')[1]; examples++;
  if (!en) { say(`nya-grammar.md: no English in "${last}"`); return b; }
  const [nya, gl] = line(en.trim()); if (l[0] !== nya) say(`nya-grammar.md: "${en}" is now "${nya}", the page says "${l[0]}"`); else if (l[1] !== gl) say(`nya-grammar.md: "${nya}" is glossed "${gl}", the page says "${l[1]}"`);
  return [nya, gl, last].join('\n');
}).join('\n\n') + '\n```').replace(/<!-- nya:(\w+) -->[\s\S]*?<!-- \/nya:\1 -->/g, (_, k) => `<!-- nya:${k} -->\n${TABLES[k]().join('\n')}\n<!-- /nya:${k} -->`);
if (right !== doc) { if (process.argv.includes('--write')) fs.writeFileSync(file, right); else if (!bad.length) say('nya-grammar.md: a table is out of date, run with --write'); }
// every form quoted in the running text has to be a word of Nya, or an ending
const known = new Set([...N.VERB_ORDER, ...Object.keys(ROOTS).flatMap((r) => [ROOTS[r].n && r + 'n', ROOTS[r].r && r + 'r'].filter(Boolean)), 'pim', 'wun', 'nyu', 'pri', 'mun', 'ny', 'n', 'r', 'waromunyun']);
for (const [, q] of doc.replace(/```[\s\S]*?```/g, '').matchAll(/`([^`\n]+)`/g)) {
  if (/[.\/A-Z]|node/.test(q)) continue;
  for (const w of q.split(' ')) { const e = w.replace(/^-/, '').replace(/-$/, ''); if (known.has(e) || (w[0] === '-' && R.syllables(e).length && R.syllables(e).every((x) => known.has(x)))) continue; if (R.parseNya(w).bad.length) say(`nya-grammar.md: "${w}" is not a word`); }
}
console.log(`grammar: ${examples} examples`);

// ---------- 3. there and back: every word the engine makes comes apart into the same pieces ----------
const key = (w) => [w.kind, w.kind === 'name' || w.kind === 'raw' ? '' : w.roots.join(''), w.pos ?? '', w.base ?? '', w.num ?? '', w.sense ?? '', w.force ?? '', w.more ? '+' : '', w.long ? ':' : '', w.ends.join('.')].join('|');
const site = (dir) => fs.readdirSync(at(dir), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? site(dir + '/' + f.name) : /\.(astro|ts)$/.test(f.name) ? [dir + '/' + f.name] : []));
const texts = [...TRY, ...STORY.map((x) => x.en), ...STEPS.flatMap((x) => x.lines.map((l) => l.en)), ...[...doc.matchAll(/ \| ([A-Z][^|\n]*)$/gm)].map((m) => m[1])];
const own = texts.length; // then whatever English the site itself has between quotes: longer, wilder sentences
for (const f of [...site('src/pages'), ...site('src/components'), ...site('src/data')]) for (const m of fs.readFileSync(at(f), 'utf8').matchAll(/'((?:[A-Z][^'\n<>{}]*?) [^'\n<>{}]{8,}[.?!])'/g)) texts.push(m[1]);
const PRONOUNS = new Set(['pami', 'wemi', ...Object.values(N.CLASSES).map((c) => c.pro)]);
for (const p of PRONOUNS) if (N.glossOf(p, 'n')) say(`the pronoun "${p}" is also a noun: ${N.glossOf(p, 'n')}`);
let count = 0;
texts.forEach((en, i) => {
  let w; try { w = N.toNya(en).flat(); } catch (e) { return say(`"${en.slice(0, 60)}" stops the engine: ${e.message}`); }
  if (!w.length) return say(`"${en.slice(0, 60)}" gives nothing`);
  for (const x of w) { if (x.kind === 'punct' || x.kind === 'raw' || (x.kind === 'name' && !/^[A-Z]/.test(x.text))) continue; count++; const y = R.parseWord(x.text) ?? (x.kind === 'name' && / /.test(x.text) ? x : null); if (!y || (key(y) !== key(x) && x.kind !== 'name')) say(`"${x.text}" (from "${en.slice(0, 40)}") is read back as ${y ? key(y) : 'nothing'}, it was ${key(x)}`); if (x.kind === 'word' && i < own && !PRONOUNS.has(x.roots.join('')) && !N.glossOf(x.roots.join(''), x.pos) && !N.derive(x.en)) say(`"${x.text}" in an example is not in the dictionary`); }
});
const step = (n) => Math.max(1, Math.floor(n / 7)); for (let n = 0; n < 3e6; n += n < 5000 ? 1 : step(n)) if (N.nyaToNumber(N.numberToNya(n)) !== n) { say(`${n} counts to ${N.numberToNya(n)}, which is ${N.nyaToNumber(N.numberToNya(n))}`); break; }
console.log(`round trip: ${texts.length} texts, ${count} words`);

// ---------- 4. what the grammar promises, in one line each ----------
const FIXED = {
  'The cat sees the bird.': 'wumau maumin wí nya.', 'The bird sees the cat.': 'mau wumaumin wí nya.', 'The cat slept.': 'mau mómor nya.', 'Did the cat sleep?': 'mau mómor nyan?',
  'The cat did not sleep.': 'mau mómornir nya.', 'I study water and microplastics in rivers.': "waromun'yun wawen pininuma mimin wipé nya.", 'About': 'minan', 'Six cats': 'pra-nyu mau',
  'Because the cat was hungry, it ate everything.': 'mau nipùmoryurran womu ramimin púmor nya.', 'The cat that caught the bird is sleeping.': 'wumau yinómornar mau móror nya.',
  'Why don\'t you like dogs?': 'mrunen wopamaumun pamimin yenénir nyan?', 'Wait for me!': 'minen popérur nyar!',
  'Be quiet!': 'yepàrur nyar!', 'Never open that box!': 'mre yu yurámurnirrur nyar!',
  'The cat whose tail is long is mine.': 'reme rènar mau pre minon nya.', 'How much water does a cat drink?': 'mrumun wa maumin wapú nyan?',
  'The river is deeper than I thought.': 'waro mi newímoryurwin yuwawà nya.', 'The oldest cat sleeps the most.': 'womuwin wopepè mau womuwin mumùyen mó nya.',
  'There is a cat sleeping on my bed.': 'minon mopoyan mau móror nya.', 'Not all cats are black.': 'maumunwan nirìnir nya.',
  'My mother told me to feed the cat.': 'mau púmarrurpar minen mi numaumin pámor nya.', 'There are too many dogs.': 'mùwar wopamaumun pó nya.',
  'What is the cat doing?': 'mru maumin méror nyan?', 'I was born on 5 December 1999.': 'pra-pri-nyau-pri-pra-mrau-pri-pra-pri-non pri-pra-non moripenon pra-wun-non ripepen mi yunùmor nya.',
  'To sleep is to dream.': 'móyur pre mowíyur nya.', 'The cat ate too much.': 'mau púwarmor nya.',
  'We came home late.': 'neporon mimun ripemòyen mirómor nya.', 'I believe that cats can dream.': 'maumun mowínor nyi.',
  'This is the biggest cat I have ever seen.': 'mri pre mimin wíyornar womuwin wowò mau nya.', 'You don\'t have to go.': 'róyur pamimin punónir nya.',
  'Neither the cat nor the dog is hungry.': 'mauwen wopamau nipùnir nya.', 'We could hear the wind all night.': 'moren wu mimunmin nopánor nya.',
  'Water the plants, please.': 'nunumun wáyer nya.',
  'How much does the fish cost?': 'mrumun wamaumin nomamú nyan?',
  'My mother told me to eat.': 'púrurpar minen mi numaumin pámor nya.',
  'The cat said to the dog, "Go away!"': 'rárurpar wopamaunen maumin pámor nya.',
  'To be or not to be, that is the question.': 'póyuryin pónir, mre pre mepa nya.',
  'The cat told the dog not to sleep.': 'mónirrurpar wopamaunen maumin pámor nya.',
  'I drink water every day.': 'womù ripepen wa mimin wapú nya.',
  'Cats like water every day.': 'womù ripepen wa maumunmin yené nya.',
  'I study water every day.': 'womù ripepen wa mimin wipé nya.',
  'Give me water, please.': 'minen wa ranóyer nya.',
  'I eat fish every day.': 'womù ripepen wamau mimin pú nya.',
  'Fish need water to live.': 'wa nepóyur wamaumin punó nya.',
  'Water the plants.': 'nunumun wárur nya.',
  'I water the plants every day.': 'womù ripepen nunumun mimin wá nya.',
  'She waters the garden.': 'nenupo ramimin wá nya.',
  'I want to be a cat.': 'mauyur mimin roné nya.',
  'The cat sleeps during the day and hunts at night.': 'ripepen mau mórer mopen puró nya.',
  'I heard rain last night.': 'rapè mopen yawa mimin nopámor nya.',
  'The dog that barks at night is mine.': 'mopen wowopánar wopamau pre minon nya.',
  'Is there water in the river?': 'waroyun wa pó nyan?',
  'Did you see the cats yesterday?': 'raripepen maumun pamimin wímor nyan?',
  'Is the water warm?': 'wa yò nyan?',
  'Does the plan work?': 'yanewi mamé nyan?',
  'Should the cat rest?': 'mau pomówor nyan?'
};
// and the way back: a rough English line, which should still say the same thing
const BACK = {
  'Why don\'t you like dogs?': 'Why don\'t you like dogs?', 'The cat whose tail is long is mine.': 'The cat whose tail is long is mine.',
  'How much water does a cat drink?': 'How much water does the cat drink?', 'There is a cat sleeping on my bed.': 'The cat is sleeping on my bed.',
  'I was born on 5 December 1999.': 'I was born on 5 December 1999.', 'This is the biggest cat I have ever seen.': 'This is the biggest cat that I have seen.',
  'These cats are mine and those are yours.': 'These cats are mine and those are yours.', 'I made this film with my friends.': 'I made this video with my friends.',
  'How often does the cat eat?': 'How often does the cat eat?', 'He asked me where I lived.': 'He asked me where I lived.',
  'The cat no longer lives here.': 'The cat no longer lives here.',
  'How much does the fish cost?': 'How much does the fish cost?',
  'How many cats ate the fish?': 'How many cats ate the fish?',
  'My mother told me to eat.': 'My mother told me to eat.',
  'She asked me not to wake the cat.': 'She asked me not to wake the cat.',
  'To be or not to be, that is the question.': 'To be or not to be, that is a question.',
  'I want to be a cat because cats sleep a lot.': 'I want to be a cat because cats sleep a lot.',
  'I drink water every day.': 'I drink the water every day.',
  'Cats like water every day.': 'Cats like the water every day.',
  'I study water every day.': 'I learn the water every day.',
  'Give me water, please.': 'Please give the water to me.',
  'I eat fish every day.': 'I eat the fish every day.',
  'Fish need water to live.': 'The fish needs the water to live.',
  'Water the plants.': 'Water plants.',
  'Water the plants, please.': 'Please water plants.',
  'I water the plants every day.': 'I water plants every day.',
  'She waters the garden.': 'She waters the garden.',
  'I want to be a cat.': 'I want to be a cat.',
  'The cat sleeps during the day and hunts at night.': 'The cat sleeps at the day and then hunts at night.',
  'I heard rain last night.': 'I heard the rain last night.',
  'The dog that barks at night is mine.': 'The dog that barks at night is mine.',
  'Is there water in the river?': 'Is the water in the river?',
  'Did you see the cats yesterday?': 'Did you see cats yesterday?',
  'Is the water warm?': 'Is the water warm?',
  'Does the plan work?': 'Does the plan work?',
  'Should the cat rest?': 'Must the cat rest?'
};
for (const [en, nya] of Object.entries(FIXED)) if (N.translate(en) !== nya) say(`"${en}" is now "${N.translate(en)}", it should be "${nya}"`);
for (const [en, want] of Object.entries(BACK)) { const got = N.toNya(en).map((w) => R.toEnglish(w)).join(' '); if (got !== want) say(`"${en}" comes back as "${got}", it should be "${want}"`); }

// ---------- 5. words that are a noun and a verb: water, fish, play. The words around them must decide ----------
const OPEN = new Set('set run cost total watch find help cause notice'.split(' ')); // read either way in some of these
const both = { n: new Set(), v: new Set() };
for (const l of fs.readFileSync(at('src/data/nya-lexicon.txt'), 'utf8').split('\n')) for (const p of (l.match(/^[a-z]+  (.*)$/)?.[1] ?? '').split('|')) { const [k, ...w] = p.replace(/=.*/, '').trim().split(/\s+/); if (k in both) w.forEach((x) => both[k].add(x)); }
const twice = [...both.n].filter((w) => both.v.has(w) && /^[a-z]{3,}$/.test(w) && !OPEN.has(w));
const FRAMES = {
  N: ['I like W every day.', 'Give me W, please.', 'Cats need W to live.', 'The cat likes milk and W every day.', 'She wants W this morning.', 'Does the W work?', 'Is there W in the river?', 'Do you need W every day?', 'The cat sees the W and sleeps.'],
  VB: ['I W the plants every day.', 'W the plants, please.', 'The cat will W it.', 'My mother told me to W.', 'Do not W the cat.', 'I eat and W every day.', 'Can the cat W?', 'Did you W the plants yesterday?', 'Why do cats W?']
};
const { Reader } = await import('../src/scripts/nya-english.ts'), reader = new Reader(N.lookup, N.derive);
for (const [want, frames] of Object.entries(FRAMES)) for (const f of frames) { const parts = f.slice(0, -1).split(/ |(?=,)/), spot = parts.indexOf('W'); for (const w of twice) { const t = reader.tag(parts.map((x) => (x === 'W' ? w : x)), f.endsWith('?'), true)[spot].t; if (!want.includes(t)) say(`"${w}" is read as ${t} in "${f}"`); } }
console.log(`noun or verb: ${twice.length} words in ${FRAMES.N.length + FRAMES.VB.length} frames`);

// ---------- 6. the cats: a mark for every root, a different cat for every word ----------
for (const r of Object.keys(ROOTS)) if (!S.MARKS[r]) say(`root "${r}" has no mark`);
const cats = new Map(); let drawn = 0;
const draw = (w) => { const s = S.catSvg(w, 60); drawn++; if (/NaN|undefined/.test(s)) say(`the cat for "${w.text}" is broken`); if (cats.has(s) && cats.get(s) !== w.text) say(`"${w.text}" and "${cats.get(s)}" are the same cat`); cats.set(s, w.text); };
for (const k of N.stems()) { const [stem, pos] = k.split(' '); draw(N.make(stem, pos)); }
for (const r of Object.keys(ROOTS)) { if (ROOTS[r].n) draw(N.make('pimau', 'n', [r + 'n'])); if (ROOTS[r].r) draw(N.make('pumera', 'v', [r + 'r'])); }
for (const n of ['pim', 'wun', 'nyu', 'pri']) draw(N.make('pimau', 'n', [n])); for (const s of 'aoei') for (const f of ['', 'n', 'r']) draw(R.parseWord('ny' + s + f)); for (const w of ['mri', 'mre', 'mra', 'mro', 'mru', 'pre', 'pro', 'pru']) draw(R.parseWord(w));
console.log(`cats: ${drawn} drawn, no two alike`);
if (bad.length) { console.error(bad.map((b) => '  ✗ ' + b).join('\n')); console.error(`${bad.length} problems`); process.exitCode = 1; } else console.log('all good');
