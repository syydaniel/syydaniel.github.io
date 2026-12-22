# 猫语 Nya 参考语法

版本 1.0。这份语法和网站上的翻译器是同一套东西：下面每个例句的前两行都由 `src/scripts/nyalang.ts` 生成，`node scripts/check-nya.mjs` 会逐句核对，对不上就报错。

例句都是三行：猫语、逐词标注、译文。标注里用连字符隔开词干和词尾，词尾的意思见第 3 节的大表。

```nya
wayu maumin merámor nya.
杯子 猫-施 推-凉 见
猫推了杯子。 | The cat pushed the cup.

wayu niyámor nya.
杯子 掉-凉 见
杯子掉了。 | The cup fell.

wamau wopamaumin púmor nye.
鱼 狗-施 吃-凉 闻出
看样子是狗把鱼吃了。 | It seems the dog ate the fish.
```

## 1. 猫怎么看事情

猫语里的规则大多能追到猫身上。先说最要紧的几条，后面各节再细讲。

- **先看猎物。** 一句话的顺序就是一次捕猎的顺序：先看清四周，再盯住猎物，然后才轮到自己，最后扑上去。所以宾语在主语前面，动词在最后。
- **算不算我干的，要说清楚。** 故意做的用 `-min`，碰巧的、没有生命的用 `-ren`。猫把杯子碰下桌以后，这个区别很有用。
- **时间按温度算。** 刚做完的事还热着（`-yor`），过去的事凉了（`-mor`）。没有“过去式”这个说法。
- **话是从哪儿知道的。** 每句话最后一个词交代来源：看见的、听来的、闻出来的，还是胡须感觉到的。
- **从句是盒子。** 整句话放进盒子（`-yur`），就能当一个词用。
- **数到四就进位。** 一只爪四个趾，四只爪一只猫。

## 2. 声音

### 2.1 音素和音节

六个辅音：m n p r w y。五个元音：a i u e o。没有 s、k、t、f 这些音，猫嘴发不出来。

音节有三种。

| 样子 | 例子 | 用在哪里 |
|---|---|---|
| 辅音 + 元音 | `wa` `ro` `mi` | 词根，一共 30 个 |
| 词根 + n 或 r | `ron` `ror` | 词尾。-n 接在名词上，-r 接在动词和性质词上 |
| 两个辅音开头 | `nya` `mri` `pre` | 语法小词，15 个音节全都有用处 |

`mau`（猫）是第 31 个词根，也是唯一带双元音的音节。`pim`（零）是唯一以 m 收尾的词，念完嘴是闭着的，里面什么也没有。

因为词根都是敞口的，词尾都是收口的，一个词从哪里开始是词尾，听一遍就知道。`waromunyun` 这种地方会混（ny 本身是一个声母），写的时候加一个撇号：`waromun'yun`（在许多河里）。m 后面跟 r 也一样。

### 2.2 音高

重音总在最后一个词根上，音高告诉你这是哪类词。

| 音高 | 词类 | 例子 |
|---|---|---|
| 平 | 名词 | `mo` 黑暗 |
| 升 á | 动词 | `mó` 睡 |
| 降 à | 性质词 | `mò` 黑 |

名词趴着不动，动词往上扑，性质词往下一沉。

### 2.3 外来的名字

人名地名按猫能发的音重念一遍，第一个字母大写，词尾用短横连上。只有名字大写，句首不大写。

```nya
Norwa-ron mi rómor nya.
Norway-往 我 去-凉 见
我去了挪威。 | I went to Norway.
```

对应关系大致是：b f v 变 p，d t l 变 r，k g c 变 w，s z j sh ch 变 y，h 不发音。词典里查不到的英文词也这么处理。

## 3. 词根和词尾

一个词根身兼三职：自己是词，加 -n 是名词的词尾，加 -r 是动词的词尾，意思都连着。`yu` 是盒子，`-yun` 是“在里面”，`-yur` 是“把整句装进盒子”。

<!-- nya:roots -->
| 词根 | 意思 | 名词词尾 | 动词词尾 |
|---|---|---|---|
| `mi` | 自己 | `-min` 故意做这件事的 | `-mir` 对自己 |
| `wa` | 水 | `-wan` 一些 | `-war` 过头 |
| `ro` | 走，流 | `-ron` 到、往 | `-ror` 正在 |
| `wo` | 大 | `-won` 尊称 | `-wor` 必须 |
| `pi` | 小 | `-pin` 小（爱称） | `-pir` 一下、稍微 |
| `wi` | 看 | `-win` 比 | `-wir` 试试看 |
| `ri` | 光 | `-rin` 作为 |  |
| `ma` | 造出来的东西 | `-man` 用……做的 | `-mar` 让、使 |
| `ni` | 没有 | `-nin` 没有、不带 | `-nir` 不 |
| `po` | 地方 | `-pon` 在 | `-por` 一直、还在 |
| `nu` | 活，草木 |  |  |
| `pe` | 时间，变 | `-pen` ……的时候 | `-per` 开始 |
| `mu` | 多 | `-mun` 四个以上 | `-mur` 经常、总是 |
| `pa` | 声音，说 | `-pan` 喊名字 | `-par` 引述的话 |
| `ne` | 心 | `-nen` 给、为了 | `-ner` 想 |
| `yu` | 盒子，里面 | `-yun` 在里面 | `-yur` 把整句装进盒子 |
| `re` | 线 | `-ren` 经过、经由 | `-rer` 接着 |
| `yi` | 爪，分开 | `-yin` 或者、之间 | `-yir` 如果 |
| `ya` | 高处 | `-yan` 在上面 | `-yar` 要、将 |
| `yo` | 暖，火 | `-yon` 挨着 | `-yor` 刚做完，还热着 |
| `mo` | 黑，睡 | `-mon` 在底下、背后 | `-mor` 过去了，凉了 |
| `pu` | 吃 |  | `-pur` 吃光、做完 |
| `ru` | 石头，地 | `-run` 顶着、对着 | `-rur` 命令 |
| `we` | 一起 | `-wen` 和 | `-wer` 互相 |
| `ye` | 毛，软 | `-yen` 像……那样 | `-yer` 请 |
| `na` | 气味，痕迹 | `-nan` 关于 | `-nar` ……的（从句） |
| `no` | 叼住，有 | `-non` 的 | `-nor` 能、会 |
| `ra` | 外面 | `-ran` 从 | `-rar` 不再 |
| `me` | 爪子，身体，做 | `-men` 用 |  |
| `wu` | 风，空 |  | `-wur` 扑空，差一点 |
| `mau` | 猫，活物 |  |  |
<!-- /nya:roots -->

空着的格子留给以后。

## 4. 造词

### 4.1 复合

实词由一到五个词根拼成，**最后一个词根说它是什么东西**，前面的说是哪一种。

| 词 | 拆开 | 意思 |
|---|---|---|
| `waro` | 水 + 流 | 河 |
| `roruwa` | 流 + 石头 + 水 | 冰川，会走的、石头一样的水 |
| `wumau` | 风 + 活物 | 鸟 |
| `pumau` | 吃的 + 活物 | 人，也就是喂饭的那个 |
| `nawi` | 气味 + 看 | 研究，顺着气味看过去 |
| `mawiyu` | 造的 + 看 + 盒子 | 人工智能 |

凡是活的都以 `mau` 结尾，人也一样。

### 4.2 四类名词

猫把世界上的东西分成四类，看最后一个词根就知道属于哪类。代词“它”跟着类走（第 6 节）。

<!-- nya:classes -->
| 类 | 代词 | 词根 |
|---|---|---|
| 活的 | `rami` | `mi` `mau` |
| 能趴的 | `rapo` | `po` `nu` `yu` `ya` `ru` `ye` `ra` |
| 能从桌上推下去的 | `rama` | `pi` `ma` `re` `yi` `pu` `na` `no` `me` |
| 怎么也抓不住的，像红点 | `rari` | `wa` `ro` `wo` `wi` `ri` `ni` `pe` `mu` `pa` `ne` `yo` `mo` `we` `wu` |
<!-- /nya:classes -->

### 4.3 词类转换

同一个词干换个音高就换了词类：`waro` 河，`waró` 流；`niyo` 寒冷，`niyó` 变凉，`niyò` 冷。

从别的词派生新词时，加的也是词根。最常用的是这几个：

- 加 `mau`，做这件事的人：`wipá` 教 → `wipamau` 老师。
- 前面加 `ni`，没有：`nune` 健康 → `ninune` 生病。
- 后面加 `no`，能……的：`wapú` 喝 → `wapunò` 能喝的。

### 4.4 程度

性质词靠声音的长短和重复来表示程度，不另外加词。

```nya
wamau niyò nya.
鱼 冷 见
鱼是冷的。 | The fish is cold.

wamau niyòo nya.
鱼 很冷 见
鱼很冷。 | The fish is very cold.

wamau wawin niyoyò nya.
鱼 水-比 更冷 见
鱼比水还冷。 | The fish is colder than the water.

mri pre womuwin niyoyò wamau nya.
这 说到 全部-比 更冷 鱼 见
这是最冷的鱼。 | This is the coldest fish.

wa niyòwar nya.
水 冷-过头 见
水太冷了。 | The water is too cold.
```

拉长元音是“很”，最后一个词根说两遍是“更”，前面再加 `womuwin`（比全部）就是“最”。`-war` 是过了头，词根是水，溢出来了。

## 5. 名词

### 5.1 名词后面能加什么

顺序固定：小称、数、尊称、部分、格、连接。中间的可以缺，不能换位。

```nya
yayupoyan maunyu mó nya.
屋顶-上 猫-二 睡 见
两只猫睡在屋顶上。 | Two cats sleep on the roof.

mrumun pimau pamimin yinómor nyan?
哪-众 老鼠 你-施 抓住-凉 见·吗
你抓了几只老鼠？ | How many mice did you catch?

yupim mimin nó nya.
盒子-零 我-施 有 见
我没有盒子。 | I have no box.
```

数有五档：`-pim` 零、`-wun` 一、`-nyu` 二、`-pri` 三、`-mun` 更多。什么都不加是“没说几个”。四个以上要报准数，用第 11 节的数词，放在名词前面，名词就不再加 `-mun`。

`-pin` 是小的、亲昵的（`maupin` 小猫），`-won` 是尊称，`-wan` 是“一些”。

### 5.2 格

没有任何格词尾的名词是**猎物**：被看、被推、被吃的那个；没有谁在动手的时候，就是睡着、掉下去、在那儿的那个。`maumin púmor` 里的猫在吃，`mau mómor` 里的猫只是睡了，后一只不加 `-min`。

| 词尾 | 用法 |
|---|---|
| `-min` | 动手的那个，活的，而且是故意的 |
| `-ren` | 动手的那个，但没有生命，或者不是故意的；也表示“经过” |
| `-yun` `-yan` `-mon` `-yon` `-pon` | 在里面，在上面，在下面或背后，在旁边，在 |
| `-ron` `-ran` | 往，从 |
| `-pen` | 什么时候，多长时间 |
| `-wen` `-men` | 和谁一起，用什么 |
| `-nen` | 给谁，为了什么 |
| `-nan` | 关于 |
| `-yen` | 像，……地 |
| `-win` `-rin` `-man` `-nin` `-run` | 比，作为，用……做的，没有，对着 |
| `-non` | 的 |

两个格可以叠：`-yunron` 是“到里面去”，`-ranpen` 是“从那时候起”。

`-min` 和 `-ren` 的区别：

```nya
wayu mimin merámor nya.
杯子 我-施 推-凉 见
我（故意）推了杯子。 | I pushed the cup.

wayu miren merámor nya.
杯子 我-经 推-凉 见
我不小心碰了杯子。 | I accidentally pushed the cup.

wayu wuren merámor nya.
杯子 风-经 推-凉 见
风把杯子吹倒了。 | The wind pushed the cup.
```

`-ren` 的词根是线，本义是“经过”。事情从我身上经过了一下，不等于我干的。

### 5.3 “的”

修饰语都在名词前面。`-non` 可以叠在别的格后面，把一个地方变成定语。

```nya
piyaruyan minon wemaunon yupo pó nya.
小山-上 我-的 朋友-的 房子 在 见
我朋友的房子在小山上。 | My friend's house is on the hill.

yuyunnon pimau pì nya.
盒子-里-的 老鼠 小 见
盒子里的老鼠很小。 | The mouse in the box is small.
```

身体和家人不用 `-non`，直接挨着：`mi reme` 我的尾巴，`mi numau` 我妈妈。这些不是“有”来的，本来就长在一起。

```nya
mi puyu meyénirrur nyar!
我 肚子 碰-不-令 见·！
别碰我的肚子！ | Don't touch my belly!
```

主语自己的东西用 `mì`（自己的），不会和别人的弄混：

```nya
mì me maumin wayémor nya.
自己的 爪子 猫-施 洗-凉 见
猫洗了自己的爪子。 | The cat washed its paw.
```

## 6. 指和代

### 6.1 五个指示词

离得越远，嘴张得越开。

| 词 | 距离 |
|---|---|
| `mri` | 爪子底下 |
| `mre` | 一跳够得着 |
| `mra` | 只能看着 |
| `mro` | 不在眼前，说起来的那个 |
| `mru` | 不知道在哪儿：疑问 |

加格就成了副词：`mripon` 这儿，`mrepon` 那儿，`mripen` 现在，`mropen` 那时候。`mru` 也一样，疑问词全是它：`mrupon` 在哪，`mruron` 往哪，`mrupen` 什么时候，`mrunen` 为什么，`mrumen` 怎么，`mrumau` 谁。

### 6.2 代词

| | 一个 | 多个 |
|---|---|---|
| 我 | `mi` | `mimun` |
| 你 | `pami`（我出声叫的那个） | `pamimun` |
| 咱们 | | `wemi`（包括你） |
| 活的 | `rami` | `ramimun` |
| 能趴的 | `rapo` | `rapomun` |
| 能推下去的 | `rama` | `ramamun` |
| 抓不住的 | `rari` | `rarimun` |

不分男女。`mimun` 不包括听话的人，`wemi` 包括。

“它”回指的是上一句的**猎物**，也就是没加格的那个名词：

```nya
nuwà pipiri niriwímor nya. rari wurò nya.
红 红点 不见了-凉 见 它（抓不住的） 快 见
红点不见了。它很快。 | The red dot disappeared. It is fast.
```

## 7. 动词

### 7.1 词尾的顺序

动词后面可以挂一串词尾，次序是定死的，跟说话人想到的先后无关：

<!-- nya:verbs -->
`-mar` 使 → `-mir` 反身 → `-wer` 互 → `-pur` 光 → `-wur` 扑空 → `-war` 过头 → `-pir` 一下 → `-wir` 试 → `-ner` 想 → `-nor` 能 → `-wor` 得 → `-per` 起 → `-por` 还 → `-rar` 不再 → `-mur` 常 → `-ror` 正在 → `-yor` 温 → `-mor` 凉 → `-yar` 将 → `-nir` 不 → `-rur` 令 → `-yer` 请 → `-par` 引 → `-yur` 盒 → `-nar` 的 → `-yir` 若 → `-rer` 接
<!-- /nya:verbs -->

从里到外大致是：谁对谁、做到什么份上、想不想能不能、时间、否定、语气、和下文怎么接。

### 7.2 温度：时和体

| 词尾 | 名字 | 意思 |
|---|---|---|
| 无 | | 现在，或者一向如此 |
| `-ror` | 正在 | 还在动 |
| `-yor` | 温 | 刚做完，结果还在 |
| `-mor` | 凉 | 过去的事 |
| `-yar` | 将 | 要做，准备跳 |
| `-mur` | 常 | 反复，习惯 |

```nya
mau móror nya.
猫 睡-正在 见
猫在睡觉。 | The cat is sleeping.

wamau maumin púyor nya.
鱼 猫-施 吃-温 见
猫吃过鱼了（碗还没凉）。 | The cat has eaten the fish.

wamau maumin púmor nya.
鱼 猫-施 吃-凉 见
猫吃了那条鱼。 | The cat ate the fish.

mripon mau mómur nya.
这-在 猫 睡-常 见
猫总在这儿睡。 | The cat always sleeps here.
```

可以叠：`-rormor` 是当时正在做，`-murnir` 是从来不。

### 7.3 想、试、能、得

英语和汉语里要用另一个动词说的，猫语只加一个词尾：`-ner` 想，`-wir` 试，`-nor` 能，`-wor` 得，`-per` 开始，`-por` 一直，`-rar` 不再。

```nya
mau ráner nya.
猫 离开-想 见
猫想出去。 | The cat wants to go out.

yu mimin yuráwirmor nya.
盒子 我-施 打开-试-凉 见
我试着打开盒子。 | I tried to open the box.

pami popéwor nya.
你 等-得 见
你得等着。 | You must wait.
```

`-wornir` 的意思是“一定不能”。要说“用不着”，就把整件事放进盒子，说自己不需要它：

```nya
róyur pamimin punónir nya.
去-盒 你-施 要-不 见
你不用走。 | You don't have to go.
```

`-wur` 是扑空，差一点就成了：

```nya
wumau mimin yinówurmor nya.
鸟 我-施 抓住-扑空-凉 见
我差点抓住那只鸟。 | I almost caught the bird.
```

### 7.4 使、自己、互相

`-mar` 让别人做，`-mir` 对自己做，`-wer` 互相做。用了后两个，动词只剩一个角色，就不再加 `-min`。

```nya
maupin numaumin púmarmor nya.
猫-小 妈妈-施 吃-使-凉 见
妈妈让小猫吃了。 | The mother made the kitten eat.

mau wayémirmor nya.
猫 洗-反身-凉 见
猫给自己洗了澡。 | The cat washed itself.

maumun yemeráwer nya.
猫-众 舔-互 见
猫们互相舔毛。 | The cats groom each other.
```

被动句没有专门的形式。不说是谁干的，去掉 `-min` 那个词就行，剩下的句子照样完整。

## 8. 语序

完整的一句按这个次序排：

**场景 → 猎物 → 动手的 → 怎么做 → 扑（动词）→ 句尾词**

```nya
yuyun wamau maumin yepàyen púror nya.
盒子-里 鱼 猫-施 安静-像 吃-正在 见
猫在盒子里安静地吃鱼。 | The cat is eating the fish quietly in the box.
```

场景里也有次序：先是从句，再是时间，最后是地点。只有动词和句尾词的位置是死的；没说的部分直接空着。

说“什么是什么”不用动词，用 `pre` 把话题摆出来。性质词自己就能当谓语，也不用动词。说在哪儿、有没有，用 `pó`。

```nya
mau pre puromau nya.
猫 说到 打猎·猫 见
猫是猎手。 | The cat is a hunter.

yuyun pimau pó nya.
盒子-里 老鼠 在 见
老鼠在盒子里。 | The mouse is in the box.

wamaupim pó nya.
鱼-零 在 见
没有鱼。 | There is no fish.
```

`pre` 也能把任何东西提到最前面当话题，后面用代词接上：

```nya
wopamau pre rami mimin yenénir nya.
狗 说到 他/她 我-施 喜欢-不 见
那条狗，我不喜欢它。 | As for the dog, I do not like it.
```

标题和标签没有动词，也就没有捕猎，不加句尾词。

## 9. 从句：盒子、绳子和岔路

### 9.1 盒子 `-yur`

一整句话的动词加上 `-yur`，这句话就进了盒子，当名词用。盒子外面照样能加格，于是各种状语从句都有了。

| 词尾 | 意思 |
|---|---|
| `-yur` | （我知道）…… |
| `-yurpen` | ……的时候 |
| `-yurran` | 因为…… |
| `-yurnen` | 为了…… |
| `-yurninpen` | ……以前（还没有那件事的时候） |
| `-yurranpen` | ……以后 |
| `-yurronpen` | 直到…… |

```nya
wamau maumin púmoryur mimin nowí nya.
鱼 猫-施 吃-凉-盒 我-施 知道 见
我知道猫吃了鱼。 | I know that the cat ate the fish.

yawáyurpen mapomon maumun mó nya.
下雨-盒-时 桌子-下 猫-众 睡 见
下雨的时候，猫们睡在桌子底下。 | When it rains, the cats sleep under the table.

rami nipùmoryurran maupin wawímor nya.
他/她 饿-凉-盒-从 猫-小 哭-凉 见
小猫饿了，所以哭了。 | The kitten cried because it was hungry.
```

引别人的话用 `-par`，话原样放进去，人称不改。

```nya
mi nipùpar wopamaumin pámor nya.
我 饿-引 狗-施 说-凉 见
狗说：“我饿了。” | The dog said, "I am hungry."
```

### 9.2 绳子 `-nar`

定语从句挂 `-nar`，放在名词前面。从句里缺的那个位置就是被修饰的名词，剩下的角色照常加词尾，所以不需要关系代词。

```nya
minon mopoyan mónar mau wopè nya.
我-的 床-上 睡-的 猫 老 见
睡在我床上的那只猫老了。 | The cat that sleeps on my bed is old.

maumin nomoyúmornar wamau pre minonmor nya.
猫-施 偷-凉-的 鱼 说到 我-的-凉 见
猫偷走的那条鱼是我的。 | The fish that the cat stole was mine.
```

### 9.3 岔路 `-yir` 和接力 `-rer`

`-yir` 是如果。`-rer` 是接着做下一件事，时间和语气由最后一个动词说了算。转折用 `pro`。

```nya
yura pamimin yuráyir mau ráyar nya.
门 你-施 打开-若 猫 离开-将 见
你要是开门，猫就会出去。 | If you open the door, the cat will go out.

wamau maumin púrer mómor nya.
鱼 猫-施 吃-接 睡-凉 见
猫吃了鱼就睡了。 | The cat ate the fish and slept.

wumau perómor, pro mau mórormor nya.
鸟 回来-凉 可是 猫 睡-正在-凉 见
鸟回来了，可是猫在睡觉。 | The bird came back, but the cat was sleeping.
```

“吃了鱼就睡了”里，睡的那个和吃的那个都是猫，尽管它在前半句带 `-min`、后半句什么也不带。接力时少掉的角色一律当作同一个。

## 10. 句尾：怎么知道的，想要你怎样

每个完整句子以 `ny` 开头的词收尾。中间的元音说消息从哪里来，后面的辅音说语气。

| | 说一声 | 问 `-n` | 强调 `-r` |
|---|---|---|---|
| 看见的、确定的 | `nya` | `nyan` | `nyar` |
| 听来的 | `nyo` | `nyon` | `nyor` |
| 闻出来的，推断 | `nye` | `nyen` | `nyer` |
| 胡须感觉到的，也许 | `nyi` | `nyin` | `nyir` |

```nya
waro niyò nyo.
河 冷 听说
听说河水很冷。 | They say the river is cold.

yawáyar nyi.
下雨-将 也许
可能要下雨。 | Maybe it will rain.
```

疑问句的语序和陈述句完全一样，问什么就把什么换成 `mru`，句尾加 `-n`。

```nya
wayu mrumaumin merámor nyan?
杯子 哪·活物-施 推-凉 见·吗
谁推了杯子？ | Who pushed the cup?

mrunen pami móror nyan?
哪-为 你 睡-正在 见·吗
你为什么在睡觉？ | Why are you sleeping?
```

否定是 `-nir`，加在动词或性质词上。“没有人”“什么都没有”不用否定动词，用数词尾 `-pim`。

```nya
wa maumin yenénir nya.
水 猫-施 喜欢-不 见
猫不喜欢水。 | The cat does not like water.

mi mrumaupimmin wímor nya.
我 哪·活物-零-施 看见-凉 见
没有人看见我。 | Nobody saw me.
```

“不全是”从另一头数：有几只不是。

```nya
maumunwan nirìnir nya.
猫-众-些 黑的-不 见
有些猫不是黑的。 | Not all cats are black.
```

命令是 `-rur`，请求是 `-yer`。`pru` 是慢慢眨一下眼，猫表示善意的办法：单说是打招呼，跟在话后面是客气。

```nya
yura yurárur nyar!
门 打开-令 见·！
开门！ | Open the door!

yura yuráyer nya.
门 打开-请 见
请开一下门。 | Please open the door.

yonepá pru nya.
谢 眨眼 见
谢谢。 | Thank you.
```

## 11. 数

四进制。每一位有零到三个，四个就升一级。

| 词 | 数 | 来历 |
|---|---|---|
| `pim` `wun` `nyu` `pri` | 0 1 2 3 | 爪子上按住的东西 |
| `pra` | 4 | 一只爪，四个趾 |
| `mrau` | 16 | 一只猫，四只爪 |
| `nyau` | 256 | 一群，十六只猫 |
| `prau` | 65536 | 256 群猫 |

小数放在大单位前面是乘，放在后面是加：`pra-nyu` 是 4+2=6，`nyu-pra` 是 2×4=8。小数点念 `-yin-`（分开）。序数加 `-non`。

```nya
yayupoyan pra-nyu mau mó nya.
屋顶-上 6 猫 睡 见
六只猫睡在屋顶上。 | Six cats sleep on the roof.

mrau-pra-pri yu mimin nó nya.
23 盒子 我-施 有 见
我有二十三个盒子。 | I have twenty-three boxes.
```

月份和星期没有名字，按次序数：八月是 `nyu-pra-non moripe`，第八个月。

东南西北也按猫的感觉来：北是 `niyopo` 冷的那边，南是 `yoripo` 晒得着的那边，东和西是太阳出来、下去的那边。

## 12. 猫字

一个词写成一只猫，从左到右排，词间不留别的标点。声音、词义、语法各占身体的不同部位。

| 看哪里 | 说明什么 |
|---|---|
| 姿势 | 词类：端坐是名词，侧身往左扑是动词（猎物在左边），趴成一条是性质词，小猫是语法小词，光一张脸是句尾词 |
| 肚子上的记号 | 最后一个词根，也就是“是什么” |
| 额头上的记号 | 前面的词根，“哪一种” |
| 耳朵 | 第一个辅音：m 尖而高，n 小三角，p 圆，r 折耳，w 往两边撇，y 带一撮毛 |
| 眼睛 | 第一个元音：a 圆睁，i 竖缝，u 小点，e 眯着笑，o 双圈 |
| 胡须 | 几个词根就几对，最多画四对 |
| 尾巴 | 时间：带火苗是温（`-yor`），垂下是凉（`-mor`），竖直带箭头是将（`-yar`），S 形是正在（`-ror`），打圈是常（`-mur`） |
| 旁边的小猫 | 数：一只陪着是二，两只是三，三只是多；一个小圆点是一；没有五官的空猫是零 |
| 铃铛项圈 | `-min`，这只猫是动手的 |
| 脚下 | 格：波浪线是 `-ren`，台子是 `-yan`，箭头是 `-ron` 和 `-ran`，横线是 `-pon`，头顶有桌子是 `-mon`，身边有柱子是 `-yon` |
| 坐在盒子里 | 名词是 `-yun`，动词是 `-yur` 或别的从句 |
| 往右牵出的绳子 | `-non` 或 `-nar`，拴着后面那个词 |
| 斜杠 | `-nir`，否定 |
| 闭眼 | `-yer`，请 |
| 头顶或脚边的小记号 | 其余词尾，画的就是那个词根的记号 |

“很”是一条拉长的猫，“更”是背后再叠一道弧。名字戴一块空白名牌，没有记号，因为名字没有意思，只有声音。

句尾词的脸上，哪个器官大就靠哪个器官：眼睛圆睁是 `nya`，耳朵大是 `nyo`，鼻子大是 `nye`，胡须长是 `nyi`。旁边举起一只爪是问，炸毛是强调。

指示词是一只伸爪的小猫，爪尖前的点越来越远；`mra` 中间隔着一道窗，`mru` 爪前是问号。

数字是一排爪印，每个爪印是四进制的一位，上面零到三个趾头。

字号小于 34 像素时线条加粗，额头的记号和胡须不画。这时候首音相同、末词根也相同的词会长得一样，得靠上下文，或者把鼠标停在上面看读音。

## 13. 一段对话

```nya
wayu mrumaumin merámor nyan?
杯子 哪·活物-施 推-凉 见·吗
人：谁推了杯子？ | Who pushed the cup?

wayu niyámor nya.
杯子 掉-凉 见
猫：杯子掉了。 | The cup fell.

wayu pamimin meyémor nyan?
杯子 你-施 碰-凉 见·吗
人：你碰它了吗？ | Did you touch the cup?

wayu mi remeren meyémor nya.
杯子 我 尾巴-经 碰-凉 见
猫：我的尾巴碰了它一下。 | My tail touched the cup.

pami wopamaumin wímor nya.
你 狗-施 看见-凉 见
人：狗看见你了。 | The dog saw you.

wopamau wuwiyù nyo.
狗 笨 听说
猫：听说那条狗很笨。 | They say the dog is stupid.

yipè wayu mimin nomanóyar nya.
新 杯子 我-施 买-将 见
人：我去买个新杯子。 | I will buy a new cup.

yipoyan yipè wayu pomeráyer nya.
边-上 新 杯子 放-请 见
猫：新杯子请放在桌边上。 | Please put the new cup on the edge.
```

猫从头到尾没有说谎。它把“推”换成了“掉”，这样句子里就用不着动手的那个；说到尾巴时用 `-ren`，表示没有故意；说狗笨的时候用 `nyo`，责任推给了别人。

## 14. 翻译器做什么，做不到什么

英译猫分五步，都在浏览器里跑：

1. `nya-english.ts` 给英文分词、标词性，读成一棵句子树。
2. `nyalang.ts` 把树按第 8 节的次序重排，查词典，查不到的先试着派生，还不行就按 2.3 节音译。
3. 按 7.1 节的次序挂词尾，定音高，加撇号。
4. `nya-script.ts` 画成猫。
5. `nya-read.ts` 反过来把猫语拆成词根和词尾，给出标注和粗略的英文。

反向那一步只管把意思说通，译出来的英文会有点硬。读英文靠的是手写的规则，长句、省略和俏皮话容易读错。词典有八百来个词干，管三千多个英文词，所以几个近义的英文词常常合用一个猫语词。

改词典就改 `src/data/nya-lexicon.txt`，然后运行 `node scripts/check-nya.mjs --write`。它会查同音冲突，重建词典文件，并把这份文档里的例句重算一遍。
