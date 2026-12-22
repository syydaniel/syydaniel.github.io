// 猫语: the English page, said in Nya and written in cats. Each run of text is put
// through the grammar, so the cats stand in Nya's order. Names wear a collar, numbers
// are paw prints, and anything marked data-plain stays as it is, so the page still works.
import { mergeLexicon } from './nyalang';
import { renderCatText } from './nya-script';

const SKIP = 'script, style, svg, textarea, input, select, canvas, [data-plain], [data-set-lang], .meta, .time, .no-cats, .nya-cat, .sr, .maplibregl-map';
export async function turnIntoCats() {
  const root = document.documentElement;
  root.dataset.cat = '';
  try { mergeLexicon(await (await fetch('/nya-lexicon.json')).json()); } catch {}
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (/[A-Za-z]{2}/.test(n.textContent ?? '') && !n.parentElement!.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)
  });
  const nodes: [Text, number][] = [];
  // measure everything first, then write: reading a style after a change makes the browser start over
  while (walk.nextNode()) { const n = walk.currentNode as Text; nodes.push([n, parseFloat(getComputedStyle(n.parentElement!).fontSize)]); }
  for (const [n, px] of nodes) {
    const text = n.textContent!.trim(), said = document.createElement('span'), cats = document.createElement('span');
    said.className = 'sr'; said.textContent = text; // a screen reader still hears the English
    cats.setAttribute('aria-hidden', 'true');
    cats.innerHTML = renderCatText(text, { size: Math.round(Math.min(64, px * 1.45)) });
    n.replaceWith(said, cats);
  }
}
