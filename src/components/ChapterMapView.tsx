import React, { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Gem,
  Layers,
  Music,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Waves,
} from 'lucide-react';
import { GENERATED_ASSETS } from '../data/assets';
import { CHAPTERS } from '../data/chapters';
import { HIDDEN_MISSIONS } from '../data/realScenicAndHidden';
import type { ChapterId, GameProgressState } from '../types/game';
import { SafeImage } from './SafeImage';
import { SealEmblem } from './SealEmblem';

interface ChapterMapViewProps {
  progress: GameProgressState;
  onEnterChapter: (id: ChapterId) => void;
  onOpenArchive: () => void;
  onOpenSmartLab: () => void;
}

const ZONE_LAYOUT: Record<
  ChapterId,
  { x: number; y: number; zoneName: string; color: string; icon: React.ReactNode }
> = {
  1: { x: 14, y: 66, zoneName: '古梅山遗迹', color: '#B33A2E', icon: <ScrollText className="w-4 h-4" /> },
  2: { x: 33, y: 34, zoneName: '岩溶地层秘境', color: '#2B6E73', icon: <Layers className="w-4 h-4" /> },
  3: { x: 52, y: 64, zoneName: '暗河峡谷航道', color: '#1F8E8A', icon: <Waves className="w-4 h-4" /> },
  4: { x: 70, y: 30, zoneName: '石韵奇观厅堂', color: '#C9A461', icon: <Gem className="w-4 h-4" /> },
  5: { x: 86, y: 58, zoneName: '梅山非遗院落', color: '#9E3A2B', icon: <Music className="w-4 h-4" /> },
};

export const ChapterMapView: React.FC<ChapterMapViewProps> = ({
  progress,
  onEnterChapter,
  onOpenArchive,
  onOpenSmartLab,
}) => {
  const [focusedId, setFocusedId] = useState<ChapterId>(
    progress.lastVisitedChapter || 1
  );

  const completedCount = progress.collectedSeals.length;
  const hiddenCount = progress.hiddenTasksFound.length;
  const focusedMeta = CHAPTERS.find((c) => c.id === focusedId) || CHAPTERS[0];
  const focusedZone = ZONE_LAYOUT[focusedId];
  const focusedEarned = progress.collectedSeals.includes(focusedId);

  return (
    <div className="bg-scroll-map text-[#1E1B18] min-h-[calc(100vh-56px)] py-10 sm:py-14 pb-24 md:pb-20 animate-chapter">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
        {/* Scroll Top Header */}
        <div className="border-t-4 border-[#5A422B]/80 pt-8 pb-6 border-b border-[#1E1B18]/15 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-xs tracking-[0.2em] text-[#B33A2E] mb-2">
              数字探索地图 · 梅山龙宫五境
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#1E1B18] tracking-wide">
              梅山寻龙图
            </h1>
            <p className="mt-2.5 text-sm text-[#1E1B18]/72 max-w-xl leading-relaxed">
              点选地图上的五大探索区域预览详情。每完成一章，对应区域便在舆图上逐渐点亮，并记录隐藏线索发现进度。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 shrink-0 text-xs">
            <div>
              <p className="text-[#1E1B18]/55">探索进度</p>
              <p className="font-mono-tabular text-xl font-bold text-[#B33A2E]">
                {completedCount} / 5 章
              </p>
            </div>
            <div>
              <p className="text-[#1E1B18]/55">隐藏秘印</p>
              <p className="font-mono-tabular text-xl font-bold text-[#2B6E73]">
                {hiddenCount} / {HIDDEN_MISSIONS.length}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenArchive}
              className="px-5 py-2.5 min-h-[42px] border border-[#1E1B18]/32 text-[#1E1B18] font-medium hover:bg-[#1E1B18] hover:text-[#F5EFE4] transition-colors cursor-pointer whitespace-nowrap"
            >
              个人探索档案
            </button>
          </div>
        </div>

        {/* Interactive Illuminated Exploration Map Canvas */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 border border-[#1E1B18]/22 bg-[#E6DAC4] p-2 sm:p-3 flex flex-col">
            <div className="relative h-[320px] sm:h-[400px] overflow-hidden bg-[#DDD0B6]">
              {/* Map base artwork */}
              <SafeImage
                src={GENERATED_ASSETS.ch1AncientMap.url}
                alt={GENERATED_ASSETS.ch1AncientMap.alt}
                showCaption={false}
                className="w-full h-full"
                imgClassName="w-full h-full object-cover sepia-[0.22] opacity-86"
              />
              {/* Subtle vignette to make lit vs unlit zones read clearly */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#241B11]/38 via-transparent to-[#241B11]/12 pointer-events-none" />

              {/* Winding Exploration Route SVG */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M4 72 Q9 70 14 66 Q24 46 33 34 T52 64 T70 30 T86 58"
                  fill="none"
                  stroke="#3A2D20"
                  strokeOpacity="0.45"
                  strokeWidth="0.7"
                  strokeDasharray="2 2"
                />
                {/* Origin marker for journey start */}
                <circle cx="4" cy="72" r="1.4" fill="#5A422B" />
                {/* Illuminated progress segments (visible even with just 1 chapter completed!) */}
                {progress.collectedSeals.includes(1) && (
                  <path
                    d="M4 72 Q9 70 14 66"
                    fill="none"
                    stroke="#B33A2E"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                )}
                {progress.collectedSeals.includes(1) && progress.collectedSeals.includes(2) && (
                  <path
                    d="M14 66 Q24 46 33 34"
                    fill="none"
                    stroke="#B33A2E"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                )}
                {progress.collectedSeals.includes(2) && progress.collectedSeals.includes(3) && (
                  <path
                    d="M33 34 Q42 54 52 64"
                    fill="none"
                    stroke="#2B6E73"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                )}
                {progress.collectedSeals.includes(3) && progress.collectedSeals.includes(4) && (
                  <path
                    d="M52 64 Q61 42 70 30"
                    fill="none"
                    stroke="#C9A461"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                )}
                {progress.collectedSeals.includes(4) && progress.collectedSeals.includes(5) && (
                  <path
                    d="M70 30 Q78 46 86 58"
                    fill="none"
                    stroke="#9E3A2B"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                )}
                {/* Single-chapter soft anchor halo for first completed zone */}
                {completedCount >= 1 && (
                  <circle
                    cx={ZONE_LAYOUT[progress.collectedSeals[0]].x}
                    cy={ZONE_LAYOUT[progress.collectedSeals[0]].y}
                    r="3.2"
                    fill="none"
                    stroke="#B33A2E"
                    strokeOpacity="0.45"
                    strokeWidth="0.6"
                  />
                )}
              </svg>

              {/* 5 Interactive Zone Markers */}
              {CHAPTERS.map((ch) => {
                const z = ZONE_LAYOUT[ch.id];
                const lit = progress.collectedSeals.includes(ch.id);
                const selected = focusedId === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setFocusedId(ch.id)}
                    style={{ left: `${z.x}%`, top: `${z.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 cursor-pointer transition-transform ${
                      selected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                    }`}
                  >
                    <span
                      style={{
                        backgroundColor: lit ? z.color : selected ? '#1E1B18' : '#F3EBDC',
                        borderColor: lit ? '#FAF5EB' : z.color,
                        color: lit || selected ? '#FAF5EB' : z.color,
                      }}
                      className="w-11 h-11 rounded-full border-2 flex items-center justify-center shadow-md"
                    >
                      {z.icon}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap border ${
                        lit
                          ? 'bg-[#1E1B18]/90 text-[#FBF5EA] border-[#D6B067]/70'
                          : 'bg-[#F6F0E4]/95 text-[#1E1B18] border-[#1E1B18]/20'
                      }`}
                    >
                      {ch.id}. {z.zoneName}
                    </span>
                  </button>
                );
              })}

              {/* Small decorative compass legend */}
              <div className="absolute top-3 left-3 flex items-center gap-1.5 text-[10px] bg-[#F5EFE4]/90 border border-[#1E1B18]/18 px-2.5 py-1 text-[#1E1B18]">
                <Compass className="w-3.5 h-3.5 text-[#B33A2E]" />
                <span>彩色印记 = 已点亮区域</span>
              </div>
            </div>

            <div className="mt-2 px-1 flex items-center justify-between text-[11px] text-[#1E1B18]/60">
              <span>{GENERATED_ASSETS.ch1AncientMap.caption}</span>
              <span className="font-mono-tabular">
                整体进度 {Math.round((completedCount / 5) * 100)}%
              </span>
            </div>
          </div>

          {/* Focused Zone Detail Panel */}
          <div className="lg:col-span-4 border border-[#1E1B18]/16 bg-[#F8F3EA] p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="relative h-36 overflow-hidden border border-[#1E1B18]/14">
                <SafeImage
                  src={focusedMeta.imageUrl}
                  alt={focusedMeta.title}
                  showCaption={false}
                  className="w-full h-full"
                  imgClassName={`w-full h-full object-cover transition-all duration-300 ${
                    focusedEarned ? '' : 'saturate-[0.7]'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1E1B18]/65 via-transparent to-transparent" />
                <span
                  style={{ backgroundColor: focusedZone.color }}
                  className="absolute bottom-2 left-2.5 px-2 py-0.5 text-[10px] text-[#FAF5EB] font-medium"
                >
                  {focusedEarned ? '区域已点亮' : '待探索区域'}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-[#1E1B18]/60">
                    {focusedMeta.numberLabel} · {focusedMeta.visitStage}建议
                  </p>
                  <SealEmblem
                    chars={focusedMeta.sealChars}
                    color={focusedMeta.sealColorHex}
                    earned={focusedEarned}
                    size="sm"
                  />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#1E1B18] mt-1">
                  {focusedMeta.title}
                </h2>
                <p className="mt-2 text-sm text-[#1E1B18]/78 leading-relaxed">
                  {focusedMeta.summary}
                </p>
                <p className="mt-2 text-xs text-[#1E1B18]/55">
                  核心玩法：{focusedMeta.gameplaySummary}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onEnterChapter(focusedId)}
              style={{ backgroundColor: focusedZone.color }}
              className="w-full py-3.5 min-h-[46px] text-[#FAF5EB] text-sm font-semibold hover:opacity-92 transition-opacity cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <span>{focusedEarned ? '再次探索此区域' : `进入${focusedZone.zoneName}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Hidden Exploration Missions Strip */}
        <section className="pt-6 border-t border-[#1E1B18]/14 space-y-4">
          <div className="flex items-center gap-2 text-xs text-[#2B6E73] font-semibold">
            <Sparkles className="w-4 h-4" />
            <span>隐藏探索任务（额外秘印与积分 · 已发现 {hiddenCount} / {HIDDEN_MISSIONS.length}）</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 divide-y md:divide-y-0 md:divide-x divide-[#1E1B18]/12">
            {HIDDEN_MISSIONS.map((hm, idx) => {
              const found = progress.hiddenTasksFound.includes(hm.id);
              return (
                <div key={hm.id} className={idx > 0 ? 'pt-4 md:pt-0 md:pl-5' : ''}>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-display text-sm font-bold text-[#1E1B18]">
                      {hm.title}
                    </span>
                    <span
                      style={{ color: found ? hm.color : undefined }}
                      className={`text-[11px] font-medium ${found ? '' : 'text-[#1E1B18]/45'}`}
                    >
                      {found ? `已获·${hm.sealChars}印` : `+${hm.points}分`}
                    </span>
                  </div>
                  <p className="text-xs text-[#1E1B18]/68 leading-relaxed">
                    {found ? hm.description : hm.hint}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer Safety & Smart Tech Entry */}
        <div className="pt-6 border-t-4 border-[#5A422B]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#1E1B18]/70">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#B33A2E] shrink-0 mt-0.5" />
            <span>
              游中安全提醒：溶洞内地面湿滑昏暗，请仅在游客中心或安全休息区操作手机互动。
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenSmartLab}
            className="text-[#B33A2E] underline underline-offset-4 cursor-pointer shrink-0 whitespace-nowrap"
          >
            打开 AR / VR 概念演示与游前任务卡
          </button>
        </div>
      </div>
    </div>
  );
};
