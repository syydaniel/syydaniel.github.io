// Things I posted on LinkedIn, newest first, told shorter here; `href` is the post
// itself. LinkedIn only shows how long ago a post was, so dates are months.
const post = (id: string) => `https://www.linkedin.com/feed/update/urn:li:activity:${id}/`;

export interface Note {
  date: string; // YYYY-MM, or YYYY when only the year is certain
  zh: string;
  en: string;
  film?: string; // a video on this site
  photo?: string; // a photograph on this site, by id
  link?: { label: string; href: string };
  href?: string; // the post itself
}

export const notes: Note[] = [
  {
    date: '2026-10',
    zh: '和 AI 一起写了一首四分钟的管弦乐《青出于蓝》，起因是舞剧《大染坊》的谢幕曲，我来回听了很多遍。每个音都是 Claude 用代码写的，还配了一段皮影。',
    en: "I made a four-minute orchestral piece with an AI, called 《青出于蓝》, Bluer Than Indigo. It started with the curtain call of a dance drama, 大染坊 (The Dye House), which I had been playing over and over. Claude wrote every note as code, and there is a shadow-puppet film to go with it.",
    href: post('7518005460109725697')
  },
  {
    date: '2026-10',
    zh: '用 Claude Code 做了一条讲解视频，讲我硕士混剪那个 33 秒的开头是怎么做的：两百多个镜头，眼睛一直钉在同一个位置。',
    en: "A video about the first 33 seconds of my master's montage: more than two hundred cuts of my own face, with the eyes in the same spot in every one. Claude Code made most of it, running DaVinci Resolve for the editing. I decided what the story was, which cuts to keep and where to pause.",
    link: {
      label: 'face-aligned-montage',
      href: 'https://github.com/syydaniel/face-aligned-montage'
    },
    href: post('7514990930186149888')
  },
  {
    date: '2026-09',
    zh: '中秋节做了段 30 秒的水墨动画，一笔都没画，整个画面是一段 GLSL 程序算出来的。',
    en: "A 30-second ink-wash animation for the Mid-Autumn Festival. I didn't draw any of it. One GLSL shader works out every frame, from the mountains to the geese crossing the moon.",
    link: {
      label: 'midautumn-shanshui',
      href: 'https://github.com/syydaniel/midautumn-shanshui'
    },
    href: post('7509562213708365825')
  },
  {
    date: '2026-09',
    zh: '联合国环境署说升温就要超过 1.5°C 了，那我们用的未来气候情景是不是得重新校准？',
    en: "UNEP says the world is about to pass 1.5°C of warming. Do we need to recalibrate the scenarios we use for the future?",
    link: {
      label: 'UNEP',
      href: 'https://www.unep.org/news-and-stories/press-release/unep-world-set-cross-15degc-global-warming-can-still-limit-adapt-and'
    },
    href: post('7501290114346770432')
  },
  {
    date: '2026-08',
    zh: '毕业旅行最后一站去了法罗群岛，把瓦赫宁根的毕业证也带上了。',
    en: "Last stop of my graduation trip, the Faroe Islands. I brought my Wageningen diploma along. Maybe it's the first one to get this far.",
    photo: 'faroe-islands-dji_20260824141506_0364_d_1',
    href: post('7497555507587538944')
  },
  {
    date: '2026-08',
    zh: '2026 年日全食，西班牙卡拉塔尤德。',
    en: "Total solar eclipse, Calatayud, Spain.",
    photo: 'spain-dsc_8694',
    href: post('7493381841379463169')
  },
  {
    date: '2026-07',
    zh: '到了佛得角的普拉亚。1832 年 1 月达尔文在这里上岸，待了三个星期左右，这是他坐小猎犬号出海以后第一次正经做野外考察。',
    en: "I've got to Praia, the capital of Cape Verde. Darwin landed on this island in January 1832 and stayed about three weeks. It was the first place on the Beagle voyage where he did proper fieldwork, and he later wrote that this was where he first thought of writing a book on geology.",
    href: post('7483976394763317249')
  },
  {
    date: '2026-07',
    zh: '在南非拍到的一些动物，下一站佛得角。',
    en: "Some of the animals I filmed in South Africa. Cape Verde is next.",
    film: 'BV1mLNn6nEef',
    href: post('7481290144830906368')
  },
  {
    date: '2026-07',
    zh: '到南非的第 12 天，终于去了好望角。很多人以为它是非洲最南端，其实最南的是厄加勒斯角。',
    en: "Day 12 in South Africa and I finally got to the Cape of Good Hope. A lot of people think it's the southern tip of Africa. That is Cape Agulhas, further east. This one is the southwestern corner.",
    photo: 'south-africa-dsc_4554',
    href: post('7480632659887685632')
  },
  {
    date: '2026-06',
    zh: '月初还在世界最北的城市朗伊尔城，现在到了南非的克鲁格。在飞机上看见了象河。',
    en: "At the start of the month I was in Longyearbyen, the northernmost town in the world, and now I'm in Kruger. I saw the Olifants River from the plane.",
    photo: 'south-africa-dsc_7891',
    href: post('7476256166482800641')
  },
  {
    date: '2026-06',
    zh: '刚刚一场大雷雨路过瓦赫宁根。',
    en: "A big thunderstorm just went over Wageningen.",
    href: post('7473845922674798592')
  },
  {
    date: '2026-06',
    zh: '上周在朗伊尔城看到的动物。',
    en: "Animals from last week in Longyearbyen.",
    film: 'BV1rJEG6XEfb',
    photo: 'svalbard-arctic-fox',
    href: post('7469753784060059648')
  },
  {
    date: '2026-06',
    zh: '小海雀个头不大，但是把海里的养分带回了陆地：它们吃浮游动物，粪便落在繁殖地，苔原的土因此变肥。',
    en: "The little auk is a small bird that moves a lot of food around. It eats zooplankton out at sea and drops guano at its colony, and the tundra underneath gets richer for it.",
    photo: 'svalbard-little-auk',
    href: post('7468169436449943552')
  },
  {
    date: '2026-05',
    zh: '半小时前刚答辩完硕士论文。两年前是 ChatGPT 帮我挑的学校。',
    en: "Defended my master's thesis half an hour ago. Two years ago I asked ChatGPT which university would suit someone from urban forestry, and that's how I ended up in Wageningen.",
    href: post('7465787907182874625')
  },
  {
    date: '2026-04',
    zh: '做个人网站，我只把简历发给了 Claude Code，再聊了十分钟。',
    en: "To make this website I sent Claude Code my CV and chatted with it for ten minutes.",
    href: post('7452032106123300864')
  },
  {
    date: '2026-04',
    zh: '4 月 9 日晚上十点半到十一点，瓦赫宁根下了半小时雷雨，我正好架着相机，拍到了闪电。',
    en: "Half an hour of thunder over Wageningen, from half past ten to eleven at night on 9 April. The camera was already set up, so I got the lightning.",
    href: post('7448115531506892802')
  },
  {
    date: '2026-04',
    zh: '一个半月里用 Seestar S30 Pro 拍了七十多个小时的深空天体，效果比我想的好。',
    en: "More than seventy hours of deep-sky pictures in a month and a half, with a Seestar S30 Pro. They came out better than I expected.",
    photo: 'night-sky-orion',
    href: post('7445129073011429376')
  },
  {
    date: '2024',
    zh: '8 月 12 日到荷兰，开始在瓦赫宁根读研。附近城市的灯把天边照得发黄，抬头还是很黑。',
    en: "I got to the Netherlands on 12 August to start at Wageningen. The nearby cities turn the edge of the sky yellow, but straight up it is still properly dark.",
  }
];
