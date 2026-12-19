import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Eye,
  Navigation,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { GENERATED_ASSETS } from '../../data/assets';
import { CHAPTER_3_WAYPOINTS, CHAPTERS, QUIZ_QUESTIONS } from '../../data/chapters';
import type { ChapterId, GameProgressState, QuizQuestion } from '../../types/game';
import { QuizBlock } from '../QuizBlock';
import { RealScenicConnection } from '../RealScenicConnection';
import { SafeImage } from '../SafeImage';
import { SealEmblem } from '../SealEmblem';

interface Chapter3Props {
  progress: GameProgressState;
  onCompleteTask: (chapter: ChapterId, taskId: string, points: number, clue?: string) => void;
  onAnswerQuiz: (q: QuizQuestion, selectedIndex: number) => void;
  onCollectSeal: (chapter: ChapterId) => void;
  onOpenVrDemo: () => void;
  onBackToMap: () => void;
  onNextChapter: () => void;
}

const ROUTE_STEPS = [
  {
    step: 1,
    prompt: '游船驶离入洞水口，眼前出现岔道。哪一条线索指向“峡谷云天”主航道？',
    options: [
      { id: 'a', label: '水流急湍、顶部完全封死的低矮暗缝', correct: false, feedback: '低矮封闭暗缝危险且无峡谷特征，请折返观察。' },
      { id: 'b', label: '岩壁陡峭高耸、上方透出微弱银色水雾光带', correct: true, feedback: '航线正确！窄高裂隙与水雾光影正是“峡谷云天”的典型特征。' },
    ],
  },
  {
    step: 2,
    prompt: '穿过峡谷后水势变缓，想寻访倒影最清晰的安全观景水湾，应顺着哪种迹象前进？',
    options: [
      { id: 'a', label: '水面如镜、风平浪缓且岩壁呈浅凹水线痕', correct: true, feedback: '寻路成功！平静无风的低速洞段能完整倒映钟乳石群。' },
      { id: 'b', label: '未设护栏、漆黑无指引的支流岩洞', correct: false, feedback: '未开发支流存在安全隐患，严禁偏离主航道。' },
    ],
  },
  {
    step: 3,
    prompt: '即将抵达“溶洞回音廊”，听到水滴声在穹顶回荡。哪种做法符合安全探秘准则？',
    options: [
      { id: 'a', label: '起身凑近岩壁敲击试音', correct: false, feedback: '游船上起身和敲击天然钟乳石都极其危险且破坏地貌。' },
      { id: 'b', label: '稳坐船内安静聆听多向回声，待上岸休息区再做记录', correct: true, feedback: '抵达回音廊！你已完成全部暗河航道寻路任务。' },
    ],
  },
];

export const Chapter3UndergroundRiver: React.FC<Chapter3Props> = ({
  progress,
  onCompleteTask,
  onAnswerQuiz,
  onCollectSeal,
  onOpenVrDemo,
  onBackToMap,
  onNextChapter,
}) => {
  const meta = CHAPTERS[2];
  const [activeWpId, setActiveWpId] = useState<string>(CHAPTER_3_WAYPOINTS[0].id);
  const [visitedWps, setVisitedWps] = useState<string[]>([CHAPTER_3_WAYPOINTS[0].id]);

  // Mini pathfinding game state
  const [routeIndex, setRouteIndex] = useState(0);
  const [routeFeedback, setRouteFeedback] = useState('');
  const [routeWrong, setRouteWrong] = useState(false);

  const chapterQuestions = useMemo(
    () => QUIZ_QUESTIONS.filter((q) => q.chapter === 3),
    []
  );

  const activeWp =
    CHAPTER_3_WAYPOINTS.find((w) => w.id === activeWpId) || CHAPTER_3_WAYPOINTS[0];

  const handleSelectWaypoint = (id: string) => {
    setActiveWpId(id);
    const next = visitedWps.includes(id) ? visitedWps : [...visitedWps, id];
    setVisitedWps(next);
    if (next.length >= CHAPTER_3_WAYPOINTS.length) {
      onCompleteTask(3, 'ch3-route', 50, '地下河航道与峡谷云天形态');
    }
  };

  const handleRoutePick = (opt: { label: string; correct: boolean; feedback: string }) => {
    setRouteFeedback(opt.feedback);
    setRouteWrong(!opt.correct);
    if (opt.correct) {
      if (routeIndex + 1 >= ROUTE_STEPS.length) {
        setRouteIndex(ROUTE_STEPS.length);
        onCompleteTask(3, 'ch3-pathgame', 40, '暗河寻路与安全航行辨识');
      } else {
        setRouteIndex((i) => i + 1);
      }
    }
  };

  const doneTasks = progress.completedChapterTasks[3] || [];
  const routeGameDone = routeIndex >= ROUTE_STEPS.length || doneTasks.includes('ch3-pathgame');
  const earnedSeal = progress.collectedSeals.includes(3);
  const answeredCount = chapterQuestions.filter(
    (q) => Boolean(progress.answeredQuizzes[q.id])
  ).length;
  const allCorrectOrDone = chapterQuestions.every(
    (q) => Boolean(progress.answeredQuizzes[q.id])
  );

  const readyForSeal =
    (visitedWps.length >= CHAPTER_3_WAYPOINTS.length || doneTasks.includes('ch3-route')) &&
    routeGameDone &&
    allCorrectOrDone;

  // Use unique canyon image when viewing 峡谷云天, otherwise underground river
  const heroImage =
    activeWpId === 'wp-canyon' ? GENERATED_ASSETS.ch3CanyonSky : GENERATED_ASSETS.ch3UndergroundRiver;

  return (
    <div className="bg-river-depths text-[#E2ECF2] min-h-[calc(100vh-56px)] pb-24 md:pb-20 animate-chapter">
      {/* Full-bleed River Monograph Opening (switches cleanly to unique canyon sky image!) */}
      <section className="relative h-[46vh] min-h-[320px] flex items-end overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <SafeImage
            src={heroImage.url}
            alt={heroImage.alt}
            showCaption={false}
            className="w-full h-full"
            imgClassName="w-full h-full object-cover transition-all duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06121F] via-[#06121F]/40 to-[#06121F]/22" />
        </div>

        <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pb-10">
          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex items-center gap-1.5 text-xs text-[#E2ECF2]/75 hover:text-[#66CBC4] cursor-pointer mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回《梅山寻龙图》</span>
          </button>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs tracking-[0.2em] text-[#66CBC4] mb-1.5">
                {meta.numberLabel} · {heroImage.caption}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#F5FAFC]">
                {meta.title}
              </h1>
            </div>
            <SealEmblem chars={meta.sealChars} color={meta.sealColorHex} earned={earnedSeal} size="md" animated />
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-16">
        {/* Waypoint Navigation Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 divide-y divide-white/12 border-t border-b border-white/12">
            {CHAPTER_3_WAYPOINTS.map((wp, idx) => {
              const isActive = wp.id === activeWpId;
              const isVisited = visitedWps.includes(wp.id);
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => handleSelectWaypoint(wp.id)}
                  className={`w-full py-5 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    isActive ? 'text-[#66CBC4]' : isVisited ? 'text-[#E2ECF2]' : 'text-[#E2ECF2]/58 hover:text-[#E2ECF2]'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span className="font-mono-tabular text-xs opacity-60">0{idx + 1}</span>
                    <div>
                      <p className="font-display text-lg font-semibold">{wp.name}</p>
                      <p className="text-xs opacity-60 mt-0.5">{wp.depthNote}</p>
                    </div>
                  </div>
                  <Navigation className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="pb-6 border-b border-white/12">
              <p className="text-xs text-[#66CBC4] mb-2">
                航点记录 · 已巡游 {visitedWps.length} / {CHAPTER_3_WAYPOINTS.length}
              </p>
              <h2 className="font-display text-3xl font-bold text-[#F5FAFC]">
                {activeWp.name}
              </h2>
              <p className="mt-4 text-base text-[#DCEBF3]/90 leading-[1.85]">
                {activeWp.echoText}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-[#66CBC4] inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                <span>观察线索</span>
              </p>
              <p className="text-sm text-[#C4D7E3]/84 leading-[1.85]">
                {activeWp.observation}
              </p>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onOpenVrDemo}
                className="px-6 py-3 min-h-[44px] border border-[#66CBC4]/55 text-xs font-medium text-[#D6F6F3] hover:bg-[#66CBC4] hover:text-[#06121F] transition-colors cursor-pointer whitespace-nowrap"
              >
                进入 360° 球面全景体验（Three.js）
              </button>
              <span className="text-xs text-[#C4D7E3]/65 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#66CBC4] shrink-0" />
                <span>航行期间请稳坐观赏，勿边走边看手机</span>
              </span>
            </div>
          </div>
        </section>

        {/* New Interactive Mini-Game: Underground River Pathfinding */}
        <section className="pt-8 border-t border-white/12 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs text-[#66CBC4] inline-flex items-center gap-1.5 mb-1">
                <Compass className="w-3.5 h-3.5" />
                <span>互动小游戏 · 暗河寻路导航</span>
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#F5FAFC]">
                依据水文与光影线索驶出暗河
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-[#C4D7E3]/68">
              航段进度 {Math.min(routeIndex, ROUTE_STEPS.length)} / {ROUTE_STEPS.length}
            </span>
          </div>

          {routeGameDone ? (
            <div className="border border-[#66CBC4]/45 bg-[#0A2230] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#8EE6DF] inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>恭喜！你已安全穿越三段地下河航道 (+40分)</span>
                </p>
                <p className="text-xs text-[#C4D7E3]/75">
                  你掌握了从裂隙光影、水线侵蚀痕与安全规范判断暗河主航道的方法。
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRouteIndex(0);
                  setRouteFeedback('');
                  setRouteWrong(false);
                }}
                className="px-4 py-2 border border-white/20 text-xs text-[#E2ECF2] hover:bg-white/10 cursor-pointer inline-flex items-center gap-1.5 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重新航行</span>
              </button>
            </div>
          ) : (
            <div className="border border-white/14 bg-[#081B29] p-6 space-y-5">
              <p className="text-xs text-[#66CBC4] font-mono-tabular">
                航段 {ROUTE_STEPS[routeIndex].step} / {ROUTE_STEPS.length}
              </p>
              <p className="font-display text-lg text-[#F5FAFC] leading-relaxed">
                {ROUTE_STEPS[routeIndex].prompt}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ROUTE_STEPS[routeIndex].options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleRoutePick(opt)}
                    className="text-left p-4 border border-white/18 hover:border-[#66CBC4] hover:bg-[#66CBC4]/10 text-sm text-[#E2ECF2] transition-colors cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {routeFeedback && (
                <p
                  className={`text-xs leading-relaxed ${
                    routeWrong ? 'text-[#F0B48C]' : 'text-[#8EE6DF]'
                  }`}
                >
                  {routeFeedback}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Quizzes */}
        <section className="space-y-2">
          <p className="text-xs text-[#66CBC4] mb-3">
            暗河与安全验证 · 已作答 {answeredCount} / {chapterQuestions.length}
          </p>
          {chapterQuestions.map((q) => (
            <QuizBlock
              key={q.id}
              question={q}
              audienceMode={progress.audienceMode}
              answered={progress.answeredQuizzes[q.id]}
              onAnswer={onAnswerQuiz}
              variant="dark"
              accentColor="#66CBC4"
            />
          ))}
        </section>

        <RealScenicConnection chapter={3} variant="dark" accentColor="#66CBC4" />

        {/* Seal footer */}
        <section className="pt-8 border-t border-white/12 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <SealEmblem chars={meta.sealChars} color={meta.sealColorHex} earned={earnedSeal} size="lg" animated />
            <div>
              <h3 className="font-display text-2xl font-bold text-[#F5FAFC]">
                {earnedSeal ? '已获“暗河印”' : '加盖“暗河印”'}
              </h3>
              <p className="mt-1 text-sm text-[#C4D7E3]/75">
                {earnedSeal
                  ? '地下河档案已封存，下一站前往第四章石韵展陈。'
                  : '巡游 4 处航点、完成暗河寻路小游戏并答完验证题即可领取。'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!earnedSeal && (
              <button
                type="button"
                disabled={!readyForSeal}
                onClick={() => onCollectSeal(3)}
                className={`px-6 py-3 min-h-[44px] text-sm font-semibold whitespace-nowrap ${
                  readyForSeal
                    ? 'bg-[#66CBC4] text-[#06121F] hover:bg-[#7ED7D0] cursor-pointer'
                    : 'bg-white/10 text-white/40 cursor-not-allowed'
                }`}
              >
                领取暗河印
              </button>
            )}
            <button
              type="button"
              onClick={onNextChapter}
              className="px-5 py-3 min-h-[44px] border border-white/25 text-sm text-[#E2ECF2] hover:bg-white/10 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>前往第四章</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
