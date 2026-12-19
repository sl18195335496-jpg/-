import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, RotateCcw, ScanEye } from 'lucide-react';
import { GENERATED_ASSETS } from '../../data/assets';
import { CHAPTER_4_LANDSCAPES, CHAPTERS, QUIZ_QUESTIONS } from '../../data/chapters';
import type { ChapterId, GameProgressState, QuizQuestion } from '../../types/game';
import { QuizBlock } from '../QuizBlock';
import { RealScenicConnection } from '../RealScenicConnection';
import { SafeImage } from '../SafeImage';
import { SealEmblem } from '../SealEmblem';

interface Chapter4Props {
  progress: GameProgressState;
  onCompleteTask: (chapter: ChapterId, taskId: string, points: number, clue?: string) => void;
  onAnswerQuiz: (q: QuizQuestion, selectedIndex: number) => void;
  onCollectSeal: (chapter: ChapterId) => void;
  onFindHidden?: (missionId: string, points: number, label: string) => void;
  onOpenArDemo: () => void;
  onBackToMap: () => void;
  onNextChapter: () => void;
}

interface WonderHotspot {
  id: string;
  x: number;
  y: number;
  title: string;
  insight: string;
  hiddenMissionId?: string;
}

const WONDER_MEDIA: Record<
  string,
  { url: string; caption: string; onSiteTip: string; hotspots: WonderHotspot[] }
> = {
  'ls-nezha': {
    url: GENERATED_ASSETS.ch4NezhaWonder.url,
    caption: GENERATED_ASSETS.ch4NezhaWonder.caption,
    onSiteTip: '现场观察提示：站在安全观景线外留意石笋底部的层叠片状结构，体会水滴如何在漫长岁月中塑出“莲座”形态。',
    hotspots: [
      {
        id: 'hs-nz-top',
        x: 37,
        y: 34,
        title: '复合石笋主柱',
        insight: '洞顶渗水长期滴落在固定位置，碳酸钙由下向上堆积形成挺拔主柱。',
      },
      {
        id: 'hs-nz-lotus',
        x: 52,
        y: 72,
        title: '莲瓣状钙华边石',
        insight: '浅水溢流沉积向外层叠扩散，被游客联想为“莲花座”，实属自然岩溶构造。',
      },
    ],
  },
  'ls-yuhuang': {
    url: GENERATED_ASSETS.ch4YuhuangHall.url,
    caption: GENERATED_ASSETS.ch4YuhuangHall.caption,
    onSiteTip: '现场观察提示：抬头比较穹顶垂帘与粗壮石柱的连接处，分辨哪些仍保持湿润反光。',
    hotspots: [
      {
        id: 'hs-yh-curtain',
        x: 42,
        y: 26,
        title: '垂帘状石幔群',
        insight: '水流沿倾斜洞顶缓缓淌落并沉积形成帷幕状钙华，造就“宫阙穹顶”的空间感。',
      },
      {
        id: 'hs-yh-pillar',
        x: 76,
        y: 56,
        title: '巨型贯通石柱',
        insight: '上方钟乳石与下方石笋经历数万乃至数十万年相接而成，支撑视觉上的殿堂格局。',
      },
    ],
  },
  'ls-gold': {
    url: GENERATED_ASSETS.ch4GoldMountain.url,
    caption: GENERATED_ASSETS.ch4GoldMountain.caption,
    onSiteTip: '现场观察提示：对比背光阴影面与暖灯迎光面的岩色，就能明白它并非黄金而是含铁矿物与光影反射。',
    hotspots: [
      {
        id: 'hs-gd-mound',
        x: 30,
        y: 30,
        title: '含铁碳酸钙沉积体',
        insight: '岩石中混入微量铁质氧化物本身呈淡黄褐，暖色灯光放大了“金山”观感。',
      },
      {
        id: 'hs-gd-rimstone',
        x: 58,
        y: 72,
        title: '钙华边石坝（隐藏彩蛋）',
        insight: '层层叠叠的弧形池堰叫“钙华边石坝”，是含碳酸钙流水缓慢溢流析出的珍贵自然奇迹。',
        hiddenMissionId: 'hm-rimstone',
      },
    ],
  },
  'ls-riverbed': {
    url: GENERATED_ASSETS.ch4AncientRiverbed.url,
    caption: GENERATED_ASSETS.ch4AncientRiverbed.caption,
    onSiteTip: '现场观察提示：顺着石槽弯曲方向与圆润砾石的排列，推测昔日暗河流动的路径。',
    hotspots: [
      {
        id: 'hs-rb-wall',
        x: 38,
        y: 38,
        title: '弧形流水冲蚀槽',
        insight: '洞穴抬升前，高速地下水持续冲刷灰岩侧壁打磨出顺滑波纹。',
      },
      {
        id: 'hs-rb-pebble',
        x: 54,
        y: 78,
        title: '磨圆砾石沉积层',
        insight: '古河道暴露后留下的圆润卵石，是地下河曾经奔流不息的“地质年轮”。',
      },
    ],
  },
};

const SOLVED_TILES = [0, 1, 2, 3, 4, 5];
const INITIAL_SHUFFLED = [3, 0, 5, 1, 4, 2];

export const Chapter4StoneWonders: React.FC<Chapter4Props> = ({
  progress,
  onCompleteTask,
  onAnswerQuiz,
  onCollectSeal,
  onFindHidden,
  onOpenArDemo,
  onBackToMap,
  onNextChapter,
}) => {
  const meta = CHAPTERS[3];
  const [selectedLandscapeId, setSelectedLandscapeId] = useState(CHAPTER_4_LANDSCAPES[0].id);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [tiles, setTiles] = useState<number[]>(INITIAL_SHUFFLED);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);

  const chapterQuestions = useMemo(
    () => QUIZ_QUESTIONS.filter((q) => q.chapter === 4),
    []
  );

  const activeLandscape =
    CHAPTER_4_LANDSCAPES.find((l) => l.id === selectedLandscapeId) || CHAPTER_4_LANDSCAPES[0];
  const activeMedia = WONDER_MEDIA[activeLandscape.id] || WONDER_MEDIA['ls-nezha'];
  const activeHotspot = activeMedia.hotspots.find((h) => h.id === activeHotspotId) || null;

  const isPuzzleSolved = tiles.every((t, i) => t === SOLVED_TILES[i]);
  const earnedSeal = progress.collectedSeals.includes(4);
  const doneTasks = progress.completedChapterTasks[4] || [];
  const answeredCount = chapterQuestions.filter(
    (q) => Boolean(progress.answeredQuizzes[q.id])
  ).length;

  const handleSelectLandscape = (id: string) => {
    setSelectedLandscapeId(id);
    setActiveHotspotId(null);
  };

  const handleClickHotspot = (hs: WonderHotspot) => {
    setActiveHotspotId(hs.id);
    if (hs.hiddenMissionId) {
      onFindHidden?.(hs.hiddenMissionId, 40, '溶洞图中的钙华边石坝');
    } else {
      onCompleteTask(4, `hs-${hs.id}`, 15, `${activeLandscape.name}·${hs.title}`);
    }
  };

  const handleTileClick = (slotIdx: number) => {
    if (isPuzzleSolved) return;
    if (selectedSlot === null) {
      setSelectedSlot(slotIdx);
      return;
    }
    if (selectedSlot === slotIdx) {
      setSelectedSlot(null);
      return;
    }
    setTiles((prev) => {
      const next = [...prev];
      [next[selectedSlot], next[slotIdx]] = [next[slotIdx], next[selectedSlot]];
      if (next.every((t, i) => t === SOLVED_TILES[i])) {
        onCompleteTask(4, 'ch4-puzzle', 70, '溶洞奇观形态与自然命名边界');
      }
      return next;
    });
    setSelectedSlot(null);
  };

  const readyForSeal =
    (isPuzzleSolved || doneTasks.includes('ch4-puzzle')) &&
    answeredCount >= chapterQuestions.length;

  return (
    <div className="bg-stone-museum text-[#EAE3D6] min-h-[calc(100vh-56px)] pb-24 md:pb-20 animate-chapter">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-12 space-y-16">
        {/* Quiet Dark Gallery Header */}
        <header className="border-b border-[#C9A461]/22 pb-10">
          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex items-center gap-1.5 text-xs text-[#EAE3D6]/60 hover:text-[#C9A461] cursor-pointer mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回《梅山寻龙图》</span>
          </button>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs tracking-[0.2em] text-[#C9A461] mb-2">
                {meta.numberLabel} · 四大奇观独立图鉴与图内热点
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#F5EFE4]">
                {meta.title}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#D3CBB9]/76 max-w-2xl leading-[1.85]">
                四大奇观均配置独立视觉画幅。点击图片内的微光观察点，亲自发现自然岩溶形态与文化命名之间的关联。
              </p>
            </div>
            <SealEmblem chars={meta.sealChars} color={meta.sealColorHex} earned={earnedSeal} size="md" animated />
          </div>
        </header>

        {/* Independent Wonder Exhibition with Embedded Image Hotspots */}
        <section className="space-y-8">
          <div className="flex flex-wrap items-center gap-6 border-b border-white/12 pb-3">
            {CHAPTER_4_LANDSCAPES.map((ls) => {
              const active = ls.id === selectedLandscapeId;
              return (
                <button
                  key={ls.id}
                  type="button"
                  onClick={() => handleSelectLandscape(ls.id)}
                  className={`pb-3 -mb-3.5 text-sm transition-colors cursor-pointer whitespace-nowrap border-b-2 ${
                    active
                      ? 'text-[#C9A461] border-[#C9A461] font-semibold'
                      : 'text-[#EAE3D6]/60 border-transparent hover:text-[#EAE3D6]'
                  }`}
                >
                  {ls.name}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Unique Per-Wonder Photo + Real Embedded Observation Hotspots */}
            <div className="lg:col-span-7 space-y-2.5">
              <div className="relative overflow-hidden border border-[#C9A461]/28 bg-[#09090A]">
                <SafeImage
                  src={activeMedia.url}
                  alt={activeLandscape.name}
                  showCaption={false}
                  className="w-full h-[260px] sm:h-[360px]"
                  imgClassName="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20 pointer-events-none" />
                <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] bg-black/72 border border-[#C9A461]/35 text-[#E8CFA0]">
                  {activeMedia.caption}
                </span>

                {/* Subtle embedded observation hotspots integrated inside photo */}
                {activeMedia.hotspots.map((hs, idx) => {
                  const isHidden = Boolean(hs.hiddenMissionId);
                  const found = isHidden
                    ? progress.hiddenTasksFound.includes(hs.hiddenMissionId!)
                    : doneTasks.includes(`hs-${hs.id}`);
                  const isSelected = activeHotspotId === hs.id;
                  return (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => handleClickHotspot(hs)}
                      style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
                      aria-label={`观察点：${hs.title}`}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                        isHidden && !found
                          ? 'w-7 h-7 bg-[#E8CFA0]/20 border border-[#E8CFA0]/75 text-[#FFF3D6] hover:scale-125'
                          : isSelected || found
                          ? 'w-8 h-8 bg-[#C9A461] border-2 border-white text-[#111012] scale-110 shadow-lg'
                          : 'w-8 h-8 bg-black/55 border border-[#E8CFA0]/85 text-[#E8CFA0] hover:scale-110'
                      }`}
                    >
                      <span className="font-mono-tabular text-[11px] font-bold">
                        {isHidden && !found ? '·' : idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-[#D3CBB9]/72 leading-relaxed inline-flex items-start gap-1.5">
                <Eye className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#C9A461]" />
                <span>{activeMedia.onSiteTip}</span>
              </p>
            </div>

            {/* Detail & Selected Hotspot Insight Panel */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-xs text-[#C9A461] mb-1">文化审美命名</p>
                <h2 className="font-display text-3xl font-bold text-[#F5EFE4]">
                  {activeLandscape.name}
                </h2>
                <p className="mt-2.5 text-sm text-[#D3CBB9]/82 leading-[1.85]">
                  {activeLandscape.culturalMetaphor}
                </p>
              </div>

              <div className="pt-4 border-t border-white/12">
                <p className="text-xs text-[#6B9B96] mb-1.5">地质科学成因</p>
                <p className="text-sm text-[#EAE3D6]/88 leading-[1.85]">
                  {activeLandscape.geologyTruth}
                </p>
              </div>

              <div className="pt-4 border-t border-white/12 space-y-2">
                <p className="text-xs text-[#C9A461]">
                  {activeHotspot ? `观察点发现：${activeHotspot.title}` : '图内隐藏观察点'}
                </p>
                <p className="text-sm text-[#EAE3D6]/84 leading-relaxed">
                  {activeHotspot
                    ? activeHotspot.insight
                    : '点击左侧图片中的圆形编号（或留意池水边缘微光点），揭示这处形态背后的地质线索。'}
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenArDemo}
                className="px-5 py-2.5 min-h-[40px] border border-[#C9A461]/55 text-xs text-[#E8CFA0] hover:bg-[#C9A461] hover:text-[#111012] transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <ScanEye className="w-3.5 h-3.5" />
                <span>AR 主题图卡（概念演示）</span>
              </button>
            </div>
          </div>
        </section>

        {/* Framed Gallery Puzzle Plate (uses unique ch4CaveFormations artwork) */}
        <section className="pt-8 border-t border-white/12 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs text-[#C9A461] mb-1">交互复原 · 点击两块拼片互换位置</p>
              <h2 className="font-display text-2xl font-semibold text-[#F5EFE4]">
                奇观画幅拼接
              </h2>
            </div>
            {isPuzzleSolved ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#88C2BC] font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                画幅已复原 (+70分)
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTiles(INITIAL_SHUFFLED);
                  setSelectedSlot(null);
                }}
                className="inline-flex items-center gap-1 text-xs text-[#D3CBB9]/65 hover:text-[#F5EFE4] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重新打乱</span>
              </button>
            )}
          </div>

          <div className="max-w-3xl mx-auto">
            <div className="grid grid-cols-3 gap-1 p-2 border border-[#C9A461]/28 bg-[#09090A]">
              {tiles.map((pieceIndex, slotIndex) => {
                const col = pieceIndex % 3;
                const row = Math.floor(pieceIndex / 3);
                const selected = selectedSlot === slotIndex;
                const correctSpot = pieceIndex === slotIndex;

                return (
                  <button
                    key={slotIndex}
                    type="button"
                    onClick={() => handleTileClick(slotIndex)}
                    aria-label={`拼图第 ${slotIndex + 1} 格`}
                    className={`relative aspect-[4/3] w-full overflow-hidden transition-transform cursor-pointer ${
                      selected ? 'ring-2 ring-[#C9A461] scale-[0.98] z-10' : 'hover:opacity-92'
                    }`}
                    style={{
                      backgroundImage: `url(${GENERATED_ASSETS.ch4CaveFormations.url})`,
                      backgroundSize: '300% 200%',
                      backgroundPosition: `${col * 50}% ${row * 100}%`,
                    }}
                  >
                    {!isPuzzleSolved && (
                      <span
                        className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-mono-tabular ${
                          correctSpot ? 'bg-[#6B9B96] text-[#09090A] font-semibold' : 'bg-black/65 text-[#EAE3D6]/85'
                        }`}
                      >
                        {pieceIndex + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#D3CBB9]/52 text-center mt-2.5">
              {GENERATED_ASSETS.ch4CaveFormations.caption}
            </p>
          </div>
        </section>

        {/* Quizzes */}
        <section className="space-y-2">
          <p className="text-xs text-[#C9A461] mb-3">
            自然与命名辨析 · 已作答 {answeredCount} / {chapterQuestions.length}
          </p>
          {chapterQuestions.map((q) => (
            <QuizBlock
              key={q.id}
              question={q}
              audienceMode={progress.audienceMode}
              answered={progress.answeredQuizzes[q.id]}
              onAnswer={onAnswerQuiz}
              variant="dark"
              accentColor="#C9A461"
            />
          ))}
        </section>

        <RealScenicConnection chapter={4} variant="dark" accentColor="#C9A461" />

        {/* Seal footer */}
        <section className="pt-8 border-t border-white/12 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <SealEmblem chars={meta.sealChars} color={meta.sealColorHex} earned={earnedSeal} size="lg" animated />
            <div>
              <h3 className="font-display text-2xl font-bold text-[#F5EFE4]">
                {earnedSeal ? '已获“石韵印”' : '加盖“石韵印”'}
              </h3>
              <p className="mt-1 text-sm text-[#D3CBB9]/76">
                {earnedSeal ? '下一站走进古铜赭红的梅山文化章节。' : '完成画幅复原与两道题目即可领取。'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!earnedSeal && (
              <button
                type="button"
                disabled={!readyForSeal}
                onClick={() => onCollectSeal(4)}
                className={`px-6 py-3 min-h-[44px] text-sm font-semibold whitespace-nowrap ${
                  readyForSeal
                    ? 'bg-[#C9A461] text-[#111012] hover:bg-[#D9B675] cursor-pointer'
                    : 'bg-white/10 text-white/40 cursor-not-allowed'
                }`}
              >
                领取石韵印
              </button>
            )}
            <button
              type="button"
              onClick={onNextChapter}
              className="px-5 py-3 min-h-[44px] border border-white/25 text-sm text-[#EAE3D6] hover:bg-white/10 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>前往第五章</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
