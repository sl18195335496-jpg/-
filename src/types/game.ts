export type ChapterId = 1 | 2 | 3 | 4 | 5;

export type AppView =
  | 'home'
  | 'map'
  | 'chapter'
  | 'smart-lab'
  | 'archive'
  | 'dashboard';

export type AudienceMode = 'child' | 'youth';

export type SpiritTopicTab = 'meishan' | 'cave' | 'hint';

export type KnowledgeFactType =
  | '史实'
  | '地质科学'
  | '自然景观'
  | '文化民俗'
  | '民间传说';

export interface KnowledgeEntry {
  id: string;
  chapter: ChapterId | 0;
  title: string;
  factType: KnowledgeFactType;
  childExplanation: string;
  youthExplanation: string;
  source: string;
  keywords: string[];
  disclaimer?: string;
}

export interface QuizQuestion {
  id: string;
  chapter: ChapterId;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  childHint: string;
  source: string;
  points: number;
}

export interface ChapterMeta {
  id: ChapterId;
  numberLabel: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  archiveFileTitle: string;
  sealName: string;
  sealChars: string;
  themeLabel: string;
  paletteName: string;
  accentHex: string;
  sealColorHex: string;
  imageUrl: string;
  imageCaption: string;
  visitStage: '游前' | '游中' | '游后';
  summary: string;
  gameplaySummary: string;
  maxScore: number;
}

export type Ch1Stage = 'intro' | 'level1' | 'level2' | 'level3' | 'level4' | 'clear';

export interface Chapter1SavedState {
  stage: Ch1Stage;
  chScore: number;
  scoredKeys: string[];
  completedAt: string;
  activeClueId: string;
  visitedClues: string[];
  l1Choice: number | null;
  l1RetryUnlocked: boolean;
  mountainSeal: boolean;
  tlOrder: string[];
  l2Choice: number | null;
  l2RetryUnlocked: boolean;
  historySeal: boolean;
  collectedLegendClues: string[];
  folAnswers: Record<string, 'fact' | 'legend'>;
  legendSeal: boolean;
  fjAnswers: Record<string, boolean>;
}

export interface ScenicVisualSlot {
  id: string;
  title: string;
  category: string;
  /** 未来替换为梅山龙宫景区官方授权实拍图 URL（留空时自动回退至 conceptUrl） */
  authorizedRealUrl?: string;
  /** 暂时没有真实素材时展示的独立艺术概念示意图 */
  conceptUrl: string;
  alt: string;
  description: string;
  observationFocus: string;
  onSiteTip: string;
  sourceLabel: string;
}

export interface GameProgressState {
  explorerName: string;
  audienceMode: AudienceMode;
  score: number;
  collectedSeals: ChapterId[];
  completedChapterTasks: Record<ChapterId, string[]>;
  answeredQuizzes: Record<string, { selectedIndex: number; correct: boolean }>;
  collectedClues: string[];
  hiddenTasksFound: string[];
  discoveredHotspots: string[];
  ch5SoundResults: Record<string, { selectedIndex: number; correct: boolean }>;
  chapter1State: Chapter1SavedState;
  preTourTaskCardGenerated: boolean;
  preTourTaskCardSavedAt: string | null;
  visitedSafetyBrief: boolean;
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  lastVisitedChapter: ChapterId | null;
  updatedAt: string;
}

export interface DragonSpiritMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode: 'local' | 'gemini';
  audience: AudienceMode;
  grounded?: boolean;
  sources?: Array<{ title: string; source: string; factType: KnowledgeFactType }>;
  error?: string;
  timestamp: string;
}

export interface PreTourTaskItem {
  id: string;
  chapter: ChapterId;
  locationTip: string;
  taskTitle: string;
  safetyNote: string;
}

export interface HiddenMissionDef {
  id: string;
  chapter: ChapterId;
  sealChars: string;
  title: string;
  hint: string;
  description: string;
  points: number;
  color: string;
}

export interface RealScenicNote {
  chapter: ChapterId;
  heading: string;
  realLandscape: string;
  knowledgeFocus: string;
  observationTip: string;
  honestyNote: string;
}
