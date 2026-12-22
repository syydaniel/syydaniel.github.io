// The photographs by trip, newest first, with a line about each trip.
import { photos as all, type Photo } from './photos-loader';
import * as captions from './photo-captions';
import type { Lang, Loc } from '../lib/site';

export type Shot = Photo & { alt: Loc };
export const photos: Shot[] = all.map((p) => {
  const en = captions.en[p.id] ?? p.caption ?? p.location.name;
  return { ...p, alt: { en: en.replace(/\.$/, ''), zh: captions.zh[p.id] ?? en } };
});
export const shot = (id: string) => { const p = photos.find((x) => x.id === id); if (!p) throw new Error(`no photograph ${id}`); return p; };

export const placeZh: Record<string, string> = {
  'Vestmanna sea cliffs': '韦斯特曼纳海崖', 'Vestmanna, Streymoy': '韦斯特曼纳', Kalsoy: '卡尔斯岛', 'Kallur, Kalsoy': '卡尔斯岛', Vágar: '沃格岛', Nólsoy: '诺尔索伊岛', Streymoy: '斯特莱默岛',
  'Calatayud, Aragon': '卡拉塔尤德', 'Chã das Caldeiras, Fogo': '福戈岛', Paris: '巴黎', "Boulders Beach, Simon's Town": '西蒙镇，博尔德斯海滩', 'Table Mountain, Cape Town': '开普敦，桌山', Gansbaai: '甘斯拜',
  'Pinnacle Point, Mossel Bay': '莫塞尔湾', 'Mossel Bay': '莫塞尔湾', 'Plettenberg Bay': '普利登堡湾', Hermanus: '赫曼努斯', 'Longyearbyen, Svalbard': '斯瓦尔巴，朗伊尔城', Abisko: '阿比斯库', 'Swedish Lapland': '瑞典拉普兰', 'Kruger National Park': '克鲁格国家公园', Hoedspruit: '胡德斯普鲁特', Wageningen: '瓦赫宁根', 'Veluwemeer, Harderwijk': '费吕沃湖'
};
export const placeOf = (p: Photo, lang: Lang) => (lang === 'zh' ? placeZh[p.location.name] ?? p.location.name : p.location.name);

// `first` are the pictures shown before the rest is unfolded, in this order; the others follow by date.
interface Trip { id: string; of: (p: Photo) => boolean; name: Loc; when: Loc; note: Loc; first?: string[] }
const country = (c: string) => (p: Photo) => p.location.country === c;
const kruger = (p: Photo) => ['Kruger National Park', 'Hoedspruit'].includes(p.location.name);
const sky = (p: Photo) => p.id.startsWith('night-sky-');
const TRIPS: Trip[] = [
  { id: 'faroe', of: country('Faroe Islands'), name: { en: 'Faroe Islands', zh: '法罗群岛' }, when: { en: 'August 2026', zh: '2026 年 8 月' },
    note: { en: 'The last stop of my graduation trip. My diploma came along.', zh: '毕业旅行的最后一站，毕业证也带去了。' },
    first: ['dji_20260824141506_0364_d_1', 'dsc_2031', 'dji_20260824152947_0379_d', 'gap', 'dsc_1307-pano', 'lone-walker', 'two-sheep', 'dscn2296', 'yellow-coat', 'lit-cliff', 'back-to-back', 'walkers'].map((x) => `faroe-islands-${x}`) },
  { id: 'spain', of: country('Spain'), name: { en: 'Spain, for the eclipse', zh: '去西班牙看日食' }, when: { en: '12 August 2026', zh: '2026 年 8 月 12 日' },
    note: { en: 'I went to Calatayud for the total eclipse. It happened just before sunset, so the sun went down with a bite out of it.', zh: '专门去卡拉塔尤德看日全食。食甚的时候已经快日落了，太阳是缺着一块下山的。' },
    first: ['spain-dsc_8694', 'spain-dsc_9038', 'spain-diamond-ring', 'spain-dsc_8862', 'spain-perseid'] },
  { id: 'cape-verde', of: country('Cape Verde'), name: { en: 'Fogo, Cape Verde', zh: '佛得角，福戈岛' }, when: { en: 'July 2026', zh: '2026 年 7 月' },
    note: { en: 'There is a village inside the old crater, right at the foot of the volcano.', zh: '老火山口里面有个村子，出门就是火山。' },
    first: ['cape-verde-dji_20260718153648_0263_d', 'cape-verde-milky-way', 'cape-verde-cat', 'cape-verde-village-evening', 'cape-verde-village-road'] },
  { id: 'france', of: country('France'), name: { en: 'Paris', zh: '巴黎' }, when: { en: 'July 2026', zh: '2026 年 7 月' }, note: { en: 'A few days between South Africa and Cape Verde.', zh: '从南非去佛得角，中间在法国待了几天。' } },
  { id: 'south-africa', of: (p) => p.location.country === 'South Africa' && !kruger(p), name: { en: 'The Cape', zh: '南非的海边' }, when: { en: 'July 2026', zh: '2026 年 7 月' },
    note: { en: 'Along the coast from Plettenberg Bay to Cape Town, which is where the penguins live.', zh: '沿着海岸从普利登堡湾到开普敦，企鹅都在那边。' },
    first: ['dsc_4266', 'dsc_4799', 'penguins-huddle', 'dsc_2059', 'dsc_4276', 'penguin-feeding', 'milky-way', 'penguins-four', 'plett-sunrise'].map((x) => `south-africa-${x}`) },
  { id: 'kruger', of: kruger, name: { en: 'Kruger', zh: '克鲁格' }, when: { en: 'June 2026', zh: '2026 年 6 月' },
    note: { en: 'On 28 June I took 2,192 pictures between breakfast and midnight. Most of what I kept is here.', zh: '6 月 28 日一天，从早上八点多拍到半夜，2192 张。留下来的大多在这里。' },
    first: ['dsc_6096', 'mongooses', 'lion-river', 'dsc_6816', 'dsc_6160', 'hornbill-front', 'dsc_7126', 'vulture-red', 'leopard', 'dsc_0330', 'hyena-dusk', 'guineafowl'].map((x) => `south-africa-${x}`) },
  { id: 'svalbard', of: country('Norway'), name: { en: 'Longyearbyen, Svalbard', zh: '斯瓦尔巴，朗伊尔城' }, when: { en: '78° north', zh: '北纬 78 度' },
    note: { en: 'I went in 2025 and could not stop thinking about it, so I went back in June 2026.', zh: '2025 年去过一次，回来老惦记着，2026 年 6 月又去了。' },
    first: ['walrus', 'little-auk', 'arctic-fox', 'ptarmigan', 'cabins', 'reindeer', 'king-eider', 'svalsat', 'barnacle-goose'].map((x) => `svalbard-${x}`) },
  { id: 'netherlands', of: (p) => p.location.country === 'Netherlands' && !sky(p), name: { en: 'Around Wageningen', zh: '瓦赫宁根附近' }, when: { en: 'Spring 2026, mostly', zh: '大多是 2026 年春天' },
    note: { en: 'Close to home, while I was writing my thesis. There is a heronry with spoonbills in it.', zh: '写论文那段时间，在家附近拍的。那边有片林子，琵鹭和鸬鹚都在里面做窝。' },
    first: ['netherlands-dji_0116', 'netherlands-stonechat', 'wildlife-dsc_0010', 'netherlands-dji_0141-pano-2', 'netherlands-aurora', 'wildlife-dsc_9984', 'netherlands-lightning', 'wildlife-dsc_0137'] },
  { id: 'night-sky', of: sky, name: { en: 'Deep sky', zh: '深空' }, when: { en: 'Wageningen', zh: '瓦赫宁根' },
    note: { en: 'Each picture is many exposures added together. The Elephant’s Trunk is 177 of them, thirty seconds each.', zh: '都是很多张叠出来的。象鼻星云那张叠了 177 张，每张曝光 30 秒。' } },
  { id: 'sweden', of: country('Sweden'), name: { en: 'Aurora in Swedish Lapland', zh: '瑞典北边的极光' }, when: { en: 'New Year 2025', zh: '2025 年元旦前后' },
    note: { en: 'Seven nights in a row outside with a tripod. On New Year’s Eve I was up on the mountain above Abisko.', zh: '连着拍了七个晚上。跨年那晚在阿比斯库的山上。' },
    first: ['aurora-lake', 'aurora-curl', 'corona', 'aurora-deck', 'red-pillar', 'aurora-station', 'aurora-snow', 'hut'].map((x) => `sweden-${x}`) }
];
const taken = new Set<string>();
export const trips = TRIPS.map((t) => {
  const mine = photos.filter((p) => t.of(p) && !taken.has(p.id));
  mine.forEach((p) => taken.add(p.id));
  const lead = (t.first ?? []).map(shot);
  return { ...t, shots: [...lead, ...mine.filter((p) => !lead.includes(p))], open: lead.length || mine.length };
}).filter((t) => t.shots.length);
// A photograph from somewhere not in the list above still gets its place on the page.
for (const c of new Set(photos.filter((p) => !taken.has(p.id)).map((p) => p.location.country))) {
  const shots = photos.filter((p) => !taken.has(p.id) && p.location.country === c);
  trips.unshift({ id: c.toLowerCase().replace(/\W+/g, '-'), of: country(c), name: { en: c, zh: c }, when: { en: '', zh: '' }, note: { en: '', zh: '' }, shots, open: shots.length });
}
