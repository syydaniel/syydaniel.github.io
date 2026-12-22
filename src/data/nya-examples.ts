// Sentences used on the page. Only the English and the Chinese are written by hand:
// the Nya is made by the engine when the site is built, and scripts/check-nya.mjs
// makes sure every one of them can be read back.
import type { Loc } from '../lib/site';
export interface Example { en: string; zh: string }

export const TRY = [
  'I study water and microplastics in rivers.', 'The cat that caught the bird is sleeping.', 'I accidentally broke the cup.',
  'When it rains, the cats sleep under the table.', 'Maybe the dog ate my fish.', 'Please open the door.'
];

export const STORY: (Example & { cat: boolean })[] = [
  { cat: false, en: 'Who pushed the cup?', zh: '谁推了杯子？' },
  { cat: true, en: 'The cup fell.', zh: '杯子掉了。' },
  { cat: false, en: 'Did you touch the cup?', zh: '你碰杯子了吗？' },
  { cat: true, en: 'My tail touched the cup.', zh: '我的尾巴碰了它一下。' },
  { cat: false, en: 'The dog saw you.', zh: '狗看见你了。' },
  { cat: true, en: 'They say the dog is stupid.', zh: '听说那条狗很笨。' },
  { cat: false, en: 'I will buy a new cup.', zh: '我去买个新杯子。' },
  { cat: true, en: 'Please put the new cup on the edge.', zh: '新杯子请放在桌边上。' }
];

export const STEPS: { title: Loc; text: Loc; lines: Example[] }[] = [
  {
    title: { en: 'The prey comes first', zh: '先说猎物' },
    text: {
      en: 'A sentence runs in the order of a hunt. Look around, spot the prey, then the cat, then the pounce. The object is said before the subject, and the verb waits until everything else has been said.',
      zh: '一句话照着捕猎的次序来：先看看周围，再看见猎物，然后是猫，最后扑上去。所以宾语在前，主语在后，动词压在最后。'
    },
    lines: [{ en: 'The cat caught the bird on the roof.', zh: '猫在屋顶上抓住了鸟。' }]
  },
  {
    title: { en: 'On purpose, or not', zh: '是不是故意的' },
    text: {
      en: 'Whoever did it on purpose takes -min and wears a bell. Accidents, wind and tails take -ren, a wavy line underfoot. A bird that sings or a cat that sleeps does nothing to anyone, so it takes neither.',
      zh: '故意干的加 -min，猫字上戴个铃铛。不小心的、风吹的、尾巴扫的加 -ren，脚下画一条波浪线。鸟在唱、猫在睡，没碰着谁，就什么也不加。'
    },
    lines: [{ en: 'I broke the cup.', zh: '我把杯子打碎了。' }, { en: 'I accidentally broke the cup.', zh: '我不小心把杯子打碎了。' }]
  },
  {
    title: { en: 'Time has a temperature', zh: '时间有温度' },
    text: {
      en: 'There is no past tense. Something just finished is still warm, -yor, and the tail carries a small flame. Something that is over has gone cold, -mor, and the tail hangs down.',
      zh: '猫语没有过去式。刚做完的事还是温的，加 -yor，尾巴尖上有一小朵火苗。早就过去的凉了，加 -mor，尾巴垂下来。'
    },
    lines: [{ en: 'The cat has eaten the fish.', zh: '猫吃过鱼了。' }, { en: 'The cat ate the fish.', zh: '猫吃了那条鱼。' }]
  },
  {
    title: { en: 'Where did you hear that?', zh: '你怎么知道的' },
    text: {
      en: 'The last word of every sentence says where the news came from. With nya I know it or saw it, with nyo somebody told me, with nye I worked it out from the smell, and with nyi it is only a feeling in the whiskers. The face shows which: big eyes, big ears, a big nose, long whiskers.',
      zh: '每句话最后一个词交代消息的来源。nya 是亲眼看见的，nyo 是听来的，nye 是闻出来的，nyi 只是胡须有点感觉。看脸就知道：眼睛大、耳朵大、鼻子大，或者胡须特别长。'
    },
    lines: [{ en: 'They say the river is cold.', zh: '听说河水很冷。' }, { en: 'It seems the dog ate the fish.', zh: '看样子是狗把鱼吃了。' }, { en: 'Maybe it will rain.', zh: '可能要下雨。' }]
  },
  {
    title: { en: 'A sentence in a box', zh: '把句子装进盒子' },
    text: {
      en: 'Put -yur on the verb and the whole sentence climbs into a box. From then on it is a noun like any other. Somebody can know it, or it can take -pen and become a time.',
      zh: '动词后面加 -yur，整句话就钻进了盒子，变成一个名词。名词能做的它都能做，比如让谁知道它，或者再加个 -pen，表示那个时候。'
    },
    lines: [{ en: 'I know that the cat ate the fish.', zh: '我知道猫吃了鱼。' }, { en: 'When it rains, the cats sleep under the table.', zh: '下雨的时候，猫都睡在桌子底下。' }]
  },
  {
    title: { en: 'Four kinds of thing', zh: '东西分四种' },
    text: {
      en: 'Things are alive, or good to sit on, or can be pushed off a table, or can never be caught. The last root of a word tells you which, and each kind has its own word for “it”. A red dot belongs to the fourth.',
      zh: '活的，能趴的，能从桌上推下去的，还有怎么也抓不住的。看词的最后一个词根就知道归哪种，每种有自己的“它”。红点是第四种。'
    },
    lines: [{ en: 'The red dot disappeared. It is fast.', zh: '红点不见了。它很快。' }]
  },
  {
    title: { en: 'Longer means more', zh: '拖长就是“很”' },
    text: {
      en: 'Hold the vowel for “very”, and the cat itself gets longer. Say the last root twice for “more”.',
      zh: '元音拖长是“很”，画出来的猫也跟着变长。最后一个词根说两遍是“更”。'
    },
    lines: [{ en: 'The fish is very cold.', zh: '鱼很冷。' }, { en: 'The fish is colder than the water.', zh: '鱼比水还冷。' }]
  },
  {
    title: { en: 'Counting on paws', zh: '用爪子数数' },
    text: {
      en: 'A paw has four toes, a cat has four paws, and sixteen cats make a clowder. Six is a paw and two. Written down, a number is a row of paw prints, each holding up to three toes.',
      zh: '一只爪四个趾，一只猫四只爪，十六只猫算一群。六就是一只爪再加二。写下来是一排爪印，每个爪印上有零到三个趾头。'
    },
    lines: [{ en: 'Six cats sleep on the roof.', zh: '六只猫睡在屋顶上。' }]
  }
];
