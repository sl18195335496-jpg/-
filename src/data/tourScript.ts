import terracesRealUrl from '../assets/images/ziquejie_terraces_real_1797496666778.jpg';
import villageRealUrl from '../assets/images/meishan_village_real_1797496665708.jpg';
import portalRealUrl from '../assets/images/meishan_portal_real_1797496665794.jpg';
import cavernRealUrl from '../assets/images/meishan_cavern_real_1797496666736.jpg';
import overlookRealUrl from '../assets/images/meishan_overlook_real_1797496667079.jpg';

export type LanguageMode = 'bilingual' | 'zh' | 'en';
export type RealmType = 'surface' | 'transition' | 'subterranean';

export interface BilingualText {
  zh: string;
  en: string;
}

export interface HotspotFact {
  label: BilingualText;
  value: BilingualText;
}

export interface TourHotspot {
  id: string;
  tag: BilingualText;
  title: BilingualText;
  subtitle: BilingualText;
  conciseCopy: BilingualText;
  detailCopy: BilingualText;
  facts: HotspotFact[];
  worldAnchor: [number, number, number];
  isTransition?: boolean;
  previewImage: string;
}

export interface TourChapter {
  id: string;
  index: number;
  shortLabel: BilingualText;
  timeRangeLabel: string;
  startSec: number;
  endSec: number;
  elevationLabel: string;
  realm: RealmType;
  realmLabel: BilingualText;
  cameraDescription: BilingualText;
  ambienceDescription: BilingualText;
  narrationStartSec: number;
  narrationText: BilingualText;
  panoTextureUrl: string;
  hotspot: TourHotspot;
}

export const TOTAL_DURATION_SEC = 60;

export const TOUR_IMAGES = {
  terraces: terracesRealUrl,
  village: villageRealUrl,
  portal: portalRealUrl,
  cavern: cavernRealUrl,
  overlook: overlookRealUrl,
};

export const TOUR_CHAPTERS: TourChapter[] = [
  {
    id: 'terraces',
    index: 1,
    shortLabel: { zh: '梯田航拍', en: 'Terraces' },
    timeRangeLabel: '00–12s',
    startSec: 0,
    endSec: 12,
    elevationLabel: '+960m ASL',
    realm: 'surface',
    realmLabel: {
      zh: '地表 · 千年农耕史诗',
      en: 'Surface · Millennial Agrarian Epic',
    },
    cameraDescription: {
      zh: 'VR第一视角缓缓推近紫鹊界梯田航拍远景，云雾缠绕层层田埂，山野开阔，无人声喧嚣。',
      en: 'First-person aerial push-in over misty Ziquejie rice terraces winding across open mountain slopes.',
    },
    ambienceDescription: {
      zh: '远山风声、轻鸟鸣',
      en: 'Mountain breeze & distant birdsong',
    },
    narrationStartSec: 2.2,
    narrationText: {
      zh: '我们踏入古梅山大地，先赴一场地表的千年之约。',
      en: 'Stepping into ancient Meishan, we first keep a thousand-year covenant upon the earth’s surface.',
    },
    panoTextureUrl: terracesRealUrl,
    hotspot: {
      id: 'hotspot-terraces',
      tag: { zh: '热点 01 · 梯田', en: 'Hotspot 01 · Terraces' },
      title: { zh: '紫鹊界梯田', en: 'Ziquejie Terraces' },
      subtitle: {
        zh: '世界灌溉工程遗产',
        en: 'World Heritage Irrigation Structure',
      },
      conciseCopy: {
        zh: '海拔500—1200米花岗岩山地间，两千余年无水库自流灌溉的农耕奇迹。',
        en: 'Two millennia of reservoir-free gravity irrigation carved across granite slopes from 500 to 1,200 meters.',
      },
      detailCopy: {
        zh: '紫鹊界梯田依雪峰山余脉自然等高线开垦，依靠森林涵养水源与山体风化裂隙渗流，实现“山有多高，水就有多高”的天然自流灌溉体系，入选首批世界灌溉工程遗产名录。',
        en: 'Following the natural contours of the Xuefeng Mountains, Ziquejie relies on forest water retention and fractured granite seepage rather than dams—sustaining an unbroken gravity-fed rice ecosystem for over 2,000 years.',
      },
      facts: [
        {
          label: { zh: '遗产认证', en: 'Heritage Status' },
          value: { zh: '世界灌溉工程遗产 (WHIS)', en: 'WHIS & GIAHS Listed' },
        },
        {
          label: { zh: '海拔跨度', en: 'Elevation Span' },
          value: { zh: '500 – 1,200 m', en: '500 – 1,200 m ASL' },
        },
        {
          label: { zh: '水文智慧', en: 'Hydrology' },
          value: { zh: '无坝无库 · 山泉自流', en: 'Zero-Dam Natural Seepage' },
        },
      ],
      worldAnchor: [-6.5, 3.8, -16],
      previewImage: terracesRealUrl,
    },
  },
  {
    id: 'village',
    index: 2,
    shortLabel: { zh: '古村溪径', en: 'Village' },
    timeRangeLabel: '12–26s',
    startSec: 12,
    endSec: 26,
    elevationLabel: '+620m ASL',
    realm: 'surface',
    realmLabel: {
      zh: '地表 · 乡土营造智慧',
      en: 'Surface · Vernacular Architecture',
    },
    cameraDescription: {
      zh: '沿着古村湿润的青石板路缓步向前，溪流蜿蜒穿行，杉木干栏吊脚楼静立坡畔。',
      en: 'Gliding along the quiet flagstone path beside the winding creek and weathered cedar stilt houses.',
    },
    ambienceDescription: {
      zh: '溪水叮咚、轻脚步声',
      en: 'Babbling creek & soft footsteps',
    },
    narrationStartSec: 13.5,
    narrationText: {
      zh: '依山而建的村落与溪流相伴，先民因地制宜，造就人与自然共生的生态图景。',
      en: 'Mountain villages rest beside winding streams—built with local timber and stone in quiet harmony with the terrain.',
    },
    panoTextureUrl: villageRealUrl,
    hotspot: {
      id: 'hotspot-village',
      tag: { zh: '热点 02 · 乡土民居', en: 'Hotspot 02 · Architecture' },
      title: { zh: '梅山山地民居', en: 'Meishan Stilt Dwellings' },
      subtitle: {
        zh: '顺应山势的乡土营造智慧',
        en: 'Terrain-Adaptive Timber Craft',
      },
      conciseCopy: {
        zh: '穿斗式杉木吊脚楼，以石砌台基避湿顺坡，不破坏山体自然径流脉络。',
        en: 'Mortise-and-tenon cedar stilt houses elevated on dry-stone plinths to respect hillside drainage.',
      },
      detailCopy: {
        zh: '古梅山先民就地取材，采用杉木穿斗式木构架与干栏式吊脚做法，底部石基顺应坡地起伏而不大面积开挖山体，既防潮通风，又完整保留了地表溪流与梯田水系。',
        en: 'Crafted from local fir without heavy hillside excavation, these elevated timber structures allow monsoon runoff and mountain springs to flow unobstructed beneath living quarters directly into terraced fields below.',
      },
      facts: [
        {
          label: { zh: '木构形制', en: 'Timber Frame' },
          value: { zh: '穿斗式干栏吊脚楼', en: 'Chuan-Dou Stilt Joinery' },
        },
        {
          label: { zh: '选址格局', en: 'Settlement' },
          value: { zh: '背山面水 · 溪田相依', en: 'Ridge-Backed & Creek-Side' },
        },
        {
          label: { zh: '生态价值', en: 'Ecology' },
          value: { zh: '顺坡架空 · 留水于田', en: 'Permeable Natural Drainage' },
        },
      ],
      worldAnchor: [6.4, 2.2, -13],
      previewImage: villageRealUrl,
    },
  },
  {
    id: 'transition',
    index: 3,
    shortLabel: { zh: '水脉入地', en: 'Portal' },
    timeRangeLabel: '26–36s',
    startSec: 26,
    endSec: 36,
    elevationLabel: '+180m Portal',
    realm: 'transition',
    realmLabel: {
      zh: '表里衔接 · 水脉潜行',
      en: 'Transition · Subterranean Descent',
    },
    cameraDescription: {
      zh: '视线顺着清冽溪流穿石而过，光影由明转暗，随水面波纹柔和潜入喀斯特山体洞口。',
      en: 'Following the crystal mountain stream over mossy boulders as daylight dims into the karst cave portal.',
    },
    ambienceDescription: {
      zh: '水声渐沉，风声慢慢褪去',
      en: 'Mountain wind fades into deep water resonance',
    },
    narrationStartSec: 27.2,
    narrationText: {
      zh: '梅山的故事不止地表，流水还在山体深处，镌刻着亿万年的时光。',
      en: 'Meishan’s story reaches far beneath the surface, where flowing water has carved deep stone for hundreds of millions of years.',
    },
    panoTextureUrl: portalRealUrl,
    hotspot: {
      id: 'hotspot-transition',
      tag: { zh: '过渡提示 · 水脉', en: 'Transition · Hydro-Portal' },
      title: { zh: '向下，去往梅山地心', en: 'Descent to the Underground Realm' },
      subtitle: {
        zh: '地表溪流向地下喀斯特水系的潜行转折',
        en: 'From Surface Runoff to Karst River',
      },
      conciseCopy: {
        zh: '地表溪水沿灰岩裂隙下渗，完成从人文农耕史诗向亿万年地质长卷的时空切换。',
        en: 'Surface waters slip into soluble limestone fissures, bridging human agriculture with deep geological time.',
      },
      detailCopy: {
        zh: '在空间叙事上，“水”是串联紫鹊界与梅山龙宫的隐性主线：地表溪水滋养梯田与村落，渗入可溶性碳酸盐岩层后化作地下暗河，历经数亿年溶蚀出庞大的地下宫殿。',
        en: 'Water acts as the invisible narrative thread uniting both wonders: the same rainfall that feeds Ziquejie’s rice paddies percolates into carbonate bedrock to sculpt the vast subterranean galleries of Meishan Dragon Palace.',
      },
      facts: [
        {
          label: { zh: '水文路径', en: 'Pathway' },
          value: { zh: '地表溪流 → 岩溶伏流', en: 'Creek → Karst Sinkhole' },
        },
        {
          label: { zh: '转场手法', en: 'Transition' },
          value: { zh: '水波光影渐隐叠化', en: 'Water Ripple & Light Crossfade' },
        },
        {
          label: { zh: '声景切换', en: 'Acoustic Shift' },
          value: { zh: '山风渐退 · 低频水鸣', en: 'Wind Decay → Cavern Depth' },
        },
      ],
      worldAnchor: [0, -0.3, -10.5],
      isTransition: true,
      previewImage: portalRealUrl,
    },
  },
  {
    id: 'cavern',
    index: 4,
    shortLabel: { zh: '龙宫溶洞', en: 'Dragon Palace' },
    timeRangeLabel: '36–48s',
    startSec: 36,
    endSec: 48,
    elevationLabel: '-140m Subterranean',
    realm: 'subterranean',
    realmLabel: {
      zh: '地心 · 亿万年地质长卷',
      en: 'Subterranean · Geological Scroll',
    },
    cameraDescription: {
      zh: '步入梅山龙宫巨大洞厅，地下暗河水平如镜，温润地质暖光照亮千姿百态的钟乳石幕。',
      en: 'Entering the vaulted limestone hall of Meishan Dragon Palace, where subterranean waters mirror towering stalactite curtains.',
    },
    ambienceDescription: {
      zh: '洞厅混响、水滴声',
      en: 'Cavern reverberation & resonant water drops',
    },
    narrationStartSec: 37.2,
    narrationText: {
      zh: '亿万年流水不停溶蚀岩层，雕琢出洞厅、地下长河与千姿百态的钟乳石。',
      en: 'For eons, subterranean currents have dissolved solid limestone into towering halls, silent rivers, and sculpted speleothems.',
    },
    panoTextureUrl: cavernRealUrl,
    hotspot: {
      id: 'hotspot-cavern',
      tag: { zh: '热点 03 · 溶洞', en: 'Hotspot 03 · Karst Cavern' },
      title: { zh: '梅山龙宫', en: 'Meishan Dragon Palace' },
      subtitle: {
        zh: '流水溶蚀形成的地下溶洞系统',
        en: 'Multi-Tiered Karst Cavern System',
      },
      conciseCopy: {
        zh: '大型层楼式喀斯特溶洞群，地下暗河蜿蜒贯通，钟乳石、石笋历亿万年沉积成形。',
        en: 'A multi-level limestone cave system hollowed by underground rivers and adorned with mineral formations over millions of years.',
      },
      detailCopy: {
        zh: '梅山龙宫发育于距今约两亿余年的灰岩地层，含二氧化碳的地下水沿岩层裂隙长期溶蚀扩大形成巨型洞厅，随后碳酸钙饱和析出、滴水沉积，塑造出石钟乳、石笋与石幔共生的地下奇观。',
        en: 'Formed in 200-million-year-old carbonate strata, slightly acidic groundwater slowly enlarged fractures into monumental chambers before mineral-rich drips precipitated delicate stalactites, stalagmites, and fluted stone curtains.',
      },
      facts: [
        {
          label: { zh: '岩溶成因', en: 'Genesis' },
          value: { zh: '碳酸盐岩溶蚀与沉积', en: 'Karst Dissolution & Deposition' },
        },
        {
          label: { zh: '空间结构', en: 'Morphology' },
          value: { zh: '层楼式洞厅 · 地下长河', en: 'Tiered Halls & Navigable River' },
        },
        {
          label: { zh: '演化尺度', en: 'Timescale' },
          value: { zh: '两亿年地质演化印记', en: '~200 Million Years' },
        },
      ],
      worldAnchor: [-5.6, 3.2, -14.5],
      previewImage: cavernRealUrl,
    },
  },
  {
    id: 'finale',
    index: 5,
    shortLabel: { zh: '一山两境', en: 'Dual Realms' },
    timeRangeLabel: '48–60s',
    startSec: 48,
    endSec: 60,
    elevationLabel: '+1,120m Overlook',
    realm: 'subterranean',
    realmLabel: {
      zh: '一山两境 · 表里对照收束',
      en: 'Dual Realms · Surface & Subterranean Synthesis',
    },
    cameraDescription: {
      zh: '视野缓缓抬升至暮色群峰全景，回望古梅山“地表人文”与“地心地质”并峙的壮阔格局。',
      en: 'Rising to a sweeping twilight ridge panorama—uniting Meishan’s human surface heritage and hidden subterranean majesty.',
    },
    ambienceDescription: {
      zh: '水滴声慢慢淡去，余音安静',
      en: 'Water drops fade into tranquil mountain stillness',
    },
    narrationStartSec: 49.0,
    narrationText: {
      zh: '一山藏两境，地表是农耕文明，地心是地质画卷，这就是古梅山独有的浪漫。',
      en: 'One mountain holds two worlds: living agrarian civilization above, timeless geological artistry below—the singular romance of ancient Meishan.',
    },
    panoTextureUrl: overlookRealUrl,
    hotspot: {
      id: 'hotspot-finale',
      tag: { zh: '热点 04 · 总结', en: 'Hotspot 04 · Synthesis' },
      title: { zh: '一山两境', en: 'One Mountain, Two Realms' },
      subtitle: {
        zh: '人文史诗 · 地质长卷',
        en: 'Agrarian Epic · Geological Scroll',
      },
      conciseCopy: {
        zh: '同一座古梅山，“表”为两千年稻作农耕史诗，“里”为亿万年喀斯特地质秘境。',
        en: 'Within a single mountain system: two millennia of terraced rice cultivation above and hundreds of millions of years of karst wonder below.',
      },
      detailCopy: {
        zh: '全片以“一山两境，一表一里”收尾：通过中英双语沉浸漫游、自由前行推进与克制纪实的视觉语言，让海内外观众在60秒内读懂古梅山人与自然双向奔赴的时空诗意。',
        en: 'Concluding with a dual-realm synthesis, this bilingual walkable VR showcase lets domestic and international visitors freely glide from cloud-kissed rice terraces into echoing limestone caverns—experiencing heritage through autonomous exploration.',
      },
      facts: [
        {
          label: { zh: '核心立意', en: 'Core Theme' },
          value: { zh: '表里互文 · 双境共生', en: 'Surface Culture × Deep Geology' },
        },
        {
          label: { zh: '漫游模式', en: 'Navigation' },
          value: { zh: '360°环视 + 自由前行滑步', en: '360° Look + Forward Walk/Glide' },
        },
        {
          label: { zh: '导览语言', en: 'Languages' },
          value: { zh: '中英双语语音与字幕', en: 'Bilingual Voice & Subtitles' },
        },
      ],
      worldAnchor: [4.2, 4.4, -16],
      previewImage: overlookRealUrl,
    },
  },
];

export const PURE_VOICEOVER_ZH = TOUR_CHAPTERS.map((c) => c.narrationText.zh).join('\n');
export const PURE_VOICEOVER_EN = TOUR_CHAPTERS.map((c) => c.narrationText.en).join('\n');

export const PROMO_AND_UPGRADE_IDEAS = [
  {
    title: {
      zh: '1. 增加“地表—地心”垂直剖面定位尺（深度感知感更强）',
      en: '1. Vertical Elevation Telemetry Gauge (+960m → -140m)',
    },
    detail: {
      zh: '当观众在VR中往前走、下潜入洞时，左侧用一条极细的海拔标尺实时显示从 +960m 梯田降至 -140m 溶洞的垂直落差，“一表一里”的空间冲击力会瞬间拉满。',
      en: 'Displaying a subtle real-time altitude indicator (+960m terraces descending to -140m caverns) reinforces the spatial contrast between surface and underground.',
    },
  },
  {
    title: {
      zh: '2. 外宣场景加入“中英双语配音+明信片分享”',
      en: '2. Bilingual Voiceover & Shareable Heritage Postcard',
    },
    detail: {
      zh: '紫鹊界已是世界灌溉工程遗产，加入英文解说词与双语字幕后，可直接用于文旅海外宣发、高校双语展演或新化国际文旅推介会。',
      en: 'With Ziquejie holding UNESCO/WHIS recognition, synchronized English narration and bilingual captions make the tour immediately ready for international cultural promotion.',
    },
  },
  {
    title: {
      zh: '3. 实拍素材替换建议：用手机全景模式（Pano）拍真实现场',
      en: '3. Field Capture Tip: Use Smartphone Panorama Mode',
    },
    detail: {
      zh: '答辩或正式宣传时，用手机“全景模式”在梯田田埂、古村石桥和溶洞厅各扫一张横幅全景图替换进程序，就能获得零失真、完全属于你自己的真实实景VR漫游。',
      en: 'Replacing the backdrop images with real wide-angle panorama shots captured on-site with a phone creates a 100% authentic, zero-artifact documentary walkthrough.',
    },
  },
];
