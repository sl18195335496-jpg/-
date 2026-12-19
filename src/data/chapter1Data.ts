import { GENERATED_ASSETS } from './assets';

export const CH1_NARRATION =
  '在雪峰山深处，古老的梅山留下了许多尚待解读的故事。有人说，龙曾在这里停留；也有人说，山川与河流早已写下答案。现在，你将成为一名寻龙调查员，沿着地图上的线索，重新认识这片土地。';

export const CH1_SPIRIT_GREETING =
  '欢迎来到梅山龙宫。我是你的数字向导。记住，真正的探索不仅要寻找答案，还要学会辨别传说与历史。';

export const CH1_CLOSING_QUOTE =
  '山有来历，水有回声，传说之外，还有等待发现的真实梅山。';

export const CH1_MAP_CLUES = [
  {
    id: 'clue-xuefeng',
    x: 24,
    y: 36,
    name: '雪峰山余脉',
    category: '山地格局',
    text: '古梅山依托雪峰山东麓及周边起伏山地，峰峦交错、溪谷纵横，在宋代以前曾是相对独立的山地生活圈。',
    source: '湘中历史地理研究概述',
  },
  {
    id: 'clue-core',
    x: 50,
    y: 52,
    name: '古梅山核心地域',
    category: '历史地域',
    text: '历史文献中的“梅山”并非单一景区或一座孤山，而是指代涵盖今湖南新化、安化及周边相关县市的一片较广区域。',
    source: '《宋史·梅山蛮传》及地方史研究',
  },
  {
    id: 'clue-zishui',
    x: 74,
    y: 32,
    name: '资水流域',
    category: '自然水系',
    text: '资水穿行湘中，既滋养两岸村落，也为古梅山与外界往来提供了天然水道，梅山龙宫即坐落在资水支流油溪一带。',
    source: '湖南省水系及新化县地理志',
  },
  {
    id: 'clue-xinhua',
    x: 61,
    y: 72,
    name: '今新化县（油溪乡）',
    category: '景区坐标',
    text: '今天的梅山龙宫位于湖南省娄底市新化县油溪乡，属于古梅山核心地域内的重要岩溶地质旅游景区。',
    source: '湖南省文化和旅游厅公开资料',
  },
];

export const CH1_LEVEL1_QUIZ = {
  question: '古梅山最适合理解为哪一种概念？',
  options: [
    '仅指梅山龙宫一个溶洞景区',
    '历史地域概念',
    '古代传说中虚构的海岛',
    '现代新开发的单一商业广场',
  ],
  correctIndex: 1,
  correctExplain:
    '回答准确！“古梅山”是一个历史地域概念，涵盖今湖南中部雪峰山与资水中游一带多个地区，梅山龙宫景区只是其中极具代表性的自然与文化窗口之一。',
  wrongExplain:
    '其实“古梅山”不是单一景区，也不是虚构海岛，而是一个历史地域概念，涉及今天湖南新化、安化等周边多个地区，具体范围需依据历史文献表述。',
  source: '《宋史·梅山蛮传》及湘中历史地理研究整理',
};

export const CH1_TIMELINE_CLUES = [
  {
    id: 'tl-1',
    correctSlot: 0,
    era: '宋代以前（唐及五代）',
    title: '古梅山聚居时期',
    detail: '资水中游群山环抱，古文献称其地族群自治、相对独立于中原州县体系之外。',
    source: '《宋史·梅山蛮传》',
  },
  {
    id: 'tl-2',
    correctSlot: 1,
    era: '北宋熙宁五年（1072年）',
    title: '章惇主持“开梅山”',
    detail: '北宋朝廷派遣章惇经略梅山，通过招抚与建置等方式将这一地区纳入州县治理。',
    source: '《宋史·神宗本纪》',
  },
  {
    id: 'tl-3',
    correctSlot: 2,
    era: '北宋设县建置后',
    title: '分设新化、安化两县',
    detail: '上梅山置新化县、下梅山置安化县，新化、安化两县县名沿用至今近千年。',
    source: '《宋史·地理志》',
  },
  {
    id: 'tl-4',
    correctSlot: 3,
    era: '宋元以降至当代',
    title: '融入湖湘人文脉络',
    detail: '道路与农桑交流日益加深，梅山地域文化与湖湘主流文化交融并传承至今。',
    source: '湖南地方史志综合整理',
  },
];

export const CH1_LEVEL2_QUIZ = {
  question: '宋代“开梅山”属于哪一类内容？',
  options: [
    '有史料记载的历史事件',
    '口耳相传的民间神话传说',
    '自然溶洞的地质形成过程',
    '本游戏原创的虚构剧情',
  ],
  correctIndex: 0,
  correctExplain:
    '判定正确！“开梅山”是发生于北宋熙宁五年（1072年）、见于《宋史》等正史文献的历史事件，它深刻改变了湘中地区的行政建置与历史进程。',
  wrongExplain:
    '“开梅山”并非神话传说或游戏虚构，而是有明确年份与文献记载的历史事件（北宋熙宁五年，1072年）。地方传说讲究意象流传，而历史事件必须依据可靠史料验证。',
  source: '《宋史·神宗本纪》《宋史·梅山蛮传》',
};

export const CH1_LEGEND_PANELS = [
  {
    id: 'lg-1',
    step: '第一幕',
    title: '黄帝登熊山，点化九龙峰',
    narrative: '相传黄帝登熊山，将九龙峰点化为九条青龙，云雾盘绕峰峦之间。',
    cluePrompt: '点击此处记录关键意象：传说源头',
    clueKeyword: '熊山 · 九龙峰 · 九条青龙',
    imageUrl: GENERATED_ASSETS.ch1LegendBearPeak.url,
    imageAlt: GENERATED_ASSETS.ch1LegendBearPeak.alt,
    imageCaption: GENERATED_ASSETS.ch1LegendBearPeak.caption,
  },
  {
    id: 'lg-2',
    step: '第二幕',
    title: '沿九股清泉，游入九龙池',
    narrative: '九条青龙沿九股清泉蜿蜒而下，汇入山间明镜般的九龙池中嬉戏。',
    cluePrompt: '点击此处记录关键意象：水路行迹',
    clueKeyword: '九股清泉 · 九龙池',
    imageUrl: GENERATED_ASSETS.ch1LegendNineStreams.url,
    imageAlt: GENERATED_ASSETS.ch1LegendNineStreams.alt,
    imageCaption: GENERATED_ASSETS.ch1LegendNineStreams.caption,
  },
  {
    id: 'lg-3',
    step: '第三幕',
    title: '转入资水，留恋梅山油溪',
    narrative: '青龙后来游入资水，最终深深留恋梅山油溪一带清幽奇峻的山水风光。',
    cluePrompt: '点击此处记录关键意象：停留之地',
    clueKeyword: '资水 · 梅山油溪',
    imageUrl: GENERATED_ASSETS.ch3UndergroundRiver.url,
    imageAlt: GENERATED_ASSETS.ch3UndergroundRiver.alt,
    imageCaption: '地方传说艺术意象插图 · 非实景拍摄',
  },
  {
    id: 'lg-4',
    step: '第四幕',
    title: '后人相传，名曰“梅山龙宫”',
    narrative: '因这段寄托山水之美的想象，后人便将油溪这处壮阔溶洞亲切地称作“梅山龙宫”。',
    cluePrompt: '点击此处记录关键意象：命名由来',
    clueKeyword: '梅山龙宫名称传说（非信史）',
    imageUrl: GENERATED_ASSETS.heroDragonPalace.url,
    imageAlt: GENERATED_ASSETS.heroDragonPalace.alt,
    imageCaption: '艺术意象示意图 · 非景区实拍照片',
  },
];

export const CH1_FACT_OR_LEGEND = [
  {
    id: 'fol-1',
    statement: '黄帝登熊山将九龙峰点化为九条青龙，青龙游入油溪成就“梅山龙宫”。',
    answer: 'legend' as const,
    explain: '这是优美的地方民间传说，承载先民对山水奇观的浪漫想象，并非已经证实的历史事实。',
    source: '新化地方民间传说整理',
  },
  {
    id: 'fol-2',
    statement: '北宋熙宁五年（1072年）朝廷“开梅山”后，在这一带设新化、安化两县。',
    answer: 'fact' as const,
    explain: '这是见于《宋史》等可靠史料的历史事件，新化与安化之名沿用至今。',
    source: '《宋史·神宗本纪》《宋史·地理志》',
  },
  {
    id: 'fol-3',
    statement: '九股清泉与九龙池的故事，说明龙宫名称融合了地方山水传说意象。',
    answer: 'legend' as const,
    explain: '该叙事属于口头流传的地方文化传说，欣赏其文学韵味的同时，应与信史和地质成因区分开。',
    source: '梅山民俗与地方名称传说资料',
  },
];

export const CH1_ARCHIVE_PILLARS = [
  {
    type: '历史',
    code: 'ARCHIVE · 01',
    title: '古梅山地域与宋代开梅山',
    color: '#B33A2E',
    body: '古梅山是历史地域概念，范围涉及今湖南中部多地。北宋熙宁五年（1072年）“开梅山”并设新化、安化两县，有明确正史文献可考。',
    basis: '依据：《宋史·神宗本纪》《宋史·梅山蛮传》',
  },
  {
    type: '传说',
    code: 'ARCHIVE · 02',
    title: '九龙峰与梅山龙宫名称叙事',
    color: '#2D6D7D',
    body: '黄帝点化九龙峰、青龙沿九股清泉入九龙池与资水、留恋油溪而得名“梅山龙宫”的故事，属于浪漫的地方民间传说，而非证实的信史。',
    basis: '性质：地方口传民俗叙事（非历史实证）',
  },
  {
    type: '科学',
    code: 'ARCHIVE · 03',
    title: '溶洞、地下河与钟乳石成因',
    color: '#2E6B5E',
    body: '梅山龙宫内的溶洞大厅、地下暗河与钟乳石并非神话力量所造，而需从喀斯特地质学角度理解：即水与石灰岩历经漫长岁月的溶蚀与沉积。',
    basis: '学科：岩溶地质学（将在第二章深入模拟）',
  },
];

export const CH1_FINAL_JUDGMENTS = [
  {
    id: 'fj-1',
    statement: '“梅山龙宫”是九条青龙真的钻进地下挖出来的宫殿。',
    answer: false,
    explain: '错误！九龙传说属于地方民间故事；梅山龙宫溶洞是地下水在漫长地质年代中溶蚀石灰岩形成的自然奇观。',
  },
  {
    id: 'fj-2',
    statement: '认识梅山龙宫时，应当把历史文献、地方传说和地质科学分开看待。',
    answer: true,
    explain: '正确！区分史实、传说与科学，正是“寻龙调查员”最重要的理性探索素养。',
  },
  {
    id: 'fj-3',
    statement: '宋代“开梅山”和“古梅山”范围，都可以脱离历史资料随意编造。',
    answer: false,
    explain: '错误！历史年代、地域范围与建县事件必须依据可靠史料表述，不能凭空想象或夸大。',
  },
];
