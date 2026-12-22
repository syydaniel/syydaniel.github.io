// What I have worked on, newest first. Facts from the old Journey page, retold.
import type { Loc } from '../lib/site';
export interface Work { when: Loc; title: Loc; text: Loc; where: Loc; link?: { href: string; label: Loc } }

export const work: Work[] = [
  {
    when: { en: 'Summer 2025', zh: '2025 年夏天' },
    title: { en: 'Brown water in Lapland', zh: '拉普兰的棕色河水' },
    text: {
      en: 'I spent the summer as a research assistant at the University of Eastern Finland, with Prof. Frank Berninger. We took water samples from streams in the boreal forest and measured the dissolved organic carbon in them, which is what turns that water the colour of tea. In August I also helped teach at the AI4Science summer school in Joensuu.',
      zh: '那个夏天在东芬兰大学给 Frank Berninger 教授做研究助理。去北方针叶林的小河里取水样，回实验室测溶解有机碳，河水发棕、像茶一样，就是因为它。八月又在约恩苏的 AI4Science 暑期学校当了助教。'
    },
    where: { en: 'Joensuu and Lapland, Finland', zh: '芬兰，约恩苏和拉普兰' }
  },
  {
    when: { en: 'Early 2024', zh: '2024 年初' },
    title: { en: 'Trees and hot ground in the city', zh: '城里的树和发烫的地面' },
    text: {
      en: 'Two projects at UBC. In one I went through the City of Surrey’s inventory of more than 130,000 trees with Dr. Andrew Adams, to see which species die early and how long the others last. In the other, with Prof. Melissa McHale and Cody Bingham, we mapped the campus at 30 metres and followed how building on it had changed the ground temperature from 2014 to 2022.',
      zh: '在 UBC 的两个项目。一个是和 Andrew Adams 博士整理萨里市十三万多棵树的清查数据，看哪些树种死得早、别的能活多久。另一个是和 Melissa McHale 教授、Cody Bingham 一起，用 30 米的分辨率画出校园，再看 2014 到 2022 年盖的那些楼让地面温度变了多少。'
    },
    where: { en: 'Vancouver, Canada', zh: '加拿大，温哥华' }
  },
  {
    when: { en: 'Summer 2023', zh: '2023 年夏天' },
    title: { en: 'Bumblebees in eighteen parks', zh: '十八个公园里的熊蜂' },
    text: {
      en: 'A full-time summer job in UBC’s Pollinators and Climate Change Lab, with Prof. Risa Sargent and Dr. Jens Ulrich. I went round eighteen Vancouver parks and wrote down which insects landed on which flowers.',
      zh: '在 UBC 传粉者与气候变化实验室全职干了一个夏天，跟着 Risa Sargent 教授和 Jens Ulrich 博士。活儿就是在温哥华的十八个公园里转，记下什么虫落在了什么花上。'
    },
    where: { en: 'Vancouver, Canada', zh: '加拿大，温哥华' }
  },
  {
    when: { en: '2019 to 2021', zh: '2019 到 2021 年' },
    title: { en: 'Microbes under the bamboo', zh: '毛竹林底下的微生物' },
    text: {
      en: 'My first lab work, at the State Key Laboratory of Subtropical Silviculture, with Prof. Yeqing Ying and Prof. Wenhui Shi. Some soil microbes free up phosphorus that plants can’t reach on their own. I worked on how they do in moso bamboo forest, and led the student team on the second of the two projects.',
      zh: '第一次进实验室，在亚热带森林培育国家重点实验室，跟着 Yeqing Ying 教授和 Wenhui Shi 教授。土里有些微生物能把植物吸收不了的磷放出来，我们看的是它们在毛竹林里的情况。前后两个项目，第二个是我当组长。'
    },
    where: { en: 'Hangzhou, China', zh: '中国，杭州' }
  }
];

export const degrees: { when: string; name: Loc; school: Loc }[] = [
  { when: '2024–2026', name: { en: 'MSc Urban Environmental Management', zh: '城市环境管理，硕士' }, school: { en: 'Wageningen University & Research. Specialised in Water Systems and Global Change; WIMEK honours programme, 2025–2026', zh: '瓦赫宁根大学，方向是水系统与全球变化；2025–2026 年参加 WIMEK 荣誉项目' } },
  { when: '2021–2024', name: { en: 'BSc Urban Forestry', zh: '城市林业，本科' }, school: { en: 'University of British Columbia, Vancouver. Graduated with honours', zh: '不列颠哥伦比亚大学，温哥华，荣誉毕业' } },
  { when: '2019–2024', name: { en: 'BSc Forestry', zh: '林学，本科' }, school: { en: 'Zhejiang A&F University, Hangzhou', zh: '浙江农林大学，杭州' } }
];
