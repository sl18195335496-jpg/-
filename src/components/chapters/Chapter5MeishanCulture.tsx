import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Headphones,
  MessageSquareText,
  Volume2,
  XCircle,
} from 'lucide-react';
import { GENERATED_ASSETS } from '../../data/assets';
import {
  CHAPTER_5_CULTURE_CARDS,
  CHAPTERS,
  QUIZ_QUESTIONS,
  SOUND_CHALLENGE_ITEMS,
} from '../../data/chapters';
import type { ChapterId, GameProgressState, QuizQuestion } from '../../types/game';
import { playCultureSound } from '../../utils/audioSynth';
import { QuizBlock } from '../QuizBlock';
import { RealScenicConnection } from '../RealScenicConnection';
import { SafeImage } from '../SafeImage';
import { SealEmblem } from '../SealEmblem';

interface Chapter5Props {
  progress: GameProgressState;
  onCompleteTask: (chapter: ChapterId, taskId: string, points: number, clue?: string) => void;
  onRecordSoundResult: (soundId: string, selectedIndex: number, correct: boolean, points: number) => void;
  onAnswerQuiz: (q: QuizQuestion, selectedIndex: number) => void;
  onCollectSeal: (chapter: ChapterId) => void;
  onFindHidden?: (missionId: string, points: number, label: string) => void;
  onAskSpirit: (presetQuestion?: string) => void;
  onBackToMap: () => void;
  onGoToArchive: () => void;
}

const SOUND_ARCHIVE_META = [
  {
    id: 'snd-drum',
    title: '梅山铜鼓节拍',
    currentSource: 'Web Audio 实时合成示意音效',
    futureSlot: '待替换：景区授权非遗铜鼓实录音频 (.mp3/.ogg)',
  },
  {
    id: 'snd-shange',
    title: '新化山歌五声韵律',
    currentSource: 'Web Audio 实时合成示意音效',
    futureSlot: '待替换：省级非遗新化山歌授权原声片段',
  },
  {
    id: 'snd-nuo',
    title: '梅山傩仪锣鼓',
    currentSource: 'Web Audio 实时合成示意音效',
    futureSlot: '待替换：梅山傩戏现场锣鼓授权录音',
  },
];

export const Chapter5MeishanCulture: React.FC<Chapter5Props> = ({
  progress,
  onCompleteTask,
  onRecordSoundResult,
  onAnswerQuiz,
  onCollectSeal,
  onFindHidden,
  onAskSpirit,
  onBackToMap,
  onGoToArchive,
}) => {
  const meta = CHAPTERS[4];
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [openedCards, setOpenedCards] = useState<string[]>([CHAPTER_5_CULTURE_CARDS[0].id]);

  const chapterQuestions = useMemo(
    () => QUIZ_QUESTIONS.filter((q) => q.chapter === 5),
    []
  );

  const earnedSeal = progress.collectedSeals.includes(5);
  const doneTasks = progress.completedChapterTasks[5] || [];
  const soundResults = progress.ch5SoundResults || {};

  const handlePlay = (id: string) => {
    setPlayingId(id);
    playCultureSound(id);
    window.setTimeout(() => setPlayingId((curr) => (curr === id ? null : curr)), 2600);
  };

  const handleSoundPick = (soundId: string, optionIdx: number, correctIndex: number) => {
    if (soundResults[soundId] !== undefined) return;
    const isCorrect = optionIdx === correctIndex;
    onRecordSoundResult(soundId, optionIdx, isCorrect, isCorrect ? 25 : 0);
  };

  const handleOpenCard = (id: string) => {
    const next = openedCards.includes(id) ? openedCards : [...openedCards, id];
    setOpenedCards(next);
    if (next.length >= 4) {
      onCompleteTask(5, 'ch5-cards', 50, '张五郎与梅山非遗文化线索');
    }
  };

  const soundAnsweredCount = SOUND_CHALLENGE_ITEMS.filter(
    (item) => soundResults[item.id] !== undefined
  ).length;
  const soundCorrectCount = SOUND_CHALLENGE_ITEMS.filter(
    (item) => soundResults[item.id]?.correct
  ).length;
  const soundDone = soundAnsweredCount === SOUND_CHALLENGE_ITEMS.length;
  const cardsDone = openedCards.length >= 4 || doneTasks.includes('ch5-cards');
  const quizDone = chapterQuestions.every((q) => Boolean(progress.answeredQuizzes[q.id]));
  const readyForSeal = soundDone && cardsDone && quizDone;
  const keywordFound = progress.hiddenTasksFound.includes('hm-keyword');

  return (
    <div className="bg-meishan-ochre text-[#F4ECE0] min-h-[calc(100vh-56px)] pb-24 md:pb-20 animate-chapter">
      {/* Header with subtle bronze-drum concentric motif */}
      <header className="relative overflow-hidden border-b border-[#C59348]/24">
        <svg
          viewBox="0 0 260 260"
          className="hidden sm:block absolute -right-12 -top-12 w-72 h-72 text-[#C59348]/[0.12] pointer-events-none"
          aria-hidden="true"
        >
          <circle cx="130" cy="130" r="118" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="130" cy="130" r="98" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="4 4" />
          <circle cx="130" cy="130" r="76" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="130" cy="130" r="52" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 5" />
          <circle cx="130" cy="130" r="24" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>

        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-12">
          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex items-center gap-1.5 text-xs text-[#F4ECE0]/65 hover:text-[#C59348] cursor-pointer mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回《梅山寻龙图》</span>
          </button>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs tracking-[0.22em] text-[#C59348] mb-2">
                {meta.numberLabel} · 古铜纹样 · 梅山非遗
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#FBF4E8]">
                {meta.title}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#E2D1BD]/80 max-w-2xl leading-[1.85]">
                以耳听铜鼓、山歌与傩仪节拍（按实际正确答案判分），在人文条目里留心寻觅古梅山独特意象。
              </p>
            </div>
            <SealEmblem chars={meta.sealChars} color={meta.sealColorHex} earned={earnedSeal} size="md" animated />
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-16">
        {/* Visual Plate + Acoustic Challenge (strictly scored per correct answer!) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <div className="border border-[#C59348]/28 bg-[#180C0A] p-2.5">
              <SafeImage
                src={GENERATED_ASSETS.ch5MeishanHeritage.url}
                alt={GENERATED_ASSETS.ch5MeishanHeritage.alt}
                caption={GENERATED_ASSETS.ch5MeishanHeritage.caption}
                imgClassName="w-full h-64 sm:h-80 object-cover"
                captionClassName="text-[11px] text-[#E2D1BD]/55 mt-2"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-2 pb-3 border-b border-[#C59348]/20">
              <div>
                <p className="text-xs text-[#C59348] mb-1">
                  声音辨识 · 每答对 1 段 +25 分（答错不扣已有分、不虚给分）
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#FBF4E8]">
                  梅山三段声景韵律
                </h2>
              </div>
              <span className="font-mono-tabular text-xs text-[#E2D1BD]/70">
                答对 {soundCorrectCount} / {SOUND_CHALLENGE_ITEMS.length} · 本项得分{' '}
                {soundCorrectCount * 25}
              </span>
            </div>

            <div className="divide-y divide-[#C59348]/16">
              {SOUND_CHALLENGE_ITEMS.map((item) => {
                const res = soundResults[item.id];
                const picked = res?.selectedIndex;
                const isCorrect = res?.correct;
                return (
                  <div key={item.id} className="py-5 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-display text-lg font-semibold text-[#FBF4E8]">
                        {item.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePlay(item.id)}
                        className={`px-4 py-2 min-h-[38px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          playingId === item.id
                            ? 'bg-[#C59348] text-[#211310]'
                            : 'border border-[#C59348]/55 text-[#F4E1BF] hover:bg-[#C59348]/16'
                        }`}
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>{playingId === item.id ? '播放中…' : '试听（合成示意）'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {item.options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={res !== undefined}
                          onClick={() => handleSoundPick(item.id, idx, item.correctIndex)}
                          className={`px-3 py-2.5 min-h-[40px] border text-xs transition-colors cursor-pointer ${
                            res === undefined
                              ? 'border-white/16 hover:border-[#C59348]/65 text-[#F4ECE0]/85'
                              : idx === item.correctIndex
                              ? 'border-[#C59348] bg-[#C59348]/22 text-[#FFF7E6] font-semibold'
                              : picked === idx
                              ? 'border-[#D96B5E] bg-[#D96B5E]/18 text-[#FFDAD4]'
                              : 'border-white/10 opacity-45'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    {res !== undefined && (
                      <p className="text-xs text-[#E2D1BD]/85 leading-relaxed inline-flex items-start gap-1.5">
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#C59348] shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-[#D96B5E] shrink-0 mt-0.5" />
                        )}
                        <span>
                          {isCorrect ? '辨识准确（+25分）。' : `未答对（+0分），正确答案：「${item.label}」。`}
                          {item.description}
                        </span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* New: Honest Meishan Sound Archive Slot Table */}
        <section className="space-y-4 pt-6 border-t border-[#C59348]/18">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-[#FBF4E8] inline-flex items-center gap-2">
              <Headphones className="w-4 h-4 text-[#C59348]" />
              <span>梅山文化声音档案（音源状态透明声明）</span>
            </h2>
            <span className="text-[11px] text-[#E2D1BD]/55">
              当前全部使用浏览器实时合成示意音，非现场实录
            </span>
          </div>
          <div className="divide-y divide-[#C59348]/12 border-t border-b border-[#C59348]/12 text-xs">
            {SOUND_ARCHIVE_META.map((s) => (
              <div
                key={s.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <span className="font-medium text-[#FBF4E8]">{s.title}</span>
                <span className="text-[#C59348]">{s.currentSource}</span>
                <span className="text-[#E2D1BD]/58">{s.futureSlot}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Cultural Archive List with naturally embedded hidden keyword */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2 pb-3 border-b border-[#C59348]/20">
            <div>
              <p className="text-xs text-[#C59348] mb-1">
                文化线索收集 · 已展阅 {openedCards.length} / {CHAPTER_5_CULTURE_CARDS.length}
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#FBF4E8]">
                古梅山人文条目
              </h2>
            </div>
            <span className="text-xs text-[#E2D1BD]/62">
              {cardsDone ? '已收录 (+50分)' : '展阅 4 条及以上即可达成'}
            </span>
          </div>

          <div className="divide-y divide-[#C59348]/14 border-b border-[#C59348]/14">
            {CHAPTER_5_CULTURE_CARDS.map((card, i) => {
              const opened = openedCards.includes(card.id);
              const isZhang = card.title.includes('张五郎');
              return (
                <div key={card.id} className="py-6">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    <button
                      type="button"
                      onClick={() => handleOpenCard(card.id)}
                      className="md:col-span-4 flex items-start gap-4 text-left cursor-pointer group"
                    >
                      <span className="font-mono-tabular text-xs text-[#C59348]/75 pt-1">
                        0{i + 1}
                      </span>
                      <div>
                        <p className="text-xs text-[#C59348]">{card.tag}</p>
                        <h3 className="mt-0.5 font-display text-xl font-semibold text-[#FBF4E8] group-hover:text-[#E2B770] transition-colors">
                          {card.title}
                        </h3>
                      </div>
                    </button>

                    <div className="md:col-span-7 text-sm text-[#E2D1BD]/84 leading-[1.85] pl-7 md:pl-0">
                      {opened ? (
                        isZhang ? (
                          <p>
                            传统造像中极具辨识度的
                            <button
                              type="button"
                              onClick={() =>
                                onFindHidden?.('hm-keyword', 40, '非遗条目关键词：倒立')
                              }
                              className={`mx-1 border-b transition-colors cursor-pointer ${
                                keywordFound
                                  ? 'border-[#C59348] text-[#FFE5A8] font-semibold'
                                  : 'border-dashed border-[#C59348]/70 text-[#FBF4E8] hover:text-[#FFE5A8]'
                              }`}
                              title={keywordFound ? '已收录关键词意象' : '轻触探究此造型特征'}
                            >
                              “倒立”
                            </button>
                            造型常被视为古梅山狩猎、山林与行旅的守护意象。{card.detail}
                            {keywordFound && (
                              <span className="ml-2 text-xs text-[#C59348]">（古韵秘印已录）</span>
                            )}
                          </p>
                        ) : (
                          <p>{card.detail}</p>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenCard(card.id)}
                          className="text-left hover:text-[#FBF4E8] cursor-pointer"
                        >
                          {card.summary}
                        </button>
                      )}
                      <p className="text-[11px] text-[#E2D1BD]/50 mt-2">
                        {opened ? `来源：${card.source}` : '点击标题或摘要展开考证说明'}
                      </p>
                    </div>

                    <div className="md:col-span-1 flex md:justify-end pt-1">
                      {opened && <CheckCircle2 className="w-4 h-4 text-[#C59348]" />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quiz + Spirit Prompt */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7">
            {chapterQuestions.map((q) => (
              <QuizBlock
                key={q.id}
                question={q}
                audienceMode={progress.audienceMode}
                answered={progress.answeredQuizzes[q.id]}
                onAnswer={onAnswerQuiz}
                variant="dark"
                accentColor="#C59348"
              />
            ))}
          </div>

          <div className="lg:col-span-5 pt-7 border-t border-[#C59348]/22 space-y-5">
            <div>
              <p className="text-xs text-[#C59348] mb-1">延伸提问 · AI 龙灵</p>
              <h3 className="font-display text-xl font-semibold text-[#FBF4E8]">
                继续追问梅山人文
              </h3>
            </div>
            <div className="space-y-2.5">
              {[
                '为什么传统造像里的张五郎是倒立的？',
                '梅山傩戏和新化山歌是什么关系？',
                '梅山龙宫门票现在多少钱？',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onAskSpirit(prompt)}
                  className="w-full text-left py-2.5 border-b border-white/12 text-xs text-[#F4ECE0]/82 hover:text-[#E2B770] hover:border-[#C59348]/50 transition-colors cursor-pointer"
                >
                  “{prompt}”
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onAskSpirit()}
              className="px-5 py-2.5 min-h-[42px] bg-[#C59348] text-[#211310] text-xs font-semibold hover:bg-[#D4A45B] cursor-pointer inline-flex items-center gap-1.5"
            >
              <MessageSquareText className="w-4 h-4" />
              <span>唤醒 AI 龙灵</span>
            </button>
          </div>
        </section>

        <RealScenicConnection chapter={5} variant="dark" accentColor="#C59348" />

        {/* Seal footer */}
        <section className="pt-8 border-t border-[#C59348]/24 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <SealEmblem chars={meta.sealChars} color={meta.sealColorHex} earned={earnedSeal} size="lg" animated />
            <div>
              <h3 className="font-display text-2xl font-bold text-[#FBF4E8]">
                {earnedSeal ? '已获终章“非遗印”' : '加盖终章“非遗印”'}
              </h3>
              <p className="mt-1 text-sm text-[#E2D1BD]/80">
                {earnedSeal
                  ? '前往我的梅山探秘护照查看五枚主印记、任务卡与专属海报。'
                  : '完成声音辨识、4 条文化线索及问答即可解锁。'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!earnedSeal && (
              <button
                type="button"
                disabled={!readyForSeal}
                onClick={() => onCollectSeal(5)}
                className={`px-6 py-3 min-h-[44px] text-sm font-semibold whitespace-nowrap ${
                  readyForSeal
                    ? 'bg-[#C59348] text-[#211310] hover:bg-[#D4A45B] cursor-pointer'
                    : 'bg-white/10 text-white/40 cursor-not-allowed'
                }`}
              >
                领取非遗印
              </button>
            )}
            <button
              type="button"
              onClick={onGoToArchive}
              className="px-5 py-3 min-h-[44px] border border-[#C59348]/55 text-sm text-[#FBF4E8] hover:bg-[#C59348]/14 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>前往探秘护照</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
