import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  MapPin,
  RotateCcw,
  Sparkles,
  Stamp,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GENERATED_ASSETS } from '../../data/assets';
import {
  CH1_ARCHIVE_PILLARS,
  CH1_CLOSING_QUOTE,
  CH1_FACT_OR_LEGEND,
  CH1_FINAL_JUDGMENTS,
  CH1_LEGEND_PANELS,
  CH1_LEVEL1_QUIZ,
  CH1_LEVEL2_QUIZ,
  CH1_MAP_CLUES,
  CH1_NARRATION,
  CH1_SPIRIT_GREETING,
  CH1_TIMELINE_CLUES,
} from '../../data/chapter1Data';
import { QUIZ_QUESTIONS } from '../../data/chapters';
import type {
  Ch1Stage,
  Chapter1SavedState,
  ChapterId,
  GameProgressState,
  QuizQuestion,
} from '../../types/game';
import { renderChapter1CardDataUrl } from '../../utils/posterCanvas';
import { createInitialChapter1State } from '../../utils/storage';
import { QuizBlock } from '../QuizBlock';
import { RealScenicConnection } from '../RealScenicConnection';
import { SafeImage } from '../SafeImage';
import { SealEmblem } from '../SealEmblem';

interface Chapter1Props {
  progress: GameProgressState;
  onUpdateChapter1: (updater: (prev: Chapter1SavedState) => Chapter1SavedState) => void;
  onCompleteTask: (chapter: ChapterId, taskId: string, points: number, clue?: string) => void;
  onAnswerQuiz: (q: QuizQuestion, selectedIndex: number) => void;
  onCollectSeal: (chapter: ChapterId) => void;
  onFindHidden?: (missionId: string, points: number, label: string) => void;
  onUpdateName?: (name: string) => void;
  onBackToMap: () => void;
  onNextChapter: () => void;
}

const INITIAL_TL_ORDER = ['tl-3', 'tl-1', 'tl-4', 'tl-2'];

export const Chapter1AncientMeishan: React.FC<Chapter1Props> = ({
  progress,
  onUpdateChapter1,
  onCompleteTask,
  onAnswerQuiz,
  onCollectSeal,
  onFindHidden,
  onUpdateName,
  onBackToMap,
  onNextChapter,
}) => {
  const c1 = progress.chapter1State;
  const stage = c1.stage;

  // Ephemeral UI-only states (drag, toast, zoom, card preview cache)
  const [pickedTlId, setPickedTlId] = useState<string | null>(null);
  const [dragTlId, setDragTlId] = useState<string | null>(null);
  const [tlFeedback, setTlFeedback] = useState('');
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [cardUrl, setCardUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [sealCelebration, setSealCelebration] = useState<{
    name: string;
    chars: string;
    color: string;
  } | null>(null);

  const chapter1GlobalQuestions = useMemo(
    () => QUIZ_QUESTIONS.filter((q) => q.chapter === 1),
    []
  );

  const awardPoints = (key: string, pts: number, globalTaskId?: string, globalClue?: string) => {
    onUpdateChapter1((prev) => {
      if (prev.scoredKeys.includes(key)) return prev;
      return {
        ...prev,
        chScore: prev.chScore + pts,
        scoredKeys: [...prev.scoredKeys, key],
      };
    });
    if (globalTaskId) {
      onCompleteTask(1, globalTaskId, pts, globalClue);
    }
  };

  const triggerSeal = (name: string, chars: string, color: string) => {
    setSealCelebration({ name, chars, color });
    window.setTimeout(() => {
      setSealCelebration((curr) => (curr?.name === name ? null : curr));
    }, 2200);
  };

  const goStage = (next: Ch1Stage) => {
    onUpdateChapter1((prev) => ({ ...prev, stage: next }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Level 1 handlers (zoomable map + strict right-answer seal gating)
  const activeMapClue =
    CH1_MAP_CLUES.find((c) => c.id === c1.activeClueId) || CH1_MAP_CLUES[0];

  const handleClickMapClue = (id: string) => {
    const nextVisited = c1.visitedClues.includes(id) ? c1.visitedClues : [...c1.visitedClues, id];
    onUpdateChapter1((prev) => ({
      ...prev,
      activeClueId: id,
      visitedClues: nextVisited,
    }));
    if (nextVisited.length >= 3) {
      awardPoints('l1-map', 20, 'ch1-map', '古梅山跨越多地，属历史地域概念');
    }
  };

  const handleL1Quiz = (idx: number) => {
    if (c1.l1Choice !== null) return;
    const isCorrect = idx === CH1_LEVEL1_QUIZ.correctIndex;
    onUpdateChapter1((prev) => ({
      ...prev,
      l1Choice: idx,
      l1RetryUnlocked: !isCorrect,
      mountainSeal: isCorrect ? true : prev.mountainSeal,
    }));
    if (isCorrect) {
      awardPoints('l1-quiz', 40);
      if (!c1.mountainSeal) {
        awardPoints('l1-seal', 20);
        triggerSeal('山脉印记', '山脉', '#2E6B5E');
      }
    }
  };

  const handleRetryL1 = () => {
    onUpdateChapter1((prev) => ({ ...prev, l1Choice: null, l1RetryUnlocked: false }));
  };

  // Level 2 handlers (timeline must be solved + quiz must be right for seal)
  const isTimelineSolved = c1.tlOrder.every((id, i) => id === CH1_TIMELINE_CLUES[i].id);

  const swapTimeline = (a: string, b: string) => {
    if (a === b) return;
    const copy = [...c1.tlOrder];
    const ia = copy.indexOf(a);
    const ib = copy.indexOf(b);
    if (ia === -1 || ib === -1) return;
    [copy[ia], copy[ib]] = [copy[ib], copy[ia]];
    const solved = copy.every((id, i) => id === CH1_TIMELINE_CLUES[i].id);
    const alreadyScoredTl = c1.scoredKeys.includes('l2-tl');
    const canAwardSeal = solved && c1.l2Choice === CH1_LEVEL2_QUIZ.correctIndex && !c1.historySeal;

    onUpdateChapter1((prev) => ({
      ...prev,
      tlOrder: copy,
      ...(solved
        ? {
            chScore: prev.scoredKeys.includes('l2-tl')
              ? prev.chScore
              : prev.chScore + 40 + (canAwardSeal ? 20 : 0),
            scoredKeys: Array.from(
              new Set([...prev.scoredKeys, 'l2-tl', ...(canAwardSeal ? ['l2-seal'] : [])])
            ),
            historySeal: canAwardSeal ? true : prev.historySeal,
          }
        : {}),
    }));

    if (solved) {
      setTlFeedback('还原成功！你已理顺古梅山聚居—北宋开梅山—建置新化安化—融合传承的脉络。');
      if (!alreadyScoredTl) {
        onCompleteTask(1, 'ch1-puzzle', 40, '北宋熙宁五年（1072）开梅山');
      }
      if (canAwardSeal) {
        triggerSeal('历史印记', '历史', '#B33A2E');
      }
    } else {
      setTlFeedback('顺序已调整，请再核对年代先后与因果关系。');
    }
  };

  const handleL2Quiz = (idx: number) => {
    if (c1.l2Choice !== null) return;
    const isCorrect = idx === CH1_LEVEL2_QUIZ.correctIndex;
    const solved = c1.tlOrder.every((id, i) => id === CH1_TIMELINE_CLUES[i].id);
    const grantSeal = isCorrect && solved;
    onUpdateChapter1((prev) => ({
      ...prev,
      l2Choice: idx,
      l2RetryUnlocked: !isCorrect,
      historySeal: grantSeal ? true : prev.historySeal,
    }));
    if (isCorrect) {
      awardPoints('l2-quiz', 40);
      if (grantSeal && !c1.historySeal) {
        awardPoints('l2-seal', 20);
        triggerSeal('历史印记', '历史', '#B33A2E');
      }
    }
  };

  const handleRetryL2 = () => {
    onUpdateChapter1((prev) => ({ ...prev, l2Choice: null, l2RetryUnlocked: false }));
  };

  // Level 3 handlers (all 3 statements must be judged correctly to earn 传说印记)
  const allFolCorrect = CH1_FACT_OR_LEGEND.every((item) => c1.folAnswers[item.id] === item.answer);

  const handleLegendClue = (id: string) => {
    const next = c1.collectedLegendClues.includes(id)
      ? c1.collectedLegendClues
      : [...c1.collectedLegendClues, id];
    onUpdateChapter1((prev) => ({ ...prev, collectedLegendClues: next }));
    if (next.length >= 4) {
      awardPoints('l3-clues', 30);
    }
  };

  const handleFolStamp = (id: string, val: 'fact' | 'legend') => {
    const item = CH1_FACT_OR_LEGEND.find((f) => f.id === id);
    if (!item) return;
    const isCorrect = val === item.answer;
    const next = { ...c1.folAnswers, [id]: val };
    const allRight = CH1_FACT_OR_LEGEND.every((f) => next[f.id] === f.answer);
    const grantSeal = allRight && !c1.legendSeal;

    onUpdateChapter1((prev) => {
      const updated = { ...prev.folAnswers, [id]: val };
      const allOk = CH1_FACT_OR_LEGEND.every((f) => updated[f.id] === f.answer);
      return {
        ...prev,
        folAnswers: updated,
        legendSeal: allOk ? true : prev.legendSeal,
        chScore:
          isCorrect && !prev.scoredKeys.includes(`fol-${id}`)
            ? prev.chScore + 15
            : prev.chScore,
        scoredKeys:
          isCorrect && !prev.scoredKeys.includes(`fol-${id}`)
            ? [...prev.scoredKeys, `fol-${id}`]
            : prev.scoredKeys,
      };
    });

    if (grantSeal) {
      triggerSeal('传说印记', '传说', '#2D6D7D');
      onCompleteTask(1, 'ch1-fact', 20, '九龙传说属地方叙事，非信史');
    }
  };

  const handleRetryFol = (id: string) => {
    onUpdateChapter1((prev) => {
      const next = { ...prev.folAnswers };
      delete next[id];
      return { ...prev, folAnswers: next };
    });
  };

  // Level 4 handlers (all final judgments + global q1-1 answered correctly)
  const allFjDone = CH1_FINAL_JUDGMENTS.every((j) => c1.fjAnswers[j.id] !== undefined);
  const allFjCorrect = CH1_FINAL_JUDGMENTS.every((j) => c1.fjAnswers[j.id] === j.answer);
  const q1AnsweredCorrect = chapter1GlobalQuestions.every(
    (q) => progress.answeredQuizzes[q.id]?.correct
  );
  const canUnlockArchive =
    c1.mountainSeal &&
    c1.historySeal &&
    c1.legendSeal &&
    allFjCorrect &&
    (chapter1GlobalQuestions.length === 0 || Boolean(progress.answeredQuizzes['q1-1']));

  const handleFinalJudgment = (id: string, choice: boolean) => {
    const item = CH1_FINAL_JUDGMENTS.find((j) => j.id === id)!;
    const isCorrect = choice === item.answer;
    onUpdateChapter1((prev) => ({
      ...prev,
      fjAnswers: { ...prev.fjAnswers, [id]: choice },
    }));
    if (isCorrect) {
      awardPoints(`fj-${id}`, 20);
    }
  };

  const handleRetryFj = (id: string) => {
    onUpdateChapter1((prev) => {
      const next = { ...prev.fjAnswers };
      delete next[id];
      return { ...prev, fjAnswers: next };
    });
  };

  const handleUnlockClearCard = () => {
    if (!canUnlockArchive) return;
    const now = new Date();
    const formatted = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const finalScore = Math.max(c1.chScore, 80);
    onUpdateChapter1((prev) => ({
      ...prev,
      stage: 'clear',
      completedAt: formatted,
    }));
    onCollectSeal(1);
    const dataUrl = renderChapter1CardDataUrl({
      explorerName: progress.explorerName || '寻龙调查员',
      completedAt: formatted,
      chapterScore: finalScore,
      mountainSeal: c1.mountainSeal,
      historySeal: c1.historySeal,
      legendSeal: c1.legendSeal,
    });
    setCardUrl(dataUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRestartChapter = () => {
    setPickedTlId(null);
    setTlFeedback('');
    setMapZoom(1);
    setCardUrl('');
    onUpdateChapter1(() => createInitialChapter1State());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadCard = () => {
    const url =
      cardUrl ||
      renderChapter1CardDataUrl({
        explorerName: progress.explorerName || '寻龙调查员',
        completedAt: c1.completedAt || new Date().toLocaleDateString('zh-CN'),
        chapterScore: c1.chScore,
        mountainSeal: c1.mountainSeal,
        historySeal: c1.historySeal,
        legendSeal: c1.legendSeal,
      });
    const link = document.createElement('a');
    link.href = url;
    link.download = `古梅山探索档案_${progress.explorerName || '调查员'}.png`;
    link.click();
  };

  const handleShareCopy = () => {
    const text = `我完成了《梅山龙宫·寻龙纪》第一章《古梅山之谜》，集齐山脉、历史、传说三枚印记，得分 ${c1.chScore}！“${CH1_CLOSING_QUOTE}”`;
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  const stageTabs = useMemo(
    () => [
      { id: 'intro' as Ch1Stage, label: '开场' },
      { id: 'level1' as Ch1Stage, label: '一·地域', done: c1.mountainSeal },
      { id: 'level2' as Ch1Stage, label: '二·历史', done: c1.historySeal },
      { id: 'level3' as Ch1Stage, label: '三·传说', done: c1.legendSeal },
      { id: 'level4' as Ch1Stage, label: '四·档案', done: allFjCorrect && q1AnsweredCorrect },
      { id: 'clear' as Ch1Stage, label: '通关' },
    ],
    [c1.mountainSeal, c1.historySeal, c1.legendSeal, allFjCorrect, q1AnsweredCorrect]
  );

  const isDarkStage = stage === 'level3';
  const compassFound = progress.hiddenTasksFound.includes('hm-compass');

  return (
    <div
      className={`min-h-[calc(100vh-56px)] pb-24 md:pb-16 transition-colors duration-500 ${
        stage === 'level3'
          ? 'bg-azure-legend text-[#EAF3F2]'
          : stage === 'level4' || stage === 'clear'
          ? 'bg-museum-archive text-[#1E1B18]'
          : 'bg-xuan-paper text-[#1E1B18]'
      }`}
    >
      {/* Compact Chapter Progress Rail */}
      <div
        className={`border-b transition-colors ${
          isDarkStage
            ? 'border-[#7AC5C8]/20 bg-[#0A1A20]/80 text-[#E5F2F2]'
            : 'border-[#1E1B18]/12 bg-[#EFE6D6]/85 text-[#1E1B18]'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToMap}
              className="inline-flex items-center gap-1 text-xs font-medium opacity-75 hover:opacity-100 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>返回寻龙图</span>
            </button>
            <span className="opacity-25" aria-hidden="true">|</span>
            <span className="font-display text-sm font-semibold whitespace-nowrap">
              第一章 · 古梅山之谜
            </span>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto max-w-full">
            {stageTabs.map((t) => {
              const active = stage === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => goStage(t.id)}
                  className={`px-2.5 py-1.5 rounded-sm text-xs whitespace-nowrap cursor-pointer transition-colors inline-flex items-center gap-1 ${
                    active
                      ? isDarkStage
                        ? 'bg-[#56A8B0] text-[#08191E] font-semibold'
                        : 'bg-[#B33A2E] text-[#FAF5EB] font-semibold'
                      : isDarkStage
                      ? 'text-[#CFE6E7]/75 hover:bg-white/10'
                      : 'text-[#1E1B18]/70 hover:bg-[#1E1B18]/5'
                  }`}
                >
                  <span>{t.label}</span>
                  {t.done && <Check className="w-3 h-3" />}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs font-mono-tabular">
            <span className="opacity-70">得分 {c1.chScore}</span>
            <span className="opacity-30">·</span>
            <span className={isDarkStage ? 'text-[#89DCE0]' : 'text-[#B33A2E]'}>
              子印记 {[c1.mountainSeal, c1.historySeal, c1.legendSeal].filter(Boolean).length}/3
            </span>
          </div>
        </div>
      </div>

      {/* Floating seal collection celebration */}
      {sealCelebration && (
        <div
          role="status"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-6 py-4 rounded-sm bg-[#1A1714]/96 border border-[#D6B067]/55 text-[#FBF6EA] shadow-2xl flex items-center gap-4 animate-seal"
        >
          <SealEmblem
            chars={sealCelebration.chars}
            color={sealCelebration.color}
            earned
            size="md"
            animated
          />
          <div>
            <p className="text-xs text-[#D6B067]">获得探索印记</p>
            <p className="font-display text-lg font-bold">{sealCelebration.name}</p>
          </div>
        </div>
      )}

      {/* STAGE 0: INTRO */}
      {stage === 'intro' && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-chapter space-y-8">
          <div className="relative rounded-sm overflow-hidden border border-[#1E1B18]/18 bg-[#E6DAC4] shadow-sm">
            <div className="animate-map-unfold">
              <SafeImage
                src={GENERATED_ASSETS.ch1AncientMap.url}
                alt={GENERATED_ASSETS.ch1AncientMap.alt}
                showCaption={false}
                className="w-full h-[260px] sm:h-[380px]"
                imgClassName="w-full h-full object-cover"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#1E1B18]/78 via-[#1E1B18]/22 to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-5 right-5 sm:bottom-6 sm:left-8 sm:right-8 text-[#FBF5EA]">
              <p className="text-xs tracking-[0.18em] text-[#E6C782] mb-1.5">
                序幕 · 残卷显影
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-wide">
                古梅山之谜
              </h1>
              <p className="text-[11px] text-[#FBF5EA]/70 mt-2">
                {GENERATED_ASSETS.ch1AncientMap.caption}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            <div className="md:col-span-7 rounded-sm border border-[#1E1B18]/15 bg-[#FAF5EB] p-6 sm:p-7 space-y-4">
              <p className="text-xs text-[#B33A2E] tracking-[0.12em]">旁白</p>
              <p className="font-display text-base sm:text-lg leading-[1.9] text-[#1E1B18]">
                “{CH1_NARRATION}”
              </p>
            </div>

            <div className="md:col-span-5 rounded-sm border border-[#2E6B5E]/28 bg-[#EDF3F0] p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <p className="text-xs text-[#2E6B5E] inline-flex items-center gap-1.5 font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI 龙灵（原创数字向导）</span>
                </p>
                <p className="text-sm leading-relaxed text-[#1B332D]">
                  “{CH1_SPIRIT_GREETING}”
                </p>
              </div>

              {onUpdateName && (
                <div>
                  <label
                    htmlFor="ch1-nickname"
                    className="block text-[11px] text-[#1B332D]/70 mb-1"
                  >
                    登记你的调查员昵称（将印入通关收藏卡与探秘护照）
                  </label>
                  <input
                    id="ch1-nickname"
                    type="text"
                    maxLength={12}
                    value={progress.explorerName}
                    onChange={(e) => onUpdateName(e.target.value)}
                    placeholder="寻龙调查员"
                    className="w-full h-10 px-3 rounded-md bg-white border border-[#2E6B5E]/30 text-sm text-[#1E1B18] focus:outline-none focus:border-[#2E6B5E]"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <p className="text-xs text-[#1E1B18]/60">
              本章进度已自动保存至本地 · 答对核心挑战方可领取三枚子印记
            </p>
            <button
              type="button"
              onClick={() => goStage('level1')}
              className="px-8 py-3.5 min-h-[48px] rounded-md bg-[#B33A2E] text-[#FAF5EB] font-semibold text-sm hover:bg-[#992F24] transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span>开启关卡一：古梅山在哪里</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 1: Zoomable Antique Map */}
      {stage === 'level1' && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-chapter space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1E1B18]/12 pb-6">
            <div>
              <p className="text-xs text-[#B33A2E] mb-1">关卡一 · 可放大古地图探索</p>
              <h2 className="font-display text-3xl font-bold text-[#1E1B18]">
                古梅山在哪里？
              </h2>
              <p className="mt-2 text-sm text-[#1E1B18]/75">
                可放大舆图细节，点击各区域线索查看历史地理批注，并正确作答下方验证题以获「山脉印记」。
              </p>
            </div>
            <div className="flex items-center gap-3">
              <SealEmblem chars="山脉" color="#2E6B5E" earned={c1.mountainSeal} size="md" animated />
              <span className="text-xs text-[#1E1B18]/65">
                {c1.mountainSeal ? '已获山脉印记' : '答对验证题后获得'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 flex flex-col border border-[#1E1B18]/20 bg-[#EAE0CE]">
              <div className="px-3 py-2 border-b border-[#1E1B18]/14 bg-[#E3D5BC] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#1E1B18]/72 font-mono-tabular">
                  舆图缩放 {mapZoom.toFixed(1)}× · 已阅 {c1.visitedClues.length}/{CH1_MAP_CLUES.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMapZoom((z) => Math.max(1, Number((z - 0.3).toFixed(1))))}
                    aria-label="缩小地图"
                    className="p-1.5 bg-[#FAF5EB] border border-[#1E1B18]/20 hover:bg-white cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapZoom((z) => Math.min(2.2, Number((z + 0.3).toFixed(1))))}
                    aria-label="放大地图"
                    className="p-1.5 bg-[#FAF5EB] border border-[#1E1B18]/20 hover:bg-white cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  {mapZoom > 1 && (
                    <button
                      type="button"
                      onClick={() => setMapZoom(1)}
                      className="px-2 py-1 text-[11px] bg-[#FAF5EB] border border-[#1E1B18]/20 cursor-pointer"
                    >
                      还原
                    </button>
                  )}
                </div>
              </div>

              <div className="relative overflow-auto h-[300px] sm:h-[390px] bg-[#DDD0B6]">
                <div
                  className="relative transition-transform duration-200 origin-center"
                  style={{
                    width: `${mapZoom * 100}%`,
                    height: `${mapZoom * 100}%`,
                    minWidth: '100%',
                    minHeight: '100%',
                  }}
                >
                  <SafeImage
                    src={GENERATED_ASSETS.ch1AncientMap.url}
                    alt={GENERATED_ASSETS.ch1AncientMap.alt}
                    showCaption={false}
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover"
                  />
                  {CH1_MAP_CLUES.map((clue) => {
                    const active = clue.id === c1.activeClueId;
                    const visited = c1.visitedClues.includes(clue.id);
                    return (
                      <button
                        key={clue.id}
                        type="button"
                        onClick={() => handleClickMapClue(clue.id)}
                        style={{ left: `${clue.x}%`, top: `${clue.y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 min-h-[36px] rounded-sm text-xs font-semibold flex items-center gap-1 shadow-md transition-transform cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#2E6B5E] text-[#FAF5EB] scale-105'
                            : visited
                            ? 'bg-[#1E1B18]/88 text-[#F5EFE4]'
                            : 'bg-[#FAF5EB]/94 text-[#1E1B18] border border-[#2E6B5E]/60 hover:scale-105'
                        }`}
                      >
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>{clue.name}</span>
                      </button>
                    );
                  })}

                  {/* Quietly blended antique star seal (no loud reward button!) */}
                  <button
                    type="button"
                    onClick={() => onFindHidden?.('hm-compass', 40, '古地图中的隐藏星标')}
                    aria-label="舆图方位暗记"
                    title={compassFound ? '已录入方位星标（+40分）' : '古图边角的朱砂方位印记'}
                    style={{ right: '4%', top: '6%' }}
                    className={`absolute w-7 h-7 flex items-center justify-center font-display text-sm transition-opacity cursor-pointer ${
                      compassFound
                        ? 'text-[#B33A2E] opacity-100 font-bold border border-[#B33A2E]/60 bg-[#FAF5EB]/80'
                        : 'text-[#8C2D23] opacity-55 hover:opacity-100'
                    }`}
                  >
                    ✦
                  </button>
                </div>
              </div>
              <span className="px-3 py-1.5 text-[11px] bg-[#1E1B18]/80 text-[#F5EFE4]">
                {GENERATED_ASSETS.ch1AncientMap.caption}
              </span>
            </div>

            <div className="lg:col-span-4 rounded-sm border border-[#1E1B18]/15 bg-[#FAF5EB] p-6 flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs text-[#2E6B5E] font-medium mb-1">
                  {activeMapClue.category} · 地图批注
                </p>
                <h3 className="font-display text-2xl font-bold text-[#1E1B18]">
                  {activeMapClue.name}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#1E1B18]/85">
                  {activeMapClue.text}
                </p>
              </div>
              <p className="pt-3 border-t border-[#1E1B18]/12 text-xs text-[#1E1B18]/58 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>依据：{activeMapClue.source}</span>
              </p>
            </div>
          </div>

          {/* Level 1 Quiz with strict correct-answer gating */}
          <div className="rounded-sm border border-[#1E1B18]/15 bg-[#FAF5EB] p-6 space-y-4">
            <p className="text-xs text-[#B33A2E]">通关验证 · 回答正确后授予「山脉印记」</p>
            <h3 className="font-display text-xl font-bold text-[#1E1B18]">
              {CH1_LEVEL1_QUIZ.question}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CH1_LEVEL1_QUIZ.options.map((opt, idx) => {
                const picked = c1.l1Choice === idx;
                const isCorrect = idx === CH1_LEVEL1_QUIZ.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={c1.l1Choice !== null}
                    onClick={() => handleL1Quiz(idx)}
                    className={`text-left px-4 py-3.5 min-h-[48px] rounded-md border text-sm transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      c1.l1Choice === null
                        ? 'border-[#1E1B18]/18 hover:border-[#2E6B5E] hover:bg-[#2E6B5E]/[0.05]'
                        : picked && isCorrect
                        ? 'border-[#2E6B5E] bg-[#2E6B5E]/12 text-[#194A35] font-semibold animate-correct-pop'
                        : picked && !isCorrect
                        ? 'border-[#B33A2E] bg-[#B33A2E]/10 text-[#862319]'
                        : 'border-[#1E1B18]/10 opacity-55'
                    }`}
                  >
                    <span>
                      {String.fromCharCode(65 + idx)}. {opt}
                    </span>
                    {c1.l1Choice !== null && picked && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    {c1.l1Choice !== null && picked && !isCorrect && (
                      <XCircle className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {c1.l1Choice !== null && (
              <div className="pt-4 border-t border-[#1E1B18]/12 space-y-3 text-sm leading-relaxed animate-chapter">
                {c1.l1Choice === CH1_LEVEL1_QUIZ.correctIndex ? (
                  <>
                    <p className="font-semibold text-[#2E6B5E]">
                      {CH1_LEVEL1_QUIZ.correctExplain}
                    </p>
                    <p className="text-xs text-[#1E1B18]/60">
                      来源：{CH1_LEVEL1_QUIZ.source} · 已授予「山脉印记」
                    </p>
                  </>
                ) : (
                  <div className="space-y-3">
                    <p className="font-semibold text-[#8C2D23]">
                      回答有误，暂未发放印记。{CH1_LEVEL1_QUIZ.wrongExplain}
                    </p>
                    <button
                      type="button"
                      onClick={handleRetryL1}
                      className="px-4 py-2 text-xs font-semibold border border-[#B33A2E] text-[#B33A2E] hover:bg-[#B33A2E] hover:text-[#FAF5EB] cursor-pointer"
                    >
                      重新查阅并再次作答
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => goStage('intro')}
              className="px-5 py-3 min-h-[44px] rounded-md border border-[#1E1B18]/22 text-sm cursor-pointer hover:bg-[#1E1B18]/5"
            >
              返回开场
            </button>
            <button
              type="button"
              disabled={!c1.mountainSeal}
              onClick={() => goStage('level2')}
              className={`px-7 py-3 min-h-[44px] rounded-md text-sm font-semibold inline-flex items-center gap-2 ${
                c1.mountainSeal
                  ? 'bg-[#B33A2E] text-[#FAF5EB] hover:bg-[#992F24] cursor-pointer'
                  : 'bg-[#1E1B18]/15 text-[#1E1B18]/45 cursor-not-allowed'
              }`}
            >
              <span>进入关卡二：历史留下的线索</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2: Timeline + Strict Quiz Gate */}
      {stage === 'level2' && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-chapter space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1E1B18]/12 pb-6">
            <div>
              <p className="text-xs text-[#B33A2E] mb-1">关卡二 · 历史时间轴拼图</p>
              <h2 className="font-display text-3xl font-bold text-[#1E1B18]">
                历史留下的线索
              </h2>
              <p className="mt-2 text-sm text-[#1E1B18]/75">
                完成条件：① 将 4 条线索排至正确时间格；② 正确回答下方史实辨析题，两者均达成方可领取「历史印记」。
              </p>
            </div>
            <div className="flex items-center gap-3">
              <SealEmblem chars="历史" color="#B33A2E" earned={c1.historySeal} size="md" animated />
              <span className="text-xs text-[#1E1B18]/65">
                {c1.historySeal ? '已获历史印记' : '时间轴+答对题目后获得'}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="hidden lg:grid grid-cols-4 gap-4 text-center text-xs font-mono-tabular text-[#B33A2E]">
              <span>① 宋代以前</span>
              <span>② 北宋熙宁五年 (1072)</span>
              <span>③ 建县设置</span>
              <span>④ 宋元以降</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {c1.tlOrder.map((id, slotIdx) => {
                const clue = CH1_TIMELINE_CLUES.find((t) => t.id === id)!;
                const picked = pickedTlId === id;
                const rightPlace = clue.correctSlot === slotIdx;
                return (
                  <div
                    key={id}
                    draggable={!isTimelineSolved}
                    onDragStart={() => setDragTlId(id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragTlId) {
                        swapTimeline(dragTlId, id);
                        setDragTlId(null);
                      }
                    }}
                    onClick={() => {
                      if (isTimelineSolved) return;
                      if (!pickedTlId) setPickedTlId(id);
                      else if (pickedTlId === id) setPickedTlId(null);
                      else {
                        swapTimeline(pickedTlId, id);
                        setPickedTlId(null);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && !isTimelineSolved) {
                        e.preventDefault();
                        if (!pickedTlId) setPickedTlId(id);
                        else {
                          swapTimeline(pickedTlId, id);
                          setPickedTlId(null);
                        }
                      }
                    }}
                    className={`rounded-sm border p-5 min-h-[172px] flex flex-col justify-between transition-all cursor-pointer ${
                      isTimelineSolved
                        ? 'bg-[#2E6B5E]/[0.08] border-[#2E6B5E]/45 animate-correct-pop'
                        : picked
                        ? 'bg-[#B33A2E]/[0.08] border-[#B33A2E] ring-2 ring-[#B33A2E]/30'
                        : 'bg-[#FAF5EB] border-[#1E1B18]/18 hover:border-[#B33A2E]/55'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-mono-tabular font-semibold text-[#B33A2E]">
                          时间格 {slotIdx + 1}
                        </span>
                        {isTimelineSolved && rightPlace && (
                          <CheckCircle2 className="w-4 h-4 text-[#2E6B5E]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#1E1B18]/58">{clue.era}</p>
                      <h3 className="font-display text-base font-bold text-[#1E1B18] mt-1">
                        {clue.title}
                      </h3>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-[#1E1B18]/10 space-y-1">
                      <p className="text-xs text-[#1E1B18]/80 leading-relaxed">{clue.detail}</p>
                      <p className="text-[10px] text-[#1E1B18]/50">史料：{clue.source}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className={`text-sm font-medium ${isTimelineSolved ? 'text-[#2E6B5E]' : 'text-[#8C3B2B]'}`}>
              {isTimelineSolved
                ? '时间轴顺序已正确还原！'
                : tlFeedback || '提示：拖动卡片或先后点击两张卡片互换顺序。'}
            </p>
          </div>

          <div className="rounded-sm border border-[#1E1B18]/15 bg-[#FAF5EB] p-6 space-y-4">
            <p className="text-xs text-[#B33A2E]">史实辨析</p>
            <h3 className="font-display text-xl font-bold text-[#1E1B18]">
              {CH1_LEVEL2_QUIZ.question}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CH1_LEVEL2_QUIZ.options.map((opt, idx) => {
                const picked = c1.l2Choice === idx;
                const isCorrect = idx === CH1_LEVEL2_QUIZ.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={c1.l2Choice !== null}
                    onClick={() => handleL2Quiz(idx)}
                    className={`text-left px-4 py-3.5 min-h-[48px] rounded-md border text-sm transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      c1.l2Choice === null
                        ? 'border-[#1E1B18]/18 hover:border-[#B33A2E] hover:bg-[#B33A2E]/[0.04]'
                        : picked && isCorrect
                        ? 'border-[#2E6B5E] bg-[#2E6B5E]/12 text-[#194A35] font-semibold animate-correct-pop'
                        : picked && !isCorrect
                        ? 'border-[#B33A2E] bg-[#B33A2E]/10 text-[#862319]'
                        : 'border-[#1E1B18]/10 opacity-55'
                    }`}
                  >
                    <span>
                      {String.fromCharCode(65 + idx)}. {opt}
                    </span>
                    {c1.l2Choice !== null && picked && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    {c1.l2Choice !== null && picked && !isCorrect && (
                      <XCircle className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {c1.l2Choice !== null && (
              <div className="pt-4 border-t border-[#1E1B18]/12 space-y-2 text-sm leading-relaxed animate-chapter">
                {c1.l2Choice === CH1_LEVEL2_QUIZ.correctIndex ? (
                  <>
                    <p className="font-semibold text-[#2E6B5E]">
                      {CH1_LEVEL2_QUIZ.correctExplain}
                    </p>
                    <p className="text-xs text-[#1E1B18]/60">
                      来源：{CH1_LEVEL2_QUIZ.source} ·{' '}
                      {isTimelineSolved ? '已授予「历史印记」' : '请继续完成上方时间轴排序以解锁「历史印记」'}
                    </p>
                  </>
                ) : (
                  <div className="space-y-3">
                    <p className="font-semibold text-[#8C2D23]">
                      回答有误，暂未授予印记。{CH1_LEVEL2_QUIZ.wrongExplain}
                    </p>
                    <button
                      type="button"
                      onClick={handleRetryL2}
                      className="px-4 py-2 text-xs font-semibold border border-[#B33A2E] text-[#B33A2E] hover:bg-[#B33A2E] hover:text-[#FAF5EB] cursor-pointer"
                    >
                      重新作答
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => goStage('level1')}
              className="px-5 py-3 min-h-[44px] rounded-md border border-[#1E1B18]/22 text-sm cursor-pointer hover:bg-[#1E1B18]/5"
            >
              上一关
            </button>
            <button
              type="button"
              disabled={!c1.historySeal}
              onClick={() => goStage('level3')}
              className={`px-7 py-3 min-h-[44px] rounded-md text-sm font-semibold inline-flex items-center gap-2 ${
                c1.historySeal
                  ? 'bg-[#2D6D7D] text-[#F5FBFB] hover:bg-[#235967] cursor-pointer'
                  : 'bg-[#1E1B18]/15 text-[#1E1B18]/45 cursor-not-allowed'
              }`}
            >
              <span>进入关卡三：九龙传说</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: Legend & Strict Fact/Legend Check */}
      {stage === 'level3' && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-chapter space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-[#89DCE0]/22 pb-6">
            <div>
              <p className="text-xs tracking-[0.16em] text-[#89DCE0] mb-2">
                关卡三 · 青龙山水云雾 · 地方传说
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F2F9F9]">
                九龙传说
              </h2>
              <p className="mt-2.5 text-sm text-[#CBE3E4]/88 max-w-2xl leading-relaxed">
                AI 龙灵发现了关于梅山龙宫名称由来的古老故事。<strong>特别声明：以下故事属于地方民间传说，不是已经证实的历史事实。</strong>
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <SealEmblem chars="传说" color="#2D6D7D" earned={c1.legendSeal} size="md" animated />
              <span className="text-xs text-[#CBE3E4]/75">
                {c1.legendSeal ? '已获传说印记' : '全部辨析正确后获得'}
              </span>
            </div>
          </div>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#89DCE0]">
              <span>点击每幕画卷下的线索牌，收集完整传说意象</span>
              <span className="font-mono-tabular">
                已收集 {c1.collectedLegendClues.length} / {CH1_LEGEND_PANELS.length}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {CH1_LEGEND_PANELS.map((panel) => {
                const picked = c1.collectedLegendClues.includes(panel.id);
                return (
                  <div
                    key={panel.id}
                    className={`rounded-sm overflow-hidden border transition-colors flex flex-col ${
                      picked
                        ? 'border-[#89DCE0]/65 bg-[#13323B]/90'
                        : 'border-white/15 bg-[#0F272F]/80'
                    }`}
                  >
                    <div className="relative h-48 sm:h-56 overflow-hidden">
                      <SafeImage
                        src={panel.imageUrl}
                        alt={panel.imageAlt}
                        showCaption={false}
                        className="w-full h-full"
                        imgClassName="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0D2229] via-[#0D2229]/20 to-transparent" />
                      <span className="absolute bottom-2.5 left-4 text-[11px] text-[#E6C782]">
                        {panel.step} · 地方传说插画（非信史）
                      </span>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <h3 className="font-display text-xl font-semibold text-[#F4FAFA]">
                          {panel.title}
                        </h3>
                        <p className="mt-2 text-sm text-[#D1E5E6]/88 leading-relaxed">
                          {panel.narrative}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleLegendClue(panel.id)}
                        className={`w-full py-2.5 min-h-[42px] rounded-md text-xs font-medium border transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                          picked
                            ? 'bg-[#89DCE0]/20 border-[#89DCE0]/60 text-[#EBFBFB] animate-correct-pop'
                            : 'border-[#E6C782]/45 text-[#F0D99E] hover:bg-[#E6C782]/12'
                        }`}
                      >
                        {picked ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-[#89DCE0]" />
                            <span>已记录：{panel.clueKeyword}</span>
                          </>
                        ) : (
                          <span>{panel.cluePrompt}</span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-4 pt-6 border-t border-[#89DCE0]/18">
            <h3 className="font-display text-2xl font-semibold text-[#F4FAFA]">
              “史实还是传说”辨析挑战（全部答对授予「传说印记」）
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {CH1_FACT_OR_LEGEND.map((item) => {
                const userPick = c1.folAnswers[item.id];
                const right = userPick === item.answer;
                return (
                  <div
                    key={item.id}
                    className="rounded-sm border border-white/15 bg-[#102932]/88 p-5 flex flex-col justify-between gap-4"
                  >
                    <p className="font-display text-base leading-relaxed text-[#F2F9F9]">
                      “{item.statement}”
                    </p>

                    {!userPick ? (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleFolStamp(item.id, 'fact')}
                          className="flex-1 py-2.5 min-h-[42px] rounded-md border border-[#E6C782]/45 text-xs font-semibold text-[#F0D99E] hover:bg-[#E6C782] hover:text-[#0D2229] cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <Stamp className="w-3.5 h-3.5" />
                          <span>史实</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFolStamp(item.id, 'legend')}
                          className="flex-1 py-2.5 min-h-[42px] rounded-md border border-[#89DCE0]/50 text-xs font-semibold text-[#89DCE0] hover:bg-[#89DCE0] hover:text-[#0D2229] cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <Stamp className="w-3.5 h-3.5" />
                          <span>传说</span>
                        </button>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-white/12 space-y-2 text-xs leading-relaxed animate-chapter">
                        <p className={`font-semibold ${right ? 'text-[#89DCE0]' : 'text-[#F0B48C]'}`}>
                          {right ? '辨析准确' : '判断有误，请再核对'}
                        </p>
                        <p className="text-[#D1E5E6]/85">{item.explain}</p>
                        {!right && (
                          <button
                            type="button"
                            onClick={() => handleRetryFol(item.id)}
                            className="mt-1 px-3 py-1.5 border border-[#F0B48C]/60 text-[#F0B48C] hover:bg-[#F0B48C]/15 cursor-pointer"
                          >
                            重新辨析
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => goStage('level2')}
              className="px-5 py-3 min-h-[44px] rounded-md border border-white/22 text-sm text-[#EAF3F2] cursor-pointer hover:bg-white/10"
            >
              上一关
            </button>
            <button
              type="button"
              disabled={!allFolCorrect}
              onClick={() => goStage('level4')}
              className={`px-7 py-3 min-h-[44px] rounded-md text-sm font-semibold inline-flex items-center gap-2 ${
                allFolCorrect
                  ? 'bg-[#E6C782] text-[#0D2229] hover:bg-[#F0D69A] cursor-pointer'
                  : 'bg-white/10 text-white/40 cursor-not-allowed'
              }`}
            >
              <span>进入关卡四：调查员最终档案</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 4: Museum Exhibition Archive + Linked Global q1-1 */}
      {stage === 'level4' && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 animate-chapter space-y-12">
          <div className="border-b border-[#1E1B18]/18 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs tracking-[0.2em] text-[#8E6F3A] mb-2">
                关卡四 · 博物馆藏品陈列档案
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1E1B18]">
                调查员最终档案
              </h2>
              <p className="mt-2 text-sm text-[#1E1B18]/72 max-w-2xl">
                将本章线索按“历史 · 传说 · 科学”归档，完成正史核验题与最终判断，且集齐三枚子印记后即可启封《古梅山探索档案》。
              </p>
            </div>
            <div className="flex items-center gap-2">
              <SealEmblem chars="山脉" color="#2E6B5E" earned={c1.mountainSeal} size="sm" />
              <SealEmblem chars="历史" color="#B33A2E" earned={c1.historySeal} size="sm" />
              <SealEmblem chars="传说" color="#2D6D7D" earned={c1.legendSeal} size="sm" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CH1_ARCHIVE_PILLARS.map((pillar) => (
              <article
                key={pillar.type}
                className="bg-[#FBF8F2] border border-[#1E1B18]/16 p-6 sm:p-7 flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-center justify-between text-xs pb-3 border-b border-[#1E1B18]/10">
                    <span className="font-mono-tabular text-[#1E1B18]/50">{pillar.code}</span>
                    <span style={{ color: pillar.color }} className="font-semibold">
                      {pillar.type}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-bold text-[#1E1B18]">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm leading-[1.85] text-[#1E1B18]/82">{pillar.body}</p>
                </div>
                <p className="pt-3 border-t border-[#1E1B18]/10 text-xs text-[#1E1B18]/58">
                  {pillar.basis}
                </p>
              </article>
            ))}
          </div>

          {/* Wired Chapter 1 global quiz bank question (q1-1) */}
          {chapter1GlobalQuestions.length > 0 && (
            <section className="space-y-2">
              <p className="text-xs tracking-[0.14em] text-[#B33A2E]">
                史料复核 · 建县考证
              </p>
              {chapter1GlobalQuestions.map((q) => (
                <QuizBlock
                  key={q.id}
                  question={q}
                  audienceMode={progress.audienceMode}
                  answered={progress.answeredQuizzes[q.id]}
                  onAnswer={onAnswerQuiz}
                  variant="paper"
                  accentColor="#B33A2E"
                />
              ))}
            </section>
          )}

          {/* Final True/False Judgment Challenge */}
          <section className="space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[#1E1B18]">
              最终判断题（全部判断正确方可解锁）
            </h3>
            <div className="space-y-3">
              {CH1_FINAL_JUDGMENTS.map((j, idx) => {
                const picked = c1.fjAnswers[j.id];
                const isRight = picked === j.answer;
                return (
                  <div
                    key={j.id}
                    className="bg-[#FBF8F2] border border-[#1E1B18]/15 rounded-md p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <p className="font-display text-base font-semibold text-[#1E1B18]">
                        {idx + 1}. {j.statement}
                      </p>
                      {picked !== undefined && (
                        <div className="space-y-2">
                          <p
                            className={`text-xs leading-relaxed animate-chapter ${
                              isRight ? 'text-[#2E6B5E]' : 'text-[#B33A2E]'
                            }`}
                          >
                            {j.explain}
                          </p>
                          {!isRight && (
                            <button
                              type="button"
                              onClick={() => handleRetryFj(j.id)}
                              className="px-3 py-1 text-[11px] border border-[#B33A2E] text-[#B33A2E] hover:bg-[#B33A2E] hover:text-white cursor-pointer"
                            >
                              重新判断
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={picked !== undefined}
                        onClick={() => handleFinalJudgment(j.id, true)}
                        className={`px-5 py-2.5 min-h-[40px] rounded-sm border text-xs font-semibold cursor-pointer ${
                          picked === undefined
                            ? 'border-[#1E1B18]/22 hover:bg-[#2E6B5E] hover:text-white hover:border-[#2E6B5E]'
                            : picked === true
                            ? j.answer === true
                              ? 'bg-[#2E6B5E] text-white border-[#2E6B5E]'
                              : 'bg-[#B33A2E] text-white border-[#B33A2E]'
                            : 'opacity-40 border-[#1E1B18]/12'
                        }`}
                      >
                        正确
                      </button>
                      <button
                        type="button"
                        disabled={picked !== undefined}
                        onClick={() => handleFinalJudgment(j.id, false)}
                        className={`px-5 py-2.5 min-h-[40px] rounded-sm border text-xs font-semibold cursor-pointer ${
                          picked === undefined
                            ? 'border-[#1E1B18]/22 hover:bg-[#1E1B18] hover:text-white hover:border-[#1E1B18]'
                            : picked === false
                            ? j.answer === false
                              ? 'bg-[#2E6B5E] text-white border-[#2E6B5E]'
                              : 'bg-[#B33A2E] text-white border-[#B33A2E]'
                            : 'opacity-40 border-[#1E1B18]/12'
                        }`}
                      >
                        错误
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {!canUnlockArchive && allFjDone && (
            <p className="text-xs text-[#B33A2E]">
              提示：请确保前三关的山脉、历史、传说三枚子印记已全部点亮，并完成建县复核题与全部最终判断正确。
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => goStage('level3')}
              className="px-5 py-3 min-h-[44px] rounded-md border border-[#1E1B18]/22 text-sm cursor-pointer hover:bg-[#1E1B18]/5"
            >
              上一关
            </button>
            <button
              type="button"
              disabled={!canUnlockArchive}
              onClick={handleUnlockClearCard}
              className={`px-8 py-3.5 min-h-[48px] rounded-md text-sm font-semibold inline-flex items-center gap-2 ${
                canUnlockArchive
                  ? 'bg-[#B33A2E] text-[#FAF5EB] hover:bg-[#992F24] cursor-pointer'
                  : 'bg-[#1E1B18]/15 text-[#1E1B18]/45 cursor-not-allowed'
              }`}
            >
              <span>解锁《古梅山探索档案》</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <RealScenicConnection chapter={1} variant="paper" accentColor="#B33A2E" />
        </div>
      )}

      {/* STAGE 5: CLEAR CARD */}
      {stage === 'clear' && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-chapter space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 bg-[#FBF8F2] border-2 border-[#1E1B18]/20 p-6 sm:p-10 shadow-sm space-y-8">
              <div className="text-center pb-6 border-b border-[#1E1B18]/12">
                <p className="text-xs tracking-[0.2em] text-[#B33A2E] mb-2">
                  第一章通关收藏卡
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1E1B18]">
                  古梅山探索档案
                </h2>
              </div>

              <div className="grid grid-cols-3 gap-4 text-center py-4 bg-[#F2EADE]/70 border border-[#1E1B18]/10">
                <div>
                  <p className="text-[11px] text-[#1E1B18]/58">玩家昵称</p>
                  <p className="mt-1 font-display text-base font-bold text-[#1E1B18] truncate px-2">
                    {progress.explorerName || '寻龙调查员'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#1E1B18]/58">完成时间</p>
                  <p className="mt-1 font-mono-tabular text-xs sm:text-sm font-medium text-[#1E1B18]">
                    {c1.completedAt || new Date().toLocaleDateString('zh-CN')}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#1E1B18]/58">本章得分</p>
                  <p className="mt-1 font-mono-tabular text-lg font-bold text-[#B33A2E]">
                    {c1.chScore}
                  </p>
                </div>
              </div>

              <div className="text-center space-y-4">
                <p className="text-xs tracking-[0.16em] text-[#8E6F3A]">
                  已集齐三枚子印记
                </p>
                <div className="flex items-center justify-center gap-6 sm:gap-10">
                  {[
                    { chars: '山脉', name: '山脉印记', color: '#2E6B5E', earned: c1.mountainSeal },
                    { chars: '历史', name: '历史印记', color: '#B33A2E', earned: c1.historySeal },
                    { chars: '传说', name: '传说印记', color: '#2D6D7D', earned: c1.legendSeal },
                  ].map((s) => (
                    <div key={s.name} className="flex flex-col items-center gap-2">
                      <SealEmblem chars={s.chars} color={s.color} earned={s.earned} size="lg" animated />
                      <span className="text-xs font-medium text-[#1E1B18]">{s.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <blockquote className="pt-6 border-t border-[#B33A2E]/22 text-center font-display text-lg sm:text-xl font-medium text-[#1E1B18] leading-relaxed">
                “{CH1_CLOSING_QUOTE}”
              </blockquote>
            </div>

            <div className="lg:col-span-5 space-y-5">
              {cardUrl && (
                <div className="rounded-md overflow-hidden border border-[#1E1B18]/18 bg-white p-2">
                  <img
                    src={cardUrl}
                    alt="古梅山探索档案可分享图片"
                    className="w-full h-auto block"
                  />
                </div>
              )}

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleDownloadCard}
                  className="w-full py-3.5 min-h-[48px] rounded-md bg-[#B33A2E] text-[#FAF5EB] text-sm font-semibold hover:bg-[#992F24] cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>分享探索成果（下载高清收藏卡）</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareCopy}
                  className="w-full py-3 min-h-[44px] rounded-md border border-[#1E1B18]/25 text-[#1E1B18] text-sm font-medium hover:bg-[#1E1B18]/5 cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {copied ? <Check className="w-4 h-4 text-[#2E6B5E]" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? '已复制分享文案' : '复制分享文案'}</span>
                </button>
                <button
                  type="button"
                  onClick={onNextChapter}
                  className="w-full py-3.5 min-h-[48px] rounded-md bg-[#2E6B5E] text-[#FAF5EB] text-sm font-semibold hover:bg-[#24564B] cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <span>进入下一章：地下龙宫的形成</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRestartChapter}
                  className="w-full py-2.5 min-h-[40px] text-xs text-[#1E1B18]/65 hover:text-[#B33A2E] cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>重新挑战第一章</span>
                </button>
              </div>
            </div>
          </div>

          <RealScenicConnection chapter={1} variant="paper" accentColor="#B33A2E" />
        </div>
      )}
    </div>
  );
};
