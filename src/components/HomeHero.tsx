import React from 'react';
import { ArrowRight } from 'lucide-react';
import { GENERATED_ASSETS } from '../data/assets';
import { CHAPTERS } from '../data/chapters';
import type { AudienceMode, ChapterId, GameProgressState } from '../types/game';
import { SafeImage } from './SafeImage';
import { SealEmblem } from './SealEmblem';

interface HomeHeroProps {
  progress: GameProgressState;
  onStartExplore: () => void;
  onEnterChapter: (id: ChapterId) => void;
  onSetAudience: (mode: AudienceMode) => void;
  onOpenSmartLab: () => void;
  onOpenArchive: () => void;
}

export const HomeHero: React.FC<HomeHeroProps> = ({
  progress,
  onStartExplore,
  onEnterChapter,
  onSetAudience,
  onOpenSmartLab,
  onOpenArchive,
}) => {
  const allEarned = progress.collectedSeals.length >= CHAPTERS.length;
  const firstPendingChapter =
    CHAPTERS.find((ch) => !progress.collectedSeals.includes(ch.id)) ?? CHAPTERS[0];
  const secondaryCtaLabel = allEarned
    ? '查看《龙宫秘卷》护照'
    : progress.collectedSeals.length === 0
    ? `进入第一章 · ${CHAPTERS[0].title}`
    : `继续探索 · ${firstPendingChapter.numberLabel} ${firstPendingChapter.title}`;

  return (
    <div className="bg-palace-home text-[#F3EDE2] animate-chapter">
      {/* FILM POSTER HERO: Full-bleed cavern drama, generous air, single dominant anchor */}
      <section className="relative min-h-[84vh] lg:min-h-[88vh] flex flex-col justify-end overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src={GENERATED_ASSETS.heroDragonPalace.url}
            alt={GENERATED_ASSETS.heroDragonPalace.alt}
            showCaption={false}
            className="w-full h-full"
            imgClassName="w-full h-full object-cover object-center"
          />
          {/* Measured cinematic scrim for crisp readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#06131A] via-[#06131A]/42 to-[#06131A]/18" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06131A]/78 via-[#06131A]/20 to-transparent" />
        </div>

        {/* Subtle vertical poster subtitle on desktop */}
        <p
          aria-hidden="true"
          className="hidden lg:block absolute top-14 right-10 text-xs tracking-[0.42em] text-[#F3EDE2]/55 font-display"
          style={{ writingMode: 'vertical-rl' }}
        >
          湖南新化 · 资水暗河 · 岩溶秘境
        </p>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-14 sm:pb-20 pt-28">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.26em] text-[#D6B067] mb-5">
              数字文旅互动探索档案
            </p>
            <h1
              className="font-display text-5xl sm:text-6xl lg:text-[4.5rem] font-bold tracking-[0.04em] leading-[1.1] text-[#FBF6EA]"
              style={{ textWrap: 'balance' }}
            >
              梅山龙宫
              <span className="block mt-1 font-medium text-[#EFE3CA] text-3xl sm:text-4xl lg:text-[2.75rem] tracking-[0.18em]">
                寻 龙 纪
              </span>
            </h1>

            <p className="mt-7 font-display text-base sm:text-lg text-[#EDE4D3]/90 leading-[1.85] max-w-lg">
              一场跨越地质时间与梅山人文历史的数字探秘之旅。
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartExplore}
                className="px-8 py-3.5 min-h-[48px] bg-[#C8A15A] text-[#08151C] font-semibold text-sm tracking-wide hover:bg-[#D8B672] transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>{progress.score > 0 ? '展开《梅山寻龙图》' : '开启探索之旅'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  allEarned ? onOpenArchive() : onEnterChapter(firstPendingChapter.id)
                }
                className="px-6 py-3.5 min-h-[48px] border border-[#F3EDE2]/35 text-[#F3EDE2] text-sm tracking-wide hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
              >
                {secondaryCtaLabel}
              </button>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-[#D7CFC0]/72">
              <div className="inline-flex items-center gap-3" role="group" aria-label="选择讲解版本">
                <button
                  type="button"
                  onClick={() => onSetAudience('child')}
                  className={`pb-0.5 cursor-pointer transition-colors ${
                    progress.audienceMode === 'child'
                      ? 'text-[#D6B067] border-b border-[#D6B067] font-medium'
                      : 'hover:text-[#F3EDE2]'
                  }`}
                >
                  亲子儿童版
                </button>
                <span aria-hidden="true" className="opacity-35">/</span>
                <button
                  type="button"
                  onClick={() => onSetAudience('youth')}
                  className={`pb-0.5 cursor-pointer transition-colors ${
                    progress.audienceMode === 'youth'
                      ? 'text-[#D6B067] border-b border-[#D6B067] font-medium'
                      : 'hover:text-[#F3EDE2]'
                  }`}
                >
                  青年探索版
                </button>
              </div>
              <span aria-hidden="true" className="opacity-30 hidden sm:inline">·</span>
              <span>{GENERATED_ASSETS.heroDragonPalace.caption}</span>
            </div>
          </div>
        </div>
      </section>

      {/* QUIET EDITORIAL CHAPTER INDEX: Hairline horizontal rows, NO repetitive rounded cards! */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-12 py-20 sm:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
            <p className="text-xs tracking-[0.22em] text-[#D6B067]">五章卷目</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#FBF6EA] leading-snug">
              一章一境
              <br />
              各具形制
            </h2>
            <p className="text-sm text-[#D7CFC0]/72 leading-[1.9] max-w-xs">
              从宣纸舆图、自然科学岩层图鉴、暗河影像、暗调石韵展陈，到古铜非遗韵律——每段秘境拥有独立的材质、色相与阅读节奏。
            </p>
            <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#D7CFC0]/65 font-mono-tabular">
              <span>积分 {progress.score}</span>
              <span>印记 {progress.collectedSeals.length} / 5</span>
            </div>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#F3EDE2]/12 border-t border-b border-[#F3EDE2]/12">
            {CHAPTERS.map((ch) => {
              const earned = progress.collectedSeals.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onEnterChapter(ch.id)}
                  className="w-full py-7 text-left group cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-6 transition-opacity"
                >
                  <div className="flex items-start gap-5 min-w-0">
                    <span className="font-mono-tabular text-xs text-[#D6B067]/80 pt-1.5 shrink-0">
                      0{ch.id}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#D7CFC0]/58">
                        <span>{ch.paletteName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ch.visitStage}建议</span>
                      </div>
                      <h3 className="mt-1 font-display text-2xl font-semibold text-[#FBF6EA] group-hover:text-[#D6B067] transition-colors">
                        {ch.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#D7CFC0]/70 leading-relaxed max-w-lg">
                        {ch.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 pl-9 sm:pl-0">
                    <SealEmblem
                      chars={ch.sealChars}
                      color={ch.sealColorHex}
                      earned={earned}
                      size="sm"
                    />
                    <ArrowRight className="w-4 h-4 text-[#D6B067]/60 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quiet bottom links without card clutter */}
        <div className="mt-16 pt-8 border-t border-[#F3EDE2]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 text-xs text-[#D7CFC0]/62">
          <p>
            原创声明：《梅山寻龙图》、AI龙灵与印记剧情属原创虚构设定，非真实历史记录。
          </p>
          <div className="flex items-center gap-6 shrink-0">
            <button
              type="button"
              onClick={onOpenSmartLab}
              className="hover:text-[#D6B067] underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              智慧体验与安全指引
            </button>
            <button
              type="button"
              onClick={onOpenArchive}
              className="hover:text-[#D6B067] underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              个人探索档案与收藏卡
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
