// The dictionary, fetched once for everything on the page that needs it.
import { mergeLexicon, type LexiconFile } from './nyalang';
import type { ZhGloss } from './nya-read';
export const isZh = document.documentElement.lang.startsWith('zh');
let zh: ZhGloss | null = null; export const zhGloss = () => zh;
export let lexicon: LexiconFile | null = null;
export const ready: Promise<void> = Promise.all([
  fetch('/nya-lexicon.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((l: LexiconFile) => { lexicon = l; mergeLexicon(l); }),
  isZh ? import('../data/nya-zh.json').then((m) => { zh = m.default as ZhGloss; }) : null
]).then(() => {});
