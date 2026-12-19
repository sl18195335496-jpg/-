import type {
  DataOriginType,
  ExperienceTopicCategory,
  PriorityWeightConfig,
  PublicOpinionRecord,
  TimeRangeOption,
  VisitorReviewRecord,
} from '../types/workbench';

export const EXPERIENCE_TOPICS: ExperienceTopicCategory[] = [
  '游览指引',
  '交通接驳',
  '服务质量',
  '设施环境',
  '文化讲解',
  '景观体验',
];

export const DEFAULT_PRIORITY_WEIGHTS: PriorityWeightConfig = {
  frequency: 30,
  negativeRate: 35,
  spreadHeat: 15,
  urgency: 20,
};

export interface ExperienceFilterParams {
  timeRange: TimeRangeOption;
  platform: string; // '全部平台' or exact
  topicCategory: string; // '全部话题' or ExperienceTopicCategory
  sentiment: string; // '全部情感' | '正面' | '中性' | '负面'
  excludeSimulated: boolean;
}

export interface UnifiedExperienceItem {
  id: string;
  sourceTable: 'public_opinion' | 'visitor_reviews';
  platform: string;
  date: string;
  content: string;
  topicRaw: string;
  topicCategory: ExperienceTopicCategory;
  experienceDimension: string;
  sentiment: '正面' | '中性' | '负面';
  rating?: number;
  likes: number;
  comments: number;
  shares: number;
  heatScore: number;
  problemTag: string;
  sourceUrl: string;
  dataType: DataOriginType;
}

export interface PainPointRankItem {
  issueKey: string;
  issueName: string;
  topicCategory: ExperienceTopicCategory;
  occurrenceCount: number;
  negativeCount: number;
  negativeRate: number;
  platforms: string[];
  totalHeat: number;
  avgHeat: number;
  urgencyScore: number;
  priorityScore: number;
  priorityLevel: '高' | '中' | '低';
  hasSimulated: boolean;
  records: UnifiedExperienceItem[];
}

export interface PositiveHighlightItem {
  highlightKey: string;
  label: string;
  count: number;
  platforms: string[];
  avgRating: number | null;
  hasSimulated: boolean;
  records: UnifiedExperienceItem[];
}

export function isDateInTimeRange(dateStr: string, range: TimeRangeOption): boolean {
  if (range === 'all' || !dateStr) return true;
  const ref = new Date('2026-12-17T23:59:59Z').getTime();
  const target = new Date(dateStr + 'T12:00:00Z').getTime();
  if (Number.isNaN(target)) return true;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  return ref - target <= days * 24 * 60 * 60 * 1000;
}

/**
 * Deterministic rule-based topic classification into the 6 required experience topics.
 */
export function classifyExperienceTopic(text: string, hint = ''): ExperienceTopicCategory {
  const combined = `${hint} ${text}`.toLowerCase();

  if (
    /交通|接驳|电瓶车|停车|大巴|巴士|换乘|高铁|联游|自驾/.test(combined)
  ) {
    return '交通接驳';
  }
  if (
    /指引|导视|指示牌|动线|扫码|核销|导览|提示牌|找上车点|路线/.test(combined)
  ) {
    return '游览指引';
  }
  if (
    /讲解|文化|科普|梅山文化|研学|哪吒|语音|导游|成因/.test(combined)
  ) {
    return '文化讲解';
  }
  if (
    /湿滑|防滑|灯|照明|座椅|长凳|厕所|安全|潮湿|台阶|基础设施|护栏/.test(combined)
  ) {
    return '设施环境';
  }
  if (
    /排队|等船|服务|态度|秩序|保安|工作人员|效率|运力|预约/.test(combined)
  ) {
    return '服务质量';
  }
  return '景观体验';
}

export function normalizeOpinionItem(rec: PublicOpinionRecord): UnifiedExperienceItem {
  const likes = Number(rec.likes || 0);
  const comments = Number(rec.comments || 0);
  const shares = Number(rec.shares || 0);
  const heatScore = likes + comments * 3 + shares * 5;
  const topicCategory = classifyExperienceTopic(rec.content, rec.topic);

  return {
    id: rec.id,
    sourceTable: 'public_opinion',
    platform: rec.platform,
    date: rec.publish_time,
    content: rec.content,
    topicRaw: rec.topic,
    topicCategory,
    experienceDimension: topicCategory,
    sentiment: rec.sentiment,
    likes,
    comments,
    shares,
    heatScore,
    problemTag: rec.sentiment === '负面' || rec.sentiment === '中性' ? rec.topic : '',
    sourceUrl: rec.source_url,
    dataType: rec.data_type,
  };
}

export function normalizeReviewItem(rec: VisitorReviewRecord): UnifiedExperienceItem {
  const topicCategory = classifyExperienceTopic(
    rec.review_content,
    `${rec.problem_tag} ${rec.experience_type}`
  );
  const isPositive = rec.sentiment === '正面' && rec.problem_tag === '无明显问题';

  return {
    id: rec.id,
    sourceTable: 'visitor_reviews',
    platform: rec.platform,
    date: rec.review_time,
    content: rec.review_content,
    topicRaw: rec.problem_tag || rec.experience_type,
    topicCategory,
    experienceDimension: rec.experience_type || topicCategory,
    sentiment: rec.sentiment,
    rating: Number(rec.rating || 0),
    likes: 0,
    comments: 0,
    shares: 0,
    heatScore: rec.rating <= 3 ? 120 : 40,
    problemTag: isPositive ? '' : rec.problem_tag,
    sourceUrl: rec.source_url,
    dataType: rec.data_type,
  };
}

/**
 * Filter public_opinion and visitor_reviews independently while preserving raw fields.
 */
export function filterExperienceSources(
  opinions: PublicOpinionRecord[],
  reviews: VisitorReviewRecord[],
  filters: ExperienceFilterParams
): {
  filteredOpinions: UnifiedExperienceItem[];
  filteredReviews: UnifiedExperienceItem[];
  allItems: UnifiedExperienceItem[];
} {
  const matchCommon = (item: UnifiedExperienceItem) => {
    if (filters.excludeSimulated && item.dataType === '模拟数据') return false;
    if (!isDateInTimeRange(item.date, filters.timeRange)) return false;
    if (filters.platform !== '全部平台' && item.platform !== filters.platform) return false;
    if (filters.topicCategory !== '全部话题' && item.topicCategory !== filters.topicCategory) {
      return false;
    }
    if (filters.sentiment !== '全部情感' && item.sentiment !== filters.sentiment) return false;
    return true;
  };

  const filteredOpinions = opinions.map(normalizeOpinionItem).filter(matchCommon);
  const filteredReviews = reviews.map(normalizeReviewItem).filter(matchCommon);
  const allItems = [...filteredOpinions, ...filteredReviews].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  return { filteredOpinions, filteredReviews, allItems };
}

/**
 * Trend aggregation by day / week / month on public_opinion (+ optionally reviews).
 */
export function getIsoWeekLabel(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00Z');
  if (Number.isNaN(d.getTime())) return dateStr;
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function buildSentimentTrend(
  items: UnifiedExperienceItem[],
  granularity: 'day' | 'week' | 'month'
): Array<{ period: string; 正面: number; 中性: number; 负面: number; total: number }> {
  const map = new Map<string, { period: string; 正面: number; 中性: number; 负面: number; total: number }>();

  items.forEach((item) => {
    if (!item.date) return;
    let key = item.date;
    if (granularity === 'week') {
      key = getIsoWeekLabel(item.date);
    } else if (granularity === 'month') {
      key = item.date.slice(0, 7);
    }
    const entry = map.get(key) || { period: key, 正面: 0, 中性: 0, 负面: 0, total: 0 };
    entry[item.sentiment] += 1;
    entry.total += 1;
    map.set(key, entry);
  });

  return Array.from(map.values()).sort((a, b) => a.period.localeCompare(b.period));
}

export function buildTopicBreakdown(
  items: UnifiedExperienceItem[]
): Array<{
  topic: ExperienceTopicCategory;
  total: number;
  正面: number;
  中性: number;
  负面: number;
  negRate: number;
}> {
  const map = new Map<
    ExperienceTopicCategory,
    { topic: ExperienceTopicCategory; total: number; 正面: number; 中性: number; 负面: number }
  >();

  EXPERIENCE_TOPICS.forEach((t) => {
    map.set(t, { topic: t, total: 0, 正面: 0, 中性: 0, 负面: 0 });
  });

  items.forEach((item) => {
    const entry = map.get(item.topicCategory)!;
    entry.total += 1;
    entry[item.sentiment] += 1;
  });

  return Array.from(map.values())
    .map((e) => ({
      ...e,
      negRate: e.total > 0 ? Math.round((e.负面 / e.total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export function buildReviewAnalytics(reviews: UnifiedExperienceItem[]): {
  avgRating: number;
  totalReviews: number;
  ratingDistribution: Array<{ starLabel: string; starValue: number; count: number }>;
  dimensionStats: Array<{
    dimension: string;
    count: number;
    avgRating: number;
    negativeCount: number;
    negativeRate: number;
  }>;
} {
  const totalReviews = reviews.length;
  const sumRating = reviews.reduce((acc, r) => acc + (r.rating ?? 0), 0);
  const avgRating = totalReviews > 0 ? Number((sumRating / totalReviews).toFixed(2)) : 0;

  const starCounts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    const rounded = Math.min(5, Math.max(1, Math.round(r.rating ?? 3)));
    starCounts[rounded] += 1;
  });

  const ratingDistribution = [5, 4, 3, 2, 1].map((star) => ({
    starLabel: `${star}星`,
    starValue: star,
    count: starCounts[star],
  }));

  const dimMap = new Map<
    string,
    { dimension: string; count: number; sumRating: number; negativeCount: number }
  >();
  reviews.forEach((r) => {
    const dim = r.experienceDimension || '景区整体';
    const curr = dimMap.get(dim) || { dimension: dim, count: 0, sumRating: 0, negativeCount: 0 };
    curr.count += 1;
    curr.sumRating += r.rating ?? 0;
    if (r.sentiment === '负面' || (r.rating ?? 5) <= 3) {
      curr.negativeCount += 1;
    }
    dimMap.set(dim, curr);
  });

  const dimensionStats = Array.from(dimMap.values())
    .map((d) => ({
      dimension: d.dimension,
      count: d.count,
      avgRating: Number((d.sumRating / d.count).toFixed(2)),
      negativeCount: d.negativeCount,
      negativeRate: Math.round((d.negativeCount / d.count) * 100),
    }))
    .sort((a, b) => a.avgRating - b.avgRating || b.negativeCount - a.negativeCount);

  return { avgRating, totalReviews, ratingDistribution, dimensionStats };
}

/**
 * Canonicalize granular raw tags/topics into cohesive operational pain-point issues
 * while retaining exact raw tags/records for traceability.
 */
function resolveCanonicalPainIssue(item: UnifiedExperienceItem): string | null {
  const isIssue =
    item.sentiment === '负面' ||
    (item.sentiment === '中性' &&
      item.problemTag &&
      item.problemTag !== '无明显问题') ||
    (item.rating !== undefined && item.rating <= 3.5);

  if (!isIssue) return null;

  const txt = `${item.problemTag} ${item.topicRaw} ${item.content}`.toLowerCase();
  if (/排队|等船|候船/.test(txt)) return '地下河码头高峰候船排队过长';
  if (/动线|核销|排队处|指示|指引|换乘|找上车点|大屏|时刻表/.test(txt)) {
    return '动线导视与换乘/核销指引不清';
  }
  if (/信号|语音讲解|扫码.*打不开|导览/.test(txt)) return '洞深区域弱信号导致语音导览受阻';
  if (/湿滑|防滑|反光|石阶|台阶/.test(txt)) return '溶洞潮湿石阶防滑与低位照明待持续巡检';
  if (/射灯|红绿|灯光|配色/.test(txt)) return '局部溶洞射灯色彩过艳影响质感';
  return item.problemTag || item.topicRaw || item.topicCategory;
}

function estimateIssueUrgency(issueName: string, records: UnifiedExperienceItem[]): number {
  const txt = `${issueName} ${records.map((r) => r.content).join(' ')}`;
  if (/滑|安全|跌|摔|儿童|老人|排队.*(40|42|35)/.test(txt)) return 92;
  if (/排队|信号|导览|动线|换乘/.test(txt)) return 78;
  return 60;
}

export function buildPainPointLeaderboard(
  allItems: UnifiedExperienceItem[],
  weights: PriorityWeightConfig
): PainPointRankItem[] {
  const groups = new Map<string, UnifiedExperienceItem[]>();

  allItems.forEach((item) => {
    const issueName = resolveCanonicalPainIssue(item);
    if (!issueName) return;
    const list = groups.get(issueName) || [];
    list.push(item);
    groups.set(issueName, list);
  });

  if (groups.size === 0) return [];

  const totalWeight =
    Math.max(1, weights.frequency + weights.negativeRate + weights.spreadHeat + weights.urgency);

  const rawEntries = Array.from(groups.entries()).map(([issueName, records]) => {
    const occurrenceCount = records.length;
    const negativeCount = records.filter((r) => r.sentiment === '负面').length;
    const negativeRate = Math.round((negativeCount / occurrenceCount) * 100);
    const platforms = Array.from(new Set(records.map((r) => r.platform)));
    const totalHeat = records.reduce((acc, r) => acc + r.heatScore, 0);
    const avgHeat = Math.round(totalHeat / occurrenceCount);
    const urgencyScore = estimateIssueUrgency(issueName, records);
    const hasSimulated = records.some((r) => r.dataType === '模拟数据');

    return {
      issueKey: issueName,
      issueName,
      topicCategory: records[0].topicCategory,
      occurrenceCount,
      negativeCount,
      negativeRate,
      platforms,
      totalHeat,
      avgHeat,
      urgencyScore,
      hasSimulated,
      records: records.sort((a, b) => b.date.localeCompare(a.date)),
    };
  });

  const maxFreq = Math.max(1, ...rawEntries.map((e) => e.occurrenceCount));
  const maxHeat = Math.max(1, ...rawEntries.map((e) => e.totalHeat));

  return rawEntries
    .map((entry) => {
      const freqNorm = (entry.occurrenceCount / maxFreq) * 100;
      const negNorm = entry.negativeRate;
      // Spread heat is normalized and capped separately so likes never dominate severity
      const heatNorm = (entry.totalHeat / maxHeat) * 100;
      const urgNorm = entry.urgencyScore;

      const priorityScore = Math.round(
        (freqNorm * weights.frequency +
          negNorm * weights.negativeRate +
          heatNorm * weights.spreadHeat +
          urgNorm * weights.urgency) /
          totalWeight
      );

      const priorityLevel: '高' | '中' | '低' =
        priorityScore >= 72 ? '高' : priorityScore >= 48 ? '中' : '低';

      return {
        ...entry,
        priorityScore,
        priorityLevel,
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore || b.occurrenceCount - a.occurrenceCount);
}

export function buildPositiveHighlights(
  allItems: UnifiedExperienceItem[]
): PositiveHighlightItem[] {
  const positives = allItems.filter(
    (item) => item.sentiment === '正面' || (item.rating !== undefined && item.rating >= 4.5)
  );

  const buckets = new Map<string, UnifiedExperienceItem[]>();

  positives.forEach((item) => {
    const txt = `${item.topicRaw} ${item.content}`.toLowerCase();
    let label = '景区整体与人文口碑';
    if (/恒温|18℃|避寒|冬游/.test(txt)) {
      label = '18℃恒温溶洞冬游体验';
    } else if (/防滑|低位|暖灯|照明|安全/.test(txt)) {
      label = '防滑地垫与低位暖灯安全改造';
    } else if (/碧水莲宫|倒影|出片|钟乳石|光影|喀斯特/.test(txt)) {
      label = '亿年喀斯特溶洞与碧水莲宫奇观';
    } else if (/讲解|梅山文化|研学|九层/.test(txt)) {
      label = '九层溶洞研学与梅山文化讲解';
    }
    const list = buckets.get(label) || [];
    list.push(item);
    buckets.set(label, list);
  });

  return Array.from(buckets.entries())
    .map(([label, records]) => {
      const rated = records.filter((r) => r.rating !== undefined);
      const avgRating =
        rated.length > 0
          ? Number(
              (rated.reduce((sum, r) => sum + (r.rating ?? 0), 0) / rated.length).toFixed(2)
            )
          : null;
      return {
        highlightKey: label,
        label,
        count: records.length,
        platforms: Array.from(new Set(records.map((r) => r.platform))),
        avgRating,
        hasSimulated: records.some((r) => r.dataType === '模拟数据'),
        records: records.sort((a, b) => b.date.localeCompare(a.date)),
      };
    })
    .sort((a, b) => b.count - a.count);
}
