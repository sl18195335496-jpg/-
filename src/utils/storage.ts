import type { AudienceMode, Chapter1SavedState, ChapterId, GameProgressState } from '../types/game';

const STORAGE_KEY = 'meishan_xunlongji_progress_v1';

export function createInitialChapter1State(): Chapter1SavedState {
  return {
    stage: 'intro',
    chScore: 0,
    scoredKeys: [],
    completedAt: '',
    activeClueId: 'clue-xuefeng',
    visitedClues: ['clue-xuefeng'],
    l1Choice: null,
    l1RetryUnlocked: false,
    mountainSeal: false,
    tlOrder: ['tl-3', 'tl-1', 'tl-4', 'tl-2'],
    l2Choice: null,
    l2RetryUnlocked: false,
    historySeal: false,
    collectedLegendClues: [],
    folAnswers: {},
    legendSeal: false,
    fjAnswers: {},
  };
}

export function createInitialProgress(): GameProgressState {
  return {
    explorerName: '寻龙调查员',
    audienceMode: 'youth',
    score: 0,
    collectedSeals: [],
    completedChapterTasks: {
      1: [],
      2: [],
      3: [],
      4: [],
      5: [],
    },
    answeredQuizzes: {},
    collectedClues: [],
    hiddenTasksFound: [],
    discoveredHotspots: [],
    ch5SoundResults: {},
    chapter1State: createInitialChapter1State(),
    preTourTaskCardGenerated: false,
    preTourTaskCardSavedAt: null,
    visitedSafetyBrief: false,
    sfxEnabled: true,
    bgmEnabled: false,
    lastVisitedChapter: null,
    updatedAt: new Date().toISOString(),
  };
}

export function loadGameProgress(): GameProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<GameProgressState>;
    const initial = createInitialProgress();
    return {
      ...initial,
      ...parsed,
      completedChapterTasks: {
        ...initial.completedChapterTasks,
        ...(parsed.completedChapterTasks || {}),
      },
      answeredQuizzes: parsed.answeredQuizzes || {},
      collectedSeals: Array.isArray(parsed.collectedSeals) ? parsed.collectedSeals : [],
      collectedClues: Array.isArray(parsed.collectedClues) ? parsed.collectedClues : [],
      hiddenTasksFound: Array.isArray(parsed.hiddenTasksFound) ? parsed.hiddenTasksFound : [],
      discoveredHotspots: Array.isArray(parsed.discoveredHotspots) ? parsed.discoveredHotspots : [],
      ch5SoundResults: parsed.ch5SoundResults || {},
      chapter1State: {
        ...createInitialChapter1State(),
        ...(parsed.chapter1State || {}),
      },
      preTourTaskCardSavedAt: parsed.preTourTaskCardSavedAt || null,
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
      bgmEnabled: typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : false,
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveGameProgress(state: GameProgressState): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...state, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function resetGameProgress(): GameProgressState {
  const fresh = createInitialProgress();
  saveGameProgress(fresh);
  return fresh;
}

export function getExplorerRank(sealsCount: number, score: number, hiddenCount = 0): string {
  if (sealsCount >= 5 && hiddenCount >= 3) return '秘境全知 · 寻龙典藏使';
  if (sealsCount >= 5) return '秘卷守护者 · 梅山寻龙使';
  if (sealsCount >= 4) return '资深岩溶考证官';
  if (sealsCount >= 3) return '暗河溯源行者';
  if (sealsCount >= 2) return '地质识迹探员';
  if (sealsCount >= 1 || score >= 60) return '古梅山启程调查员';
  return '初入龙宫见习员';
}

export function addTaskAndPoints(
  prev: GameProgressState,
  chapter: ChapterId,
  taskId: string,
  points: number,
  clueLabel?: string
): GameProgressState {
  const existing = prev.completedChapterTasks[chapter] || [];
  if (existing.includes(taskId)) {
    return prev;
  }
  const nextClues =
    clueLabel && !prev.collectedClues.includes(clueLabel)
      ? [...prev.collectedClues, clueLabel]
      : prev.collectedClues;
  return {
    ...prev,
    score: prev.score + points,
    completedChapterTasks: {
      ...prev.completedChapterTasks,
      [chapter]: [...existing, taskId],
    },
    collectedClues: nextClues,
    updatedAt: new Date().toISOString(),
  };
}

export function updateAudience(
  prev: GameProgressState,
  mode: AudienceMode
): GameProgressState {
  return { ...prev, audienceMode: mode, updatedAt: new Date().toISOString() };
}
