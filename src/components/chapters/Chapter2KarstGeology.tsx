import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Droplets } from 'lucide-react';
import { GENERATED_ASSETS } from '../../data/assets';
import { CHAPTERS, QUIZ_QUESTIONS } from '../../data/chapters';
import type { ChapterId, GameProgressState, QuizQuestion } from '../../types/game';
import { QuizBlock } from '../QuizBlock';
import { RealScenicConnection } from '../RealScenicConnection';
import { SafeImage } from '../SafeImage';
import { SealEmblem } from '../SealEmblem';

interface Chapter2Props {
  progress: GameProgressState;
  onCompleteTask: (chapter: ChapterId, taskId: string, points: number, clue?: string) => void;
  onAnswerQuiz: (q: QuizQuestion, selectedIndex: number) => void;
  onCollectSeal: (chapter: ChapterId) => void;
  onBackToMap: () => void;
  onNextChapter: () => void;
}

export const Chapter2KarstGeology: React.FC<Chapter2Props> = ({
  progress,
  onCompleteTask,
  onAnswerQuiz,
  onCollectSeal,
  onBackToMap,
  onNextChapter,
}) => {
  const meta = CHAPTERS[1];
  const [timeWanYears, setTimeWanYears] = useState<number>(8);
  const [rainfallLevel, setRainfallLevel] = useState<number>(55);
  const [hasObservedPillar, setHasObservedPillar] = useState<boolean>(false);

  const chapterQuestions = useMemo(
    () => QUIZ_QUESTIONS.filter((q) => q.chapter === 2),
    []
  );

  const growthFactor = Math.min(1, (timeWanYears / 30) * (0.45 + rainfallLevel / 140));
  const stalactiteLen = Math.round(24 + growthFactor * 56);
  const stalagmiteLen = Math.round(14 + growthFactor * 56);
  const isPillarJoined = stalactiteLen + stalagmiteLen >= 122;

  const doneTasks = progress.completedChapterTasks[2] || [];
  const earnedSeal = progress.collectedSeals.includes(2);
  const answeredCount = chapterQuestions.filter(
    (q) => Boolean(progress.answeredQuizzes[q.id])
  ).length;

  const handleTimeChange = (val: number) => {
    setTimeWanYears(val);
    const nextGrowth = Math.min(1, (val / 30) * (0.45 + rainfallLevel / 140));
    if (nextGrowth >= 0.72) {
      setHasObservedPillar(true);
      onCompleteTask(2, 'ch2-sim', 70, '钟乳石与石笋相接成石柱');
    }
  };

  const handleRainChange = (val: number) => {
    setRainfallLevel(val);
    const nextGrowth = Math.min(1, (timeWanYears / 30) * (0.45 + val / 140));
    if (nextGrowth >= 0.72) {
      setHasObservedPillar(true);
      onCompleteTask(2, 'ch2-sim', 70, '钟乳石与石笋相接成石柱');
    }
  };

  const readyForSeal =
    (hasObservedPillar || doneTasks.includes('ch2-sim')) &&
    answeredCount >= chapterQuestions.length;

  return (
    <div className="bg-karst-stone text-[#1C2426] min-h-[calc(100vh-56px)] pb-24 md:pb-20 animate-chapter">
      {/* Natural Science Monograph Header */}
      <div className="border-b border-[#1C2426]/14 bg-[#E5E2DB]/90">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-12">
          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex items-center gap-1.5 text-xs text-[#1C2426]/65 hover:text-[#2B6E73] cursor-pointer mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回《梅山寻龙图》</span>
          </button>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="font-mono-tabular text-xs tracking-[0.14em] text-[#2B6E73] mb-2">
                PLATE 02 · 自然科学地质图鉴
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#1C2426]">
                {meta.title}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#1C2426]/74 max-w-2xl leading-[1.85]">
                以岩层剖面与地下水渗蚀模型，观测碳酸钙溶解与再沉积如何跨越多万年雕琢洞厅、钟乳石与石笋。
              </p>
            </div>
            <div className="flex items-center gap-3.5 shrink-0">
              <SealEmblem
                chars={meta.sealChars}
                color={meta.sealColorHex}
                earned={earnedSeal}
                size="md"
                animated
              />
              <div className="text-xs">
                <p className="font-semibold text-[#1C2426]">{meta.sealName}</p>
                <p className="text-[#1C2426]/58 mt-0.5">
                  {earnedSeal ? '已收入图鉴档案' : '完成模拟与验证领取'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-16">
        {/* Scientific Cross-Section Simulator Plate */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between text-xs border-b border-[#1C2426]/14 pb-2.5">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#2B6E73]">
                <Droplets className="w-3.5 h-3.5" />
                图 2-1 · 岩层剖面与地下水流动模拟
              </span>
              <span className="font-mono-tabular text-[#1C2426]/65">
                {isPillarJoined ? '石柱已贯通' : '持续沉积中'}
              </span>
            </div>

            <div className="border border-[#1C2426]/22 bg-[#162023] p-2">
              <svg viewBox="0 0 600 320" className="w-full h-auto block" role="img" aria-label="喀斯特溶洞水滴溶蚀与石柱形成模拟器">
                <defs>
                  <linearGradient id="skyLayer" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#263B3D" />
                    <stop offset="100%" stopColor="#1B282B" />
                  </linearGradient>
                  <linearGradient id="rockLayer" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4F5A5D" />
                    <stop offset="100%" stopColor="#2D3639" />
                  </linearGradient>
                  <linearGradient id="cavePool" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2E757A" />
                    <stop offset="100%" stopColor="#122B2F" />
                  </linearGradient>
                  <linearGradient id="calcite" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A7DCD5" />
                    <stop offset="100%" stopColor="#49918C" />
                  </linearGradient>
                </defs>

                <rect x="0" y="0" width="600" height="46" fill="url(#skyLayer)" />
                <path d="M0 46 Q90 34 190 44 T410 40 T600 46 L600 100 L0 100 Z" fill="#3C584D" />
                <rect x="0" y="54" width="600" height="266" fill="url(#rockLayer)" />
                <path d="M0 78 H600 M0 106 H600 M0 132 H600" stroke="#1E2527" strokeWidth="1.5" strokeDasharray="8 4" />

                <path
                  d="M210 46 L216 82 L208 118 L215 142"
                  fill="none"
                  stroke="#7CD0C7"
                  strokeOpacity={0.35 + rainfallLevel / 140}
                  strokeWidth={1.5 + rainfallLevel / 65}
                />
                <path
                  d="M350 42 L344 76 L354 114 L348 138"
                  fill="none"
                  stroke="#7CD0C7"
                  strokeOpacity={0.35 + rainfallLevel / 140}
                  strokeWidth={1.5 + rainfallLevel / 65}
                />

                <path
                  d="M65 256 C70 165, 165 130, 300 130 C440 130, 528 168, 535 256 Z"
                  fill="#0F1618"
                  stroke="#7CD0C7"
                  strokeOpacity="0.22"
                />

                <rect x="75" y="256" width="450" height="42" fill="url(#cavePool)" opacity="0.9" />
                <path d="M85 268 Q170 264 260 270 T450 268 T515 270" stroke="#A7DCD5" strokeOpacity="0.38" fill="none" />

                <circle cx="215" cy={142 + stalactiteLen * 0.85} r={2.5 + rainfallLevel / 55} fill="#A7E8DF" className="animate-drip" />
                <circle cx="348" cy={138 + stalactiteLen} r={2.5 + rainfallLevel / 55} fill="#A7E8DF" className="animate-drip" style={{ animationDelay: '0.8s' }} />

                <polygon points={`202,138 228,138 215,${138 + stalactiteLen * 0.82}`} fill="url(#calcite)" />
                <polygon points={`332,132 364,132 348,${132 + stalactiteLen}`} fill="url(#calcite)" />
                <polygon points={`410,144 432,144 421,${144 + stalactiteLen * 0.65}`} fill="#79BEB8" opacity="0.88" />

                <polygon points={`198,258 232,258 215,${258 - stalagmiteLen * 0.78}`} fill="url(#calcite)" />
                <polygon points={`328,258 368,258 348,${258 - stalagmiteLen}`} fill="url(#calcite)" />
                <polygon points={`408,258 434,258 421,${258 - stalagmiteLen * 0.56}`} fill="#79BEB8" opacity="0.88" />

                <text x="20" y="29" fill="#C9E1DE" fontSize="11" fontFamily="Noto Sans SC, sans-serif">
                  地表降水 · 融入二氧化碳
                </text>
                <text x="148" y="160" fill="#B6ECE4" fontSize="11" fontFamily="Noto Sans SC, sans-serif">
                  钟乳石 ↓
                </text>
                <text x="148" y="246" fill="#B6ECE4" fontSize="11" fontFamily="Noto Sans SC, sans-serif">
                  石笋 ↑
                </text>
                {isPillarJoined && (
                  <text x="374" y="198" fill="#F2E4B7" fontSize="12" fontWeight="600" fontFamily="Noto Sans SC, sans-serif">
                    石柱贯通
                  </text>
                )}
              </svg>
            </div>

            {/* Clean Drafting Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-2">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="rain-slider" className="text-[#1C2426]/80 font-medium">
                    地下水渗蚀强度
                  </label>
                  <span className="font-mono-tabular text-[#2B6E73] font-semibold">
                    {rainfallLevel}%
                  </span>
                </div>
                <input
                  id="rain-slider"
                  type="range"
                  min={20}
                  max={100}
                  value={rainfallLevel}
                  onChange={(e) => handleRainChange(Number(e.target.value))}
                  className="w-full accent-[#2B6E73] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="time-slider" className="text-[#1C2426]/80 font-medium">
                    地质演化时间
                  </label>
                  <span className="font-mono-tabular text-[#2B6E73] font-semibold">
                    {timeWanYears} 万年
                  </span>
                </div>
                <input
                  id="time-slider"
                  type="range"
                  min={1}
                  max={35}
                  value={timeWanYears}
                  onChange={(e) => handleTimeChange(Number(e.target.value))}
                  className="w-full accent-[#2B6E73] cursor-pointer"
                />
              </div>
            </div>

            <p className="text-xs text-[#1C2426]/65 leading-relaxed">
              {isPillarJoined
                ? '已模拟出钟乳石与石笋相接成“石柱”的过程 (+70分)。'
                : '向右拉大“地质演化时间”或“渗蚀强度”，观察石柱贯通现象。'}
            </p>
          </div>

          {/* Right Scientific Specimen Reference */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white/75 border border-[#1C2426]/14 p-3">
              <SafeImage
                src={GENERATED_ASSETS.ch2KarstGeology.url}
                alt={GENERATED_ASSETS.ch2KarstGeology.alt}
                caption="图 2-2 · 喀斯特岩层与溶洞剖面示意图（非实拍）"
                imgClassName="w-full h-56 object-cover"
                captionClassName="text-[11px] text-[#1C2426]/55 mt-2 font-mono-tabular"
              />
            </div>

            <div className="border-t border-[#1C2426]/16 pt-5 space-y-3">
              <p className="text-xs font-mono-tabular text-[#2B6E73]">
                CHEMICAL EQUILIBRIUM · 岩溶反应
              </p>
              <p className="font-mono-tabular text-sm font-semibold text-[#1C2426] tracking-wide">
                CaCO₃ + H₂O + CO₂ ⇌ Ca(HCO₃)₂
              </p>
              <p className="text-sm text-[#1C2426]/78 leading-[1.85]">
                {progress.audienceMode === 'child'
                  ? '带小气泡的雨水流过石灰岩，把石头悄悄溶出洞来；等水滴停在洞顶和地上时，又把白白的矿物质留下来，一点一点“长”出钟乳石和石笋。'
                  : '富含二氧化碳的弱酸性地下水沿裂隙溶蚀碳酸钙岩体形成洞厅；水滴渗出洞顶时因压力降低、二氧化碳逸出，碳酸钙重新析出沉积为钟乳石、石笋与钙华边石坝。'}
              </p>
            </div>
          </div>
        </section>

        {/* Quizzes as clean hairline sections */}
        <section className="space-y-2">
          <p className="font-mono-tabular text-xs text-[#2B6E73] mb-3">
            SECTION 2.2 · 地质原理验证（已作答 {answeredCount} / {chapterQuestions.length}）
          </p>
          {chapterQuestions.map((q) => (
            <QuizBlock
              key={q.id}
              question={q}
              audienceMode={progress.audienceMode}
              answered={progress.answeredQuizzes[q.id]}
              onAnswer={onAnswerQuiz}
              variant="geo"
              accentColor="#2B6E73"
            />
          ))}
        </section>

        <RealScenicConnection chapter={2} variant="geo" accentColor="#2B6E73" />

        {/* Seal footer bar */}
        <section className="pt-8 border-t border-[#1C2426]/16 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <SealEmblem
              chars={meta.sealChars}
              color={meta.sealColorHex}
              earned={earnedSeal}
              size="lg"
              animated
            />
            <div>
              <h3 className="font-display text-2xl font-bold text-[#1C2426]">
                {earnedSeal ? '已获“喀斯特印”' : '加盖“喀斯特印”'}
              </h3>
              <p className="mt-1 text-sm text-[#1C2426]/70">
                {earnedSeal
                  ? '溶洞地质图鉴已归档，可前往第三章地下河秘境。'
                  : '完成石柱模拟与两道验证题即可领取本章印记。'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!earnedSeal && (
              <button
                type="button"
                disabled={!readyForSeal}
                onClick={() => onCollectSeal(2)}
                className={`px-6 py-3 min-h-[44px] text-sm font-semibold transition-colors whitespace-nowrap ${
                  readyForSeal
                    ? 'bg-[#2B6E73] text-white hover:bg-[#22585C] cursor-pointer'
                    : 'bg-[#1C2426]/12 text-[#1C2426]/40 cursor-not-allowed'
                }`}
              >
                领取喀斯特印
              </button>
            )}
            <button
              type="button"
              onClick={onNextChapter}
              className="px-5 py-3 min-h-[44px] border border-[#1C2426]/28 text-sm font-medium text-[#1C2426] hover:bg-[#1C2426] hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>前往第三章</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
