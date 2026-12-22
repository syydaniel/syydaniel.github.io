// Two languages, two addresses: English at the root, Chinese under /zh. Every page
// is built twice from one file, with both texts side by side: t('English', '中文').
export type Lang = 'en' | 'zh';
export type Loc = Record<Lang, string>;

export const langPaths = () => [
  { params: { lang: undefined }, props: { lang: 'en' as Lang } },
  { params: { lang: 'zh' }, props: { lang: 'zh' as Lang } }
];
export const to = (lang: Lang, path: string) => (lang === 'zh' ? `/zh${path}` : path);
export const pick = (lang: Lang) => (en: string, zh: string) => (lang === 'zh' ? zh : en);

export const NAV: { path: string; en: string; zh: string }[] = [
  { path: '/research/', en: 'Research', zh: '研究' },
  { path: '/photography/', en: 'Photographs', zh: '照片' },
  { path: '/films/', en: 'Videos', zh: '视频' },
  { path: '/places/', en: 'Places', zh: '足迹' },
  { path: '/notes/', en: 'Notes', zh: '随手写' },
  { path: '/about/', en: 'About', zh: '关于我' }
];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function month(lang: Lang, ym: string) {
  const [y, m] = ym.split('-').map(Number);
  if (!m) return lang === 'zh' ? `${y} 年` : String(y);
  return lang === 'zh' ? `${y} 年 ${m} 月` : `${MONTHS[m - 1]} ${y}`;
}
export function day(lang: Lang, ymd: string) {
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  return lang === 'zh' ? `${y} 年 ${m} 月 ${d} 日` : `${d} ${MONTHS[m - 1]} ${y}`;
}
