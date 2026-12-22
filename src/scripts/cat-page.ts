// 猫语: every English word on the page becomes one cat. Names, numbers and
// anything marked data-plain stay as they are, so the page can still be used.
import { mergeLexicon } from './nyalang';
import { renderCatText } from './nya-script';

const SKIP = 'script, style, svg, textarea, input, select, canvas, [data-plain], [data-set-lang], .meta, .time, .no-cats, .nya-cat, .maplibregl-map';
export async function turnIntoCats() {
  const root = document.documentElement;
  root.dataset.cat = '';
  try { mergeLexicon(await (await fetch('/nya-lexicon.json')).json()); } catch {}
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (/[A-Za-z]{2}/.test(n.textContent ?? '') && !n.parentElement!.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)
  });
  const nodes: Text[] = [];
  while (walk.nextNode()) nodes.push(walk.currentNode as Text);
  for (const n of nodes) {
    const px = parseFloat(getComputedStyle(n.parentElement!).fontSize);
    const span = document.createElement('span');
    span.setAttribute('aria-label', n.textContent!.trim());
    span.title = n.textContent!.trim();
    span.innerHTML = renderCatText(n.textContent!, { size: Math.round(Math.min(64, px * 1.45)) });
    n.replaceWith(span);
  }
}
