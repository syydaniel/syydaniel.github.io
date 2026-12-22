// The syllables of Nya. There are 30 open syllables (six consonants, five vowels),
// and every one of them is a root with a meaning; `mau`, the cat, is the 31st.
// Close a root with -n and it becomes an ending for nouns; close it with -r and it
// becomes an ending for verbs. Fifteen syllables that begin with two consonants do
// the rest of the grammar, and all fifteen are used.
// Used by the engine, the cats, the page and scripts/check-nya.mjs.
export type Class = 'live' | 'perch' | 'toy' | 'dot';
/** g and t are the short labels under a word (English, Chinese); en and zh say it in full. */
export interface Gloss { g: string; t: string; en: string; zh: string }
export interface Root { cls: Class; en: string; zh: string; n?: Gloss; r?: Gloss }

const g = (g: string, t: string, en: string, zh: string): Gloss => ({ g, t, en, zh });

export const ROOTS: Record<string, Root> = {
  mi: { cls: 'live', en: 'self', zh: '自己', n: g('doer', '施', 'the one who does it, on purpose', '故意做这件事的'), r: g('self', '反身', 'to oneself', '对自己') },
  wa: { cls: 'dot', en: 'water', zh: '水', n: g('some', '些', 'some of', '一些'), r: g('too', '过头', 'too much', '过头') },
  ro: { cls: 'dot', en: 'go, flow', zh: '走，流', n: g('to', '往', 'to', '到、往'), r: g('ing', '正在', 'going on now', '正在') },
  wo: { cls: 'dot', en: 'big', zh: '大', n: g('sir', '尊', 'respected', '尊称'), r: g('must', '得', 'must', '必须') },
  pi: { cls: 'toy', en: 'small', zh: '小', n: g('little', '小', 'little', '小（爱称）'), r: g('bit', '一下', 'just, a bit', '一下、稍微') },
  wi: { cls: 'dot', en: 'see', zh: '看', n: g('than', '比', 'than', '比'), r: g('try', '试', 'try and see', '试试看') },
  ri: { cls: 'dot', en: 'light', zh: '光', n: g('as', '作', 'as', '作为') },
  ma: { cls: 'toy', en: 'made thing', zh: '造出来的东西', n: g('made.of', '料', 'made of', '用……做的'), r: g('make', '使', 'make someone do it', '让、使') },
  ni: { cls: 'dot', en: 'not', zh: '没有', n: g('without', '无', 'without', '没有、不带'), r: g('not', '不', 'not', '不') },
  po: { cls: 'perch', en: 'place', zh: '地方', n: g('at', '在', 'at', '在'), r: g('still', '还', 'keep on', '一直、还在') },
  nu: { cls: 'perch', en: 'life, plant', zh: '活，草木' },
  pe: { cls: 'dot', en: 'time, change', zh: '时间，变', n: g('when', '时', 'when', '……的时候'), r: g('begin', '起', 'begin', '开始') },
  mu: { cls: 'dot', en: 'many', zh: '多', n: g('many', '众', 'more than three', '四个以上'), r: g('often', '常', 'again and again', '经常、总是') },
  pa: { cls: 'dot', en: 'sound, speak', zh: '声音，说', n: g('hey', '喂', 'hey, you!', '喊名字'), r: g('quote', '引', 'said, quoted', '引述的话') },
  ne: { cls: 'dot', en: 'heart, feel', zh: '心', n: g('for', '为', 'for', '给、为了'), r: g('want', '想', 'want to', '想') },
  yu: { cls: 'perch', en: 'box, inside', zh: '盒子，里面', n: g('in', '里', 'in', '在里面'), r: g('box', '盒', 'a whole clause in a box', '把整句装进盒子') },
  re: { cls: 'toy', en: 'string, line', zh: '线', n: g('via', '经', 'through; by way of', '经过、经由'), r: g('then', '接', 'and then', '接着') },
  yi: { cls: 'toy', en: 'claw, split', zh: '爪，分开', n: g('or', '或', 'or; between', '或者、之间'), r: g('if', '若', 'if', '如果') },
  ya: { cls: 'perch', en: 'high, up', zh: '高处', n: g('on', '上', 'on, above', '在上面'), r: g('will', '将', 'about to, will', '要、将') },
  yo: { cls: 'dot', en: 'warm, fire', zh: '暖，火', n: g('beside', '旁', 'next to', '挨着'), r: g('warm', '温', 'done, and still warm', '刚做完，还热着') },
  mo: { cls: 'dot', en: 'dark, sleep', zh: '黑，睡', n: g('under', '下', 'under, behind', '在底下、背后'), r: g('cold', '凉', 'done, gone cold', '过去了，凉了') },
  pu: { cls: 'toy', en: 'food, eat', zh: '吃', r: g('all.up', '光', 'all of it, finished', '吃光、做完') },
  ru: { cls: 'perch', en: 'stone, ground', zh: '石头，地', n: g('against', '对', 'against', '顶着、对着'), r: g('do!', '令', 'do it!', '命令') },
  we: { cls: 'dot', en: 'together', zh: '一起', n: g('with', '和', 'with, and', '和'), r: g('each.other', '互', 'each other', '互相') },
  ye: { cls: 'perch', en: 'fur, soft', zh: '毛，软', n: g('like', '像', 'like, in that way', '像……那样'), r: g('please', '请', 'please do', '请') },
  na: { cls: 'toy', en: 'scent, trace', zh: '气味，痕迹', n: g('about', '关于', 'about', '关于'), r: g('that', '的', 'that, which', '……的（从句）') },
  no: { cls: 'toy', en: 'hold, have', zh: '叼住，有', n: g('of', '的', 'of', '的'), r: g('can', '能', 'can', '能、会') },
  ra: { cls: 'perch', en: 'out, away', zh: '外面', n: g('from', '从', 'from', '从'), r: g('no.more', '不再', 'no longer', '不再') },
  me: { cls: 'toy', en: 'paw, body, do', zh: '爪子，身体，做', n: g('using', '用', 'with, by means of', '用') },
  wu: { cls: 'dot', en: 'wind, empty', zh: '风，空', r: g('missed', '扑空', 'pounced and missed', '扑空，差一点') },
  mau: { cls: 'live', en: 'cat, being', zh: '猫，活物' }
};

// Counting: a paw holds none, one, two or three things. The same four words are the
// digits and the endings on a noun. `pim` is the only word that ends with the lips shut.
export const DIGITS = ['pim', 'wun', 'nyu', 'pri'];
export const UNITS: [number, string, Gloss][] = [
  [65536, 'prau', g('65536', '65536', '256 clowders', '256 群猫')],
  [256, 'nyau', g('256', '256', 'a clowder: sixteen cats', '一群：十六只猫')],
  [16, 'mrau', g('16', '16', 'a cat: four paws of four toes', '一只猫：四只爪，每只四趾')],
  [4, 'pra', g('4', '四', 'a paw: four toes', '一只爪：四趾')]
];
export const COUNT: Record<string, Gloss> = {
  pim: g('0', '零', 'none', '没有'), wun: g('1', '一', 'one', '一'), nyu: g('2', '二', 'two', '二'), pri: g('3', '三', 'three', '三')
};

// Pointing: the further away, the wider the mouth. `mru` points at nothing: a question.
export const POINT: Record<string, Gloss> = {
  mri: g('this', '这', 'this: under my paw', '这：爪子底下'),
  mre: g('that', '那', 'that: one leap away', '那：一跳够得着'),
  mra: g('yonder', '远那', 'yonder: only to look at', '那边：只能看着'),
  mro: g('absent', '不在的', 'the one that is not here', '不在眼前的那个'),
  mru: g('which', '哪', 'which? what?', '哪个？什么？')
};
export const JOINT: Record<string, Gloss> = {
  pre: g('as.for', '说到', 'as for', '说到'),
  pro: g('but', '可是', 'but', '可是'),
  pru: g('blink', '眨眼', 'a slow blink: kindly', '慢慢眨一下眼：客气')
};
// The last word of a sentence says how the cat knows, and what it wants from you.
export const SENSES: Record<string, Gloss> = {
  a: g('seen', '见', 'I know it, I saw it', '亲眼见的，确定'),
  o: g('heard', '听说', 'I heard it from someone', '听来的'),
  e: g('sniffed', '闻出', 'I worked it out from the traces', '闻出来的，推断'),
  i: g('felt', '也许', 'I feel it, perhaps', '胡须感觉到的，也许')
};
export const FORCE: Record<string, Gloss> = {
  '': g('', '', 'telling', '陈述'), n: g('?', '吗', 'asking', '问'), r: g('!', '！', 'insisting', '强调')
};
export const CLASSES: Record<Class, { en: string; zh: string; pro: string }> = {
  live: { en: 'alive', zh: '活的', pro: 'rami' },
  perch: { en: 'good to sit on', zh: '能趴的', pro: 'rapo' },
  toy: { en: 'can be pushed off a table', zh: '能从桌上推下去的', pro: 'rama' },
  dot: { en: 'can never be caught, like a red dot', zh: '怎么也抓不住的，像红点', pro: 'rari' }
};
