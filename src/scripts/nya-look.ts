// How a word looks on the page: a cat with its reading and its label, and the list
// that says what each part of the cat means. Used when the site is built and in the browser.
import { ROOTS, type NyaWord } from './nyalang.ts';
import { catSvg, markSvg } from './nya-script.ts';
import { gloss, parts, type ZhGloss } from './nya-read.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
type Two = [string, string];
const ON: Record<string, Two> = {
  min: ['a bell on the collar', '项圈上的铃铛'], won: ['a crown', '头顶的小王冠'], pin: ['the whole cat is smaller', '整只猫小一号'],
  pim: ['no face', '没有五官'], wun: ['one dot beside it', '旁边一个圆点'], nyu: ['one kitten beside it', '旁边一只小猫'], pri: ['two kittens beside it', '旁边两只小猫'], mun: ['three kittens beside it', '旁边三只小猫'],
  yan: ['a platform underfoot', '脚下的台子'], pon: ['a line underfoot', '脚下一条横线'], ron: ['an arrow to the right', '脚下往右的箭头'], ran: ['an arrow to the left', '脚下往左的箭头'], ren: ['a wavy line underfoot', '脚下的波浪线'],
  yon: ['a post at its side', '身边一根柱子'], mon: ['a table overhead', '头顶的桌子'], non: ['a leash to the next word', '牵着下一个词的绳子'], nar: ['a leash to the next word', '牵着下一个词的绳子'],
  yun: ['it sits in a box', '坐在盒子里'], yur: ['it stands in a box', '站在盒子里'], pen: ['a clock', '一只小钟'], rer: ['three dots underfoot', '脚下三个点'], yir: ['a forked road', '脚下的岔路'], yin: ['a forked road', '脚下的岔路'],
  yor: ['a flame at the tip of the tail', '尾巴尖上的火苗'], mor: ['the tail hangs down', '尾巴垂下来'], yar: ['the tail points up', '尾巴竖起来'], ror: ['the tail waves', '尾巴在甩'], mur: ['the tail loops', '尾巴打了个圈'],
  nir: ['struck through', '一道斜杠'], yer: ['eyes shut', '闭着眼']
};
const FACE: Record<string, Two> = { a: ['big eyes', '眼睛圆睁'], o: ['big ears', '耳朵很大'], e: ['a big nose', '鼻子很大'], i: ['long whiskers', '胡须很长'] };
const REACH: Record<string, Two> = { mri: ['the dot is under its paw', '点在爪子底下'], mre: ['the dot is a leap away', '点在一跳之外'], mra: ['the dot is behind glass', '点在玻璃那边'], mro: ['only an outline', '只剩一圈虚线'], mru: ['a question mark at its paw', '爪子前面是问号'] };
export interface Row { mark: string; s: string; means: string; where: string }

/** What there is to see on one cat. */
export function look(w: NyaWord, zh: boolean): Row[] {
  const L = (t?: Two) => (t ? t[zh ? 1 : 0] : ''); const rows: Row[] = [];
  const mark = (r: string) => (ROOTS[r] && r !== 'mau' ? markSvg(r, 26) : r === 'mau' ? markSvg('mau', 26) : '');
  if (w.kind === 'word') {
    const p = w.pos!; rows.push({ mark: '', s: L(p === 'n' ? ['level pitch', '平调'] : p === 'v' ? ['rising pitch', '升调'] : ['falling pitch', '降调']), means: L(p === 'n' ? ['a thing', '名词'] : p === 'v' ? ['a deed', '动词'] : ['a quality', '性质']), where: L(p === 'n' ? ['it sits', '端坐着'] : p === 'v' ? ['it pounces', '往左扑'] : ['it lies like a loaf', '趴成一条']) });
  }
  if (w.kind === 'name') rows.push({ mark: '', s: w.text.split('-')[0], means: L(['a name, only sound', '名字，只有声音']), where: L(['a blank name tag', '一块空白的名牌']) });
  let i = 0; const last = w.roots.length - 1;
  for (const p of parts(w, zh)) {
    const e = p.s.replace('-', ''); let where = '';
    if (p.role === 'root') { where = w.kind === 'point' ? L(['on its belly', '肚子上']) : i === last ? L(w.pos === 'v' || w.pos === 'q' ? ['on its side, large', '身子上，大'] : ['on its belly, large', '肚子上，大']) : L(['on the forehead, small', '额头上，小']); i++; }
    else if (p.role === 'end' && w.kind !== 'end') where = L(ON[e] ?? (e.endsWith('r') ? ['a small mark overhead', '头顶的小记号'] : ['a small mark at its feet', '脚边的小记号']));
    else if (w.kind === 'end') where = p.role === 'small' ? L(FACE[w.sense!]) : L(e === 'n' ? ['a raised paw', '举起一只爪子'] : ['fur on end', '炸毛']);
    else if (w.kind === 'num') where = '';
    else if (w.kind === 'point') where = L(REACH[w.base!]);
    else where = L(({ pre: ['two arrows', '两个箭头'], pro: ['an arrow turning back', '往回拐的箭头'], pru: ['eyes shut, and a heart', '闭着眼，旁边一颗心'] } as Record<string, Two>)[w.base!]);
    const r = p.role === 'root' ? p.s : p.role === 'end' && w.kind !== 'end' ? e.slice(0, -1) : '';
    rows.push({ mark: r && !/^(pim|wun|nyu|pri)$/.test(e) ? mark(r) : '', s: p.s, means: p.g + (p.long ? (zh ? `（${p.long}）` : ` (${p.long})`) : ''), where });
  }
  if (w.long) rows.push({ mark: '', s: L(['held vowel', '元音拖长']), means: L(['very', '很']), where: L(['the cat is longer', '猫变长了']) });
  if (w.more) rows.push({ mark: '', s: L(['said twice', '说两遍']), means: L(['more', '更']), where: L(['a second back behind it', '背后多一道弧']) });
  if (w.kind === 'num') rows.push({ mark: '', s: '', means: L(['one paw print for each digit in base four', '四进制的一位是一个爪印']), where: '' });
  return rows;
}
export const lookHtml = (w: NyaWord, zh: boolean) => look(w, zh).map((r) => `<li><span class="m">${r.mark}</span><b lang="x-nya">${esc(r.s)}</b><span>${esc(r.means)}</span><small>${esc(r.where)}</small></li>`).join('');

/** A line of Nya, one cell to a word. With `press` every cell is a button. */
export function strip(words: NyaWord[], zh: ZhGloss | null, size: number, press = false, on = -1): string {
  return words.map((w, i) => {
    if (w.kind === 'punct') return '';
    const tag = press ? 'button' : 'span';
    return `<${tag} class="cell"${press ? ` type="button" data-i="${i}" aria-pressed="${i === on}"` : ''}><span class="cat" aria-hidden="true">${catSvg(w, size, true)}</span><b lang="x-nya">${esc(w.text)}</b><small>${esc(gloss(w, zh))}</small></${tag}>`;
  }).join('');
}

/** Running text in which an ending or a last word (-yor, nya) is set in bold and never broken. */
export const forms = (s: string) => esc(s).replace(/(^|[^\w-])(-[mnprwy][a-z]{1,3}|ny[aoei])(?![a-z])/g, '$1<b class="form" lang="x-nya">$2</b>');
