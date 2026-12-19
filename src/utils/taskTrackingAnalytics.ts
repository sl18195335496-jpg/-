import type {
  ExperienceTopicCategory,
  PublicOpinionRecord,
  TrackedOperationTask,
  VisitorProfileRecord,
  VisitorReviewRecord,
} from '../types/workbench';
import {
  classifyExperienceTopic,
  normalizeOpinionItem,
  normalizeReviewItem,
} from './experienceAnalytics';

export interface EffectComparisonWindowStats {
  label: string;
  startDate: string;
  endDate: string;
  opinionCount: number;
  reviewCount: number;
  totalFeedbackCount: number;
  negativeCount: number;
  negativeRatePct: number | null;
  avgRating: number | null;
  profileCount: number;
  avgSatisfaction: number | null;
  recordIds: string[];
  platforms: string[];
}

export interface TaskEffectComparisonResult {
  taskId: string;
  topicCategory: ExperienceTopicCategory | '全部话题';
  excludeSimulated: boolean;
  windowDays: number;
  scopeConsistencyNotice: string;
  hasEnoughData: boolean;
  insufficiencyReason: string;
  pre: EffectComparisonWindowStats;
  post: EffectComparisonWindowStats;
  deltas: {
    feedbackCountDelta: number;
    negativeRateDeltaPct: number | null;
    avgRatingDelta: number | null;
    satisfactionDelta: number | null;
  };
  chartRows: Array<{
    metric: string;
    整改前: number;
    整改后: number;
  }>;
}

export function inferTaskTopicCategory(
  task: Pick<TrackedOperationTask, 'task_title' | 'task_description' | 'topic_category'>
): ExperienceTopicCategory | '全部话题' {
  if (task.topic_category) return task.topic_category;
  const text = `${task.task_title} ${task.task_description}`;
  if (!text.trim()) return '全部话题';
  return classifyExperienceTopic(text, task.task_title);
}

function addDays(dateStr: string, days: number): string {
  const base = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(base.getTime())) return '2026-12-17';
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

function inClosedDateRange(dateStr: string, start: string, end: string): boolean {
  if (!dateStr) return false;
  return dateStr >= start && dateStr <= end;
}

/**
 * Computes strictly aligned pre-rectification vs post-rectification metrics.
 * Guarantees identical topic scope, data_type (excludeSimulated), source tables, and symmetric window length.
 */
export function computeTaskEffectComparison(
  task: TrackedOperationTask,
  sources: {
    opinions: PublicOpinionRecord[];
    reviews: VisitorReviewRecord[];
    profiles: VisitorProfileRecord[];
  },
  options: {
    topicOverride?: ExperienceTopicCategory | '全部话题';
    excludeSimulated: boolean;
    windowDays?: number;
  }
): TaskEffectComparisonResult {
  const topicCategory = options.topicOverride ?? inferTaskTopicCategory(task);
  const windowDays = Math.max(7, Math.min(60, options.windowDays ?? 21));

  // Pre-window ends the day before task start_date; Post-window begins on completion date (or start_date if ongoing)
  const startAnchor = (task.start_date || '2026-12-01').slice(0, 10);
  const postAnchor = task.completion_time
    ? task.completion_time.slice(0, 10)
    : startAnchor;

  const preStart = addDays(startAnchor, -windowDays);
  const preEnd = addDays(startAnchor, -1);
  const postStart = postAnchor;
  const postEnd = addDays(postAnchor, windowDays - 1);

  const normalizedOpinions = sources.opinions
    .filter((o) => (!options.excludeSimulated ? true : o.data_type !== '模拟数据'))
    .map(normalizeOpinionItem)
    .filter((item) => topicCategory === '全部话题' || item.topicCategory === topicCategory);

  const normalizedReviews = sources.reviews
    .filter((r) => (!options.excludeSimulated ? true : r.data_type !== '模拟数据'))
    .map(normalizeReviewItem)
    .filter((item) => topicCategory === '全部话题' || item.topicCategory === topicCategory);

  const scopedProfiles = sources.profiles.filter((p) =>
    !options.excludeSimulated ? true : p.data_type !== '模拟数据'
  );

  const aggregateWindow = (
    label: string,
    wStart: string,
    wEnd: string
  ): EffectComparisonWindowStats => {
    const ops = normalizedOpinions.filter((o) => inClosedDateRange(o.date, wStart, wEnd));
    const revs = normalizedReviews.filter((r) => inClosedDateRange(r.date, wStart, wEnd));
    const profs = scopedProfiles.filter((p) => inClosedDateRange(p.survey_time, wStart, wEnd));

    const combined = [...ops, ...revs];
    const totalFeedbackCount = combined.length;
    const negativeCount = combined.filter((i) => i.sentiment === '负面').length;
    const negativeRatePct =
      totalFeedbackCount > 0 ? Number(((negativeCount / totalFeedbackCount) * 100).toFixed(1)) : null;

    const avgRating =
      revs.length > 0
        ? Number((revs.reduce((s, r) => s + (r.rating ?? 0), 0) / revs.length).toFixed(2))
        : null;

    const avgSatisfaction =
      profs.length > 0
        ? Number((profs.reduce((s, p) => s + Number(p.satisfaction || 0), 0) / profs.length).toFixed(2))
        : null;

    return {
      label,
      startDate: wStart,
      endDate: wEnd,
      opinionCount: ops.length,
      reviewCount: revs.length,
      totalFeedbackCount,
      negativeCount,
      negativeRatePct,
      avgRating,
      profileCount: profs.length,
      avgSatisfaction,
      recordIds: combined.map((i) => i.id),
      platforms: Array.from(new Set(combined.map((i) => i.platform))),
    };
  };

  const pre = aggregateWindow('整改前窗口', preStart, preEnd);
  const post = aggregateWindow(
    task.completion_time ? '整改完成后窗口' : '整改推进期窗口',
    postStart,
    postEnd
  );

  const feedbackCountDelta = post.totalFeedbackCount - pre.totalFeedbackCount;
  const negativeRateDeltaPct =
    pre.negativeRatePct !== null && post.negativeRatePct !== null
      ? Number((post.negativeRatePct - pre.negativeRatePct).toFixed(1))
      : null;
  const avgRatingDelta =
    pre.avgRating !== null && post.avgRating !== null
      ? Number((post.avgRating - pre.avgRating).toFixed(2))
      : null;
  const satisfactionDelta =
    pre.avgSatisfaction !== null && post.avgSatisfaction !== null
      ? Number((post.avgSatisfaction - pre.avgSatisfaction).toFixed(2))
      : null;

  // Require at least 1 feedback item in both windows AND >= 3 total combined samples to claim an effect
  const hasEnoughData =
    pre.totalFeedbackCount >= 1 &&
    post.totalFeedbackCount >= 1 &&
    pre.totalFeedbackCount + post.totalFeedbackCount >= 3;

  let insufficiencyReason = '';
  if (!hasEnoughData) {
    if (pre.totalFeedbackCount === 0 && post.totalFeedbackCount === 0) {
      insufficiencyReason = `在话题「${topicCategory}」及${
        options.excludeSimulated ? '仅真实数据' : '全量数据'
      }口径下，整改前(${preStart}~${preEnd})与整改后(${postStart}~${postEnd})均无匹配样本，无法判断效果。`;
    } else if (pre.totalFeedbackCount === 0) {
      insufficiencyReason = `整改前窗口(${preStart}~${preEnd})在「${topicCategory}」下缺少基线对比样本（0条），无法判断前后变化效果。`;
    } else if (post.totalFeedbackCount === 0) {
      insufficiencyReason = `整改后窗口(${postStart}~${postEnd})在「${topicCategory}」下尚未采集到新反馈样本（0条），暂无法判断整改效果。`;
    } else {
      insufficiencyReason = `前后窗口合计仅 ${
        pre.totalFeedbackCount + post.totalFeedbackCount
      } 条样本（需至少3条且前后各≥1条），样本量偏小，无法可靠判断效果。`;
    }
  }

  const scopeConsistencyNotice = `对比口径锁定：话题「${topicCategory}」｜ 来源「${
    options.excludeSimulated ? '仅真实数据（已排除模拟）' : '全量数据（含标注模拟样本）'
  }」｜ 对称周期各 ${windowDays} 天（前 ${preStart}~${preEnd} vs 后 ${postStart}~${postEnd}）。`;

  const chartRows = [
    {
      metric: '相关样本数',
      整改前: pre.totalFeedbackCount,
      整改后: post.totalFeedbackCount,
    },
    {
      metric: '负面占比(%)',
      整改前: pre.negativeRatePct ?? 0,
      整改后: post.negativeRatePct ?? 0,
    },
    {
      metric: '评价均分(×10)',
      整改前: pre.avgRating !== null ? Math.round(pre.avgRating * 10) : 0,
      整改后: post.avgRating !== null ? Math.round(post.avgRating * 10) : 0,
    },
  ];

  return {
    taskId: task.task_id,
    topicCategory,
    excludeSimulated: options.excludeSimulated,
    windowDays,
    scopeConsistencyNotice,
    hasEnoughData,
    insufficiencyReason,
    pre,
    post,
    deltas: {
      feedbackCountDelta,
      negativeRateDeltaPct,
      avgRatingDelta,
      satisfactionDelta,
    },
    chartRows,
  };
}
