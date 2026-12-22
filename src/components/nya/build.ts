// The engine at build time, with the whole dictionary loaded.
// @ts-ignore the project has no @types/node
import fs from 'node:fs';
import { mergeLexicon, toNya, spell } from '../../scripts/nyalang.ts';
import zhGloss from '../../data/nya-zh.json';
mergeLexicon(JSON.parse(fs.readFileSync('public/nya-lexicon.json', 'utf8')));
export const ZH = zhGloss as import('../../scripts/nya-read.ts').ZhGloss;
export const nya = (en: string) => { const words = toNya(en).flat(); return { words, text: spell(words) }; };
