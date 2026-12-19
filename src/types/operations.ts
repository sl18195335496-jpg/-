import type { ChapterId } from './game';

export type OpsTimeRange = '7d' | '30d' | '90d' | 'holiday';

export interface OpsKpiSummary {
  totalVisits: number;
  visitsDeltaPct: number;
  activePlayers: number;
  playersDeltaPct: number;
  taskCardsGenerated: number;
  taskCardsDeltaPct: number;
  totalChapterCompletions: number;
  completionsDeltaPct: number;
  participationRatePct: number;
  avgChaptersPerPlayer: number;
}

export interface OpsDailyPoint {
  date: string;
  visits: number;
  players: number;
  completions: number;
  taskCards: number;
}

export interface OpsChapterMetric {
  chapterId: ChapterId;
  shortName: string;
  title: string;
  sealName: string;
  visits: number;
  completions: number;
  completionRatePct: number;
  exitRatePct: number;
  avgScore: number;
  maxScore: number;
  avgDurationMin: number;
  topDropPoint: string;
  learnedTakeaway: string;
  interestKeywords: string[];
  improvementSuggestion: string;
}

export interface OpsAudienceSplit {
  mode: 'child' | 'youth';
  label: string;
  count: number;
  percentage: number;
  avgDurationMin: number;
  preferredInteraction: string;
  insight: string;
  suggestion: string;
}

export interface OpsInteractionPreference {
  id: 'quiz' | 'puzzle' | 'hidden' | 'ai';
  label: string;
  sessions: number;
  percentage: number;
  completionRatePct: number;
  insight: string;
  suggestion: string;
}

export interface OpsAiTopicMetric {
  id: string;
  topic: string;
  category: '地质科学' | '历史脉络' | '游览服务' | '民间传说' | '文化非遗';
  count: number;
  percentage: number;
  trendDeltaPct: number;
  sampleQuestions: string[];
  recommendedAction: string;
}

export interface OpsJourneyFunnelStage {
  id: string;
  phase: '游前' | '游中' | '游后';
  label: string;
  users: number;
  conversionFromPrevPct: number;
  conversionFromTopPct: number;
  description: string;
  insight: string;
  improvementAction: string;
}

export interface OpsExecutiveSummary {
  playedSummary: string;
  learnedSummary: string;
  interestSummary: string;
  priorityAction: string;
}

/**
 * 景区运营驾驶舱统一数据结构（后续接入真实后端数据库时沿用同一 DTO 契约）
 */
export interface OpsDashboardPayload {
  schemaVersion: '1.0';
  dataSource: 'mock' | 'api';
  range: OpsTimeRange;
  rangeLabel: string;
  generatedAt: string;
  disclaimer: string;
  kpis: OpsKpiSummary;
  executiveSummary: OpsExecutiveSummary;
  dailyTrend: OpsDailyPoint[];
  chapters: OpsChapterMetric[];
  audienceSplit: OpsAudienceSplit[];
  interactionPreferences: OpsInteractionPreference[];
  aiTopics: OpsAiTopicMetric[];
  journeyFunnel: OpsJourneyFunnelStage[];
}
