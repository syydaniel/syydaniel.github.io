// The Chinese headings in one small file. Reads the built Chinese pages, gathers
// the characters set in the serif (headings, captions, the menu) and fetches a
// Noto Serif SC that holds only those. Run it after a build when headings change:
//
//   npm run build && node scripts/build-cjk-font.mjs
//
// The characters go out as one sorted list, so the request says nothing about what
// is written here; the ones in the name are already in the display subset.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const files = readdirSync('dist/zh', { recursive: true }).filter((f) => f.endsWith('.html')).map((f) => path.join('dist/zh', f));
const set = new Set();
const add = (s) => { for (const c of s) if (/[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(c)) set.add(c); };
for (const f of files) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<(h[1-3])\b[^>]*>([\s\S]*?)<\/\1>/g)) add(m[2].replace(/<[^>]+>/g, ''));
  for (const m of html.matchAll(/<(\w+)[^>]*class="[^"]*\bserif\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)) add(m[2].replace(/<[^>]+>/g, ''));
  for (const m of html.matchAll(/<dialog[^>]*id="menu"[\s\S]*?<\/dialog>/g)) add(m[0].replace(/<[^>]+>/g, ''));
  for (const m of html.matchAll(/id="(?:light|gallery)-data"[^>]*>([\s\S]*?)<\/script>/g)) for (const p of JSON.parse(m[1])) add((p.alt?.zh ?? p.alt) + (p.captionZh ?? ''));
}
for (const f of ['src/data/film-titles.ts']) if (process.argv.includes('--films')) add(readFileSync(f, 'utf8'));
for (const c of '沈亦旸') set.delete(c);
const text = [...set].sort().join('');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36';
const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@600&text=${encodeURIComponent(text)}`, { headers: { 'User-Agent': UA } })).text();
const url = css.match(/url\(([^)]+)\)/)?.[1];
if (!url) throw new Error('no font in the answer');
const font = Buffer.from(await (await fetch(url, { headers: { 'User-Agent': UA } })).arrayBuffer());
writeFileSync('public/fonts/noto-serif-sc-site-600.woff2', font);
console.log(set.size, 'characters,', Math.round(font.length / 1024), 'KB');
