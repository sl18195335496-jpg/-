import type { ScenicVisualSlot } from '../types/game';

export const GENERATED_ASSETS = {
  heroDragonPalace: {
    url: '/src/assets/images/hero_dragon_palace_1797663006065.jpg',
    alt: '梅山龙宫地下溶洞与暗河艺术意象图',
    caption: '概念示意图，非景区实拍',
  },
  scenicEntrance: {
    url: '/src/assets/images/scenic_entrance_1797664543329.jpg',
    alt: '梅山龙宫山水入口与岩溶峡谷环境概念示意图',
    caption: '概念示意图，非景区实拍',
  },
  ch1AncientMap: {
    url: '/src/assets/images/ch1_ancient_meishan_map_1797663006068.jpg',
    alt: '古梅山山水舆图卷轴艺术示意图',
    caption: '概念示意图 · 原创艺术舆图，非真实古籍原件',
  },
  ch2KarstGeology: {
    url: '/src/assets/images/ch2_karst_geology_1797663006271.jpg',
    alt: '喀斯特溶洞与钟乳石石笋地质剖面示意图',
    caption: '概念示意图 · 地质科普剖面，非景区实拍',
  },
  ch3UndergroundRiver: {
    url: '/src/assets/images/ch3_underground_river_1797663004799.jpg',
    alt: '地下河幽谷倒影与扁舟艺术意象图',
    caption: '概念示意图，非景区实拍',
  },
  ch3CanyonSky: {
    url: '/src/assets/images/ch3_canyon_sky_single_1797664564121.jpg',
    alt: '峡谷云天窄高岩溶洞道概念示意图',
    caption: '概念示意图，非景区实拍',
  },
  ch4CaveFormations: {
    url: '/src/assets/images/ch4_cave_formations_1797663007333.jpg',
    alt: '溶洞钟乳石柱与钙华边石坝艺术渲染图',
    caption: '概念示意图，非景区实拍',
  },
  ch4NezhaWonder: {
    url: '/src/assets/images/ch4_nezha_wonder_1797664542458.jpg',
    alt: '独立石笋与莲瓣状钙华沉积概念示意图',
    caption: '概念示意图，非景区实拍',
  },
  ch4YuhuangHall: {
    url: '/src/assets/images/ch4_yuhuang_hall_1797664544317.jpg',
    alt: '宏大溶洞大厅与垂悬石幔群概念示意图',
    caption: '概念示意图，非景区实拍',
  },
  ch4GoldMountain: {
    url: '/src/assets/images/ch4_gold_mountain_1797664546753.jpg',
    alt: '暖色光影下钙华边石坝与浅水倒影概念示意图',
    caption: '概念示意图，非景区实拍',
  },
  ch4AncientRiverbed: {
    url: '/src/assets/images/ch4_ancient_riverbed_1797664545819.jpg',
    alt: '古地下河冲蚀槽与鹅卵石沉积层概念示意图',
    caption: '概念示意图，非景区实拍',
  },
  ch5MeishanHeritage: {
    url: '/src/assets/images/ch5_meishan_heritage_1797663007583.jpg',
    alt: '梅山傩面与古铜鼓纹样艺术海报图',
    caption: '概念示意图 · 文化元素意象插图，非文物实拍',
  },
  ch1LegendBearPeak: {
    url: '/src/assets/images/ch1_legend_bear_peak_1797663621139.jpg',
    alt: '熊山云雾与九龙峰化青龙东方幻想意象画',
    caption: '地方传说艺术意象插图 · 非历史实景',
  },
  ch1LegendNineStreams: {
    url: '/src/assets/images/ch1_legend_nine_streams_1797663621264.jpg',
    alt: '九股清泉汇入九龙池与资水山水长卷意象画',
    caption: '地方传说艺术意象插图 · 非历史实景',
  },
} as const;

/**
 * 8 大独立景区视觉素材槽位（不复用同一张洞穴图）
 * 接入真实素材方式：在对应条目填入 authorizedRealUrl（景区官方授权实拍图），界面会自动切换标签为“景区授权实拍”。
 */
export const SCENIC_VISUAL_SLOTS: ScenicVisualSlot[] = [
  {
    id: 'slot-entrance',
    title: '梅山龙宫景区入口与整体环境',
    category: '入口与山水',
    authorizedRealUrl: '',
    conceptUrl: GENERATED_ASSETS.scenicEntrance.url,
    alt: GENERATED_ASSETS.scenicEntrance.alt,
    description: '位于湖南省娄底市新化县油溪乡、资水流域周边山地之中，山谷翠竹与石灰岩陡崖相映，是“水旱结合”岩溶洞群的门户环境。',
    observationFocus: '观察周边雪峰余脉地貌起伏、河谷走向与洞口岩层露头。',
    onSiteTip: '现场观察提示：入洞前可在洞外广场感受山谷与洞口的气温差异，并留意当日安全提示牌。',
    sourceLabel: '概念示意图，非景区实拍',
  },
  {
    id: 'slot-canyon-sky',
    title: '峡谷云天',
    category: '第三章 · 暗河洞道',
    authorizedRealUrl: '',
    conceptUrl: GENERATED_ASSETS.ch3CanyonSky.url,
    alt: GENERATED_ASSETS.ch3CanyonSky.alt,
    description: '呈现窄高峡谷型洞道特征，两侧陡峭岩壁沿竖向节理被地下水长期下切冲蚀，水汽与柔和光影营造出如望云天的纵深层次。',
    observationFocus: '留意顶部裂隙宽度、岩壁竖向冲蚀纹路与水面折射光带。',
    onSiteTip: '现场观察提示：仰望高耸岩缝时请站稳或稳坐游船，切勿在行走中低头看屏幕。',
    sourceLabel: '概念示意图，非景区实拍',
  },
  {
    id: 'slot-nezha',
    title: '哪吒出世',
    category: '第四章 · 溶洞奇观',
    authorizedRealUrl: '',
    conceptUrl: GENERATED_ASSETS.ch4NezhaWonder.url,
    alt: GENERATED_ASSETS.ch4NezhaWonder.alt,
    description: '独立复合石笋与底部外翻弧形钙华片状沉积相结合，因造型神似破莲而出而被赋予富有童趣的文化审美命名。',
    observationFocus: '区分石笋主柱与底座层叠的钙华莲瓣沉积结构。',
    onSiteTip: '现场观察提示：试着从斜侧面看底部弧形边沿，感受水滴沉积如何塑出“花瓣”质感。',
    sourceLabel: '概念示意图，非景区实拍',
  },
  {
    id: 'slot-yuhuang',
    title: '玉皇天宫',
    category: '第四章 · 溶洞奇观',
    authorizedRealUrl: '',
    conceptUrl: GENERATED_ASSETS.ch4YuhuangHall.url,
    alt: GENERATED_ASSETS.ch4YuhuangHall.alt,
    description: '由长期溶蚀扩展与局部顶板调整形成的高大洞厅，密集垂悬的钟乳石、石幔与石柱共同构成宏伟的自然石构空间。',
    observationFocus: '观察穹顶垂帘状石幔、立柱连接处与大厅空间尺度。',
    onSiteTip: '现场观察提示：请留意头顶不同粗细的钟乳石与石柱，对比哪些仍在渗水生长。',
    sourceLabel: '概念示意图，非景区实拍',
  },
  {
    id: 'slot-gold-mountain',
    title: '水中金山',
    category: '第四章 · 溶洞奇观',
    authorizedRealUrl: '',
    conceptUrl: GENERATED_ASSETS.ch4GoldMountain.url,
    alt: GENERATED_ASSETS.ch4GoldMountain.alt,
    description: '含微量铁质氧化物的碳酸钙沉积体本身略带黄褐色，配合阶梯状钙华边石坝、暖色光影与静水倒影呈现金色视觉印象。',
    observationFocus: '观察浅水池弧形堤堰（钙华边石坝）及光线反射造成的色泽变化。',
    onSiteTip: '现场观察提示：对比背光面与迎光面的岩石本色，理解它为何不是黄金而是矿物显色。',
    sourceLabel: '概念示意图，非景区实拍',
  },
  {
    id: 'slot-riverbed',
    title: '远古河床',
    category: '第四章 · 溶洞奇观',
    authorizedRealUrl: '',
    conceptUrl: GENERATED_ASSETS.ch4AncientRiverbed.url,
    alt: GENERATED_ASSETS.ch4AncientRiverbed.alt,
    description: '当洞穴抬升或地下水位下降后暴露出来的旧河道遗迹，顺滑的弧形冲蚀槽壁与圆润砾石记录着昔日地下水的流动轨迹。',
    observationFocus: '辨认岩壁波浪状冲蚀槽与底部被水流磨圆的砾石分布。',
    onSiteTip: '现场观察提示：顺着石槽弯曲方向推测当年地下河可能流经的高度与方向。',
    sourceLabel: '概念示意图，非景区实拍',
  },
  {
    id: 'slot-river-tour',
    title: '地下河游览场景',
    category: '第三章 · 水陆体验',
    authorizedRealUrl: '',
    conceptUrl: GENERATED_ASSETS.ch3UndergroundRiver.url,
    alt: GENERATED_ASSETS.ch3UndergroundRiver.alt,
    description: '梅山龙宫“水旱结合”的核心亮点之一，游人乘舟静行于幽深暗河航道之中，感受洞内恒温凉意、镜面倒影与多向水声回响。',
    observationFocus: '观察岩壁水线痕、平静水面的对称倒影与暗河回声节奏。',
    onSiteTip: '现场观察提示：乘船期间请稳坐扶好、勿伸手戏水，把记录留到上岸后的安全休息区。',
    sourceLabel: '概念示意图，非景区实拍',
  },
  {
    id: 'slot-meishan-culture',
    title: '梅山文化与地方民俗',
    category: '第五章 · 非遗人文',
    authorizedRealUrl: '',
    conceptUrl: GENERATED_ASSETS.ch5MeishanHeritage.url,
    alt: GENERATED_ASSETS.ch5MeishanHeritage.alt,
    description: '以新化山歌、梅山傩戏木雕面具、铜鼓节拍与倒立张五郎民俗记忆为代表，展现古梅山地区独具张力的山地人文生态。',
    observationFocus: '留意面具雕刻线条、五声山歌长音及鼓点节奏特征。',
    onSiteTip: '现场观察提示：游览前后可在新化当地文化展示区留意非遗实物与民俗演出官方公告。',
    sourceLabel: '概念示意图 · 文化意象插图，非文物实拍',
  },
];

export function resolveScenicSlot(slot: ScenicVisualSlot): {
  url: string;
  isAuthorizedReal: boolean;
  badgeText: string;
} {
  const realUrl = (slot.authorizedRealUrl || '').trim();
  if (realUrl) {
    return {
      url: realUrl,
      isAuthorizedReal: true,
      badgeText: '景区授权实拍',
    };
  }
  return {
    url: slot.conceptUrl,
    isAuthorizedReal: false,
    badgeText: slot.sourceLabel || '概念示意图，非景区实拍',
  };
}

