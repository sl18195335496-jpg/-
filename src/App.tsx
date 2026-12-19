import React, { useEffect, useState } from 'react';
import { AiDragonSpiritDrawer } from './components/AiDragonSpiritDrawer';
import { ArchiveAndPosterView } from './components/ArchiveAndPosterView';
import { ChapterMapView } from './components/ChapterMapView';
import { Chapter1AncientMeishan } from './components/chapters/Chapter1AncientMeishan';
import { Chapter2KarstGeology } from './components/chapters/Chapter2KarstGeology';
import { Chapter3UndergroundRiver } from './components/chapters/Chapter3UndergroundRiver';
import { Chapter4StoneWonders } from './components/chapters/Chapter4StoneWonders';
import { Chapter5MeishanCulture } from './components/chapters/Chapter5MeishanCulture';
import { HomeHero } from './components/HomeHero';
import { OperationsDashboard } from './components/OperationsDashboard';
import { SmartTechLab } from './components/SmartTechLab';
import { TopBar } from './components/TopBar';
import { CHAPTERS } from './data/chapters';
import type {
  AppView,
  AudienceMode,
  Chapter1SavedState,
  ChapterId,
  GameProgressState,
  QuizQuestion,
} from './types/game';
import { playSfx, setAmbientBgm } from './utils/audioSynth';
import {
  addTaskAndPoints,
  createInitialProgress,
  loadGameProgress,
  resetGameProgress,
  saveGameProgress,
  updateAudience,
} from './utils/storage';

export function App() {
  const [view, setView] = useState<AppView>('home');
  const [activeChapterId, setActiveChapterId] = useState<ChapterId | null>(null);
  const [smartLabTab, setSmartLabTab] = useState<'ar' | 'vr' | 'journey' | 'gallery'>('ar');
  const [spiritOpen, setSpiritOpen] = useState(false);
  const [spiritPrompt, setSpiritPrompt] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [progress, setProgress] = useState<GameProgressState>(() =>
    typeof window !== 'undefined' ? loadGameProgress() : createInitialProgress()
  );

  useEffect(() => {
    saveGameProgress(progress);
  }, [progress]);

  useEffect(() => {
    return () => {
      setAmbientBgm(false);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2800);
  };

  const navigate = (nextView: AppView) => {
    setView(nextView);
    if (nextView !== 'chapter') {
      setActiveChapterId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const enterChapter = (id: ChapterId) => {
    setActiveChapterId(id);
    setView('chapter');
    setProgress((prev) => ({ ...prev, lastVisitedChapter: id }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSetAudience = (mode: AudienceMode) => {
    setProgress((prev) => updateAudience(prev, mode));
    showToast(mode === 'child' ? '已切换至亲子儿童版讲解' : '已切换至青年探索版讲解');
  };

  const handleToggleSfx = () => {
    setProgress((prev) => {
      const next = !prev.sfxEnabled;
      if (next) {
        playSfx('clue', true);
      }
      showToast(next ? '已开启交互音效' : '已关闭交互音效');
      return { ...prev, sfxEnabled: next };
    });
  };

  const handleToggleBgm = () => {
    setProgress((prev) => {
      const next = !prev.bgmEnabled;
      setAmbientBgm(next);
      showToast(next ? '已开启洞穴五声氛围音' : '已关闭背景氛围音');
      return { ...prev, bgmEnabled: next };
    });
  };

  const handleCompleteTask = (
    chapter: ChapterId,
    taskId: string,
    points: number,
    clue?: string
  ) => {
    setProgress((prev) => {
      if ((prev.completedChapterTasks[chapter] || []).includes(taskId)) {
        return prev;
      }
      playSfx('clue', prev.sfxEnabled);
      showToast(`达成探索任务 · +${points} 积分`);
      return addTaskAndPoints(prev, chapter, taskId, points, clue);
    });
  };

  const handleFindHiddenMission = (
    missionId: string,
    points: number,
    label: string
  ) => {
    setProgress((prev) => {
      if (prev.hiddenTasksFound.includes(missionId)) {
        return prev;
      }
      playSfx('hidden', prev.sfxEnabled);
      showToast(`发现隐藏线索「${label}」· +${points} 积分`);
      const nextClues = prev.collectedClues.includes(label)
        ? prev.collectedClues
        : [...prev.collectedClues, label];
      return {
        ...prev,
        score: prev.score + points,
        hiddenTasksFound: [...prev.hiddenTasksFound, missionId],
        collectedClues: nextClues,
      };
    });
  };

  const handleAnswerQuiz = (q: QuizQuestion, selectedIndex: number) => {
    setProgress((prev) => {
      if (prev.answeredQuizzes[q.id]) return prev;
      const correct = selectedIndex === q.correctIndex;
      playSfx(correct ? 'correct' : 'wrong', prev.sfxEnabled);
      const nextScore = prev.score + (correct ? q.points : 10);
      const nextClues =
        correct && !prev.collectedClues.includes(q.question.slice(0, 18) + '…')
          ? [...prev.collectedClues, `${q.source}相关知识点`]
          : prev.collectedClues;
      showToast(correct ? `回答正确 · +${q.points} 积分` : '已查看解析 · +10 探索参与分');
      return {
        ...prev,
        score: nextScore,
        answeredQuizzes: {
          ...prev.answeredQuizzes,
          [q.id]: { selectedIndex, correct },
        },
        collectedClues: Array.from(new Set(nextClues)),
      };
    });
  };

  const handleCollectSeal = (chapter: ChapterId) => {
    const chMeta = CHAPTERS.find((c) => c.id === chapter);
    setProgress((prev) => {
      if (prev.collectedSeals.includes(chapter)) return prev;
      playSfx('seal', prev.sfxEnabled);
      const nextSeals = [...prev.collectedSeals, chapter].sort();
      showToast(
        nextSeals.length >= 5
          ? `集齐五枚印记！已解锁《龙宫秘卷》！`
          : `已加盖「${chMeta?.sealName || '探索印记'}」· +50 积分`
      );
      return {
        ...prev,
        score: prev.score + 50,
        collectedSeals: nextSeals,
      };
    });
  };

  const handleUpdateChapter1 = (
    updater: (prev: Chapter1SavedState) => Chapter1SavedState
  ) => {
    setProgress((prev) => ({
      ...prev,
      chapter1State: updater(prev.chapter1State),
    }));
  };

  const handleRecordSoundResult = (
    soundId: string,
    selectedIndex: number,
    correct: boolean,
    points: number
  ) => {
    setProgress((prev) => {
      if (prev.ch5SoundResults[soundId]) return prev;
      playSfx(correct ? 'correct' : 'wrong', prev.sfxEnabled);
      showToast(correct ? `辨识正确 · +${points} 积分` : '已查看声音说明 · 本题不加分');
      const nextSoundResults = {
        ...prev.ch5SoundResults,
        [soundId]: { selectedIndex, correct },
      };
      const earnedScore = correct ? prev.score + points : prev.score;
      const doneAll = Object.keys(nextSoundResults).length >= 3;
      const nextTasks = doneAll
        ? Array.from(new Set([...(prev.completedChapterTasks[5] || []), 'ch5-sound']))
        : prev.completedChapterTasks[5] || [];
      return {
        ...prev,
        score: earnedScore,
        ch5SoundResults: nextSoundResults,
        completedChapterTasks: {
          ...prev.completedChapterTasks,
          5: nextTasks,
        },
      };
    });
  };

  const handleOpenSpirit = (prompt?: string) => {
    setSpiritPrompt(prompt || null);
    setSpiritOpen(true);
  };

  const openSmartLab = (tab: 'ar' | 'vr' | 'journey' | 'gallery' = 'ar') => {
    setSmartLabTab(tab);
    navigate('smart-lab');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        currentView={view}
        activeChapterId={activeChapterId}
        sfxEnabled={progress.sfxEnabled}
        bgmEnabled={progress.bgmEnabled}
        onToggleSfx={handleToggleSfx}
        onToggleBgm={handleToggleBgm}
        onNavigate={navigate}
        onOpenSpirit={() => handleOpenSpirit()}
      />

      <main className="flex-1">
        {view === 'home' && (
          <HomeHero
            progress={progress}
            onStartExplore={() => navigate('map')}
            onEnterChapter={enterChapter}
            onSetAudience={handleSetAudience}
            onOpenSmartLab={() => openSmartLab('journey')}
            onOpenArchive={() => navigate('archive')}
          />
        )}

        {view === 'map' && (
          <ChapterMapView
            progress={progress}
            onEnterChapter={enterChapter}
            onOpenArchive={() => navigate('archive')}
            onOpenSmartLab={() => openSmartLab('ar')}
          />
        )}

        {view === 'chapter' && activeChapterId === 1 && (
          <Chapter1AncientMeishan
            progress={progress}
            onCompleteTask={handleCompleteTask}
            onAnswerQuiz={handleAnswerQuiz}
            onCollectSeal={handleCollectSeal}
            onFindHidden={handleFindHiddenMission}
            onUpdateChapter1={handleUpdateChapter1}
            onUpdateName={(name) =>
              setProgress((prev) => ({ ...prev, explorerName: name }))
            }
            onBackToMap={() => navigate('map')}
            onNextChapter={() => enterChapter(2)}
          />
        )}

        {view === 'chapter' && activeChapterId === 2 && (
          <Chapter2KarstGeology
            progress={progress}
            onCompleteTask={handleCompleteTask}
            onAnswerQuiz={handleAnswerQuiz}
            onCollectSeal={handleCollectSeal}
            onBackToMap={() => navigate('map')}
            onNextChapter={() => enterChapter(3)}
          />
        )}

        {view === 'chapter' && activeChapterId === 3 && (
          <Chapter3UndergroundRiver
            progress={progress}
            onCompleteTask={handleCompleteTask}
            onAnswerQuiz={handleAnswerQuiz}
            onCollectSeal={handleCollectSeal}
            onOpenVrDemo={() => openSmartLab('vr')}
            onBackToMap={() => navigate('map')}
            onNextChapter={() => enterChapter(4)}
          />
        )}

        {view === 'chapter' && activeChapterId === 4 && (
          <Chapter4StoneWonders
            progress={progress}
            onCompleteTask={handleCompleteTask}
            onAnswerQuiz={handleAnswerQuiz}
            onCollectSeal={handleCollectSeal}
            onFindHidden={handleFindHiddenMission}
            onOpenArDemo={() => openSmartLab('ar')}
            onBackToMap={() => navigate('map')}
            onNextChapter={() => enterChapter(5)}
          />
        )}

        {view === 'chapter' && activeChapterId === 5 && (
          <Chapter5MeishanCulture
            progress={progress}
            onCompleteTask={handleCompleteTask}
            onRecordSoundResult={handleRecordSoundResult}
            onAnswerQuiz={handleAnswerQuiz}
            onCollectSeal={handleCollectSeal}
            onFindHidden={handleFindHiddenMission}
            onAskSpirit={handleOpenSpirit}
            onBackToMap={() => navigate('map')}
            onGoToArchive={() => navigate('archive')}
          />
        )}

        {view === 'smart-lab' && (
          <SmartTechLab
            key={smartLabTab}
            initialTab={smartLabTab}
            progress={progress}
            onGenerateTaskCard={() => {
              const now = new Date();
              const pad = (n: number) => String(n).padStart(2, '0');
              const savedAt = `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(
                now.getDate()
              )} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
              playSfx('clue', progress.sfxEnabled);
              setProgress((prev) => ({
                ...prev,
                preTourTaskCardGenerated: true,
                preTourTaskCardSavedAt: savedAt,
              }));
              showToast('个人游前探索任务卡已生成并保存至探秘护照');
            }}
            onOpenSpirit={handleOpenSpirit}
            onOpenArchive={() => navigate('archive')}
          />
        )}

        {view === 'archive' && (
          <ArchiveAndPosterView
            progress={progress}
            onUpdateName={(name) =>
              setProgress((prev) => ({ ...prev, explorerName: name }))
            }
            onEnterChapter={enterChapter}
            onResetProgress={() => {
              setAmbientBgm(false);
              const fresh = resetGameProgress();
              setProgress(fresh);
              showToast('已重置全部探索进度');
            }}
          />
        )}

        {view === 'dashboard' && (
          <OperationsDashboard
            onPreviewChapter={enterChapter}
            onBackToVisitorHome={() => navigate('home')}
          />
        )}
      </main>

      <AiDragonSpiritDrawer
        open={spiritOpen}
        audienceMode={progress.audienceMode}
        activeChapterId={activeChapterId}
        initialPrompt={spiritPrompt}
        onChangeAudience={handleSetAudience}
        onClose={() => setSpiritOpen(false)}
        onClearInitialPrompt={() => setSpiritPrompt(null)}
      />

      {/* Quiet unobtrusive toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-md bg-[#0B222C]/96 border border-[#C8A15A]/45 text-xs font-medium text-[#FBF6EA] shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
