import type {
  ComprehensiveDecisionReport,
  CreatorProfileRecord,
  DecisionScenarioId,
  FourDataTableName,
  PriorityWeightConfig,
  PublicOpinionRecord,
  TimeRangeOption,
  VisitorProfileRecord,
  VisitorReviewRecord,
  VisitorSegmentName,
  WorkbenchDatabase,
} from '../types/workbench';
import {
  buildPainPointLeaderboard,
  buildReviewAnalytics,
  buildTopicBreakdown,
  DEFAULT_PRIORITY_WEIGHTS,
  filterExperienceSources,
  isDateInTimeRange,
} from './experienceAnalytics';
import {
  buildDemandOpportunities,
  buildProductResourceMatching,
  buildSegmentSatisfactionComparison,
  classifyVisitorSegment,
  matchReviewsForSegment,
  splitInterestTags,
} from './demandAnalytics';
import {
  analyzeContentDemandAlignment,
  scoreCreatorsForSegment,
} from './marketingAnalytics';

export interface QuickDecisionQuestion {
  id: string;
  question: string;
  suggestedScenario: Exclude<DecisionScenarioId, 'auto'>;
  tables: FourDataTableName[];
  tag: string;
}

export const QUICK_DECISION_QUESTIONS: QuickDecisionQuestion[] = [
  {
    id: 'Q1',
    question: '景区当前最需要解决的三个问题是什么？',
    suggestedScenario: 'A',
    tables: ['public_opinion', 'visitor_reviews'],
    tag: '场景A · 舆情+评价',
  },
  {
    id: 'Q2',
    question: '哪些游客群体的体验最需要改善？',
    suggestedScenario: 'B',
    tables: ['visitor_profiles', 'visitor_reviews'],
    tag: '场景B · 画像+评价',
  },
  {
    id: 'Q3',
    question: '景区下一阶段应该重点推广什么内容？',
    suggestedScenario: 'C',
    tables: ['visitor_profiles', 'creator_profiles'],
    tag: '场景C · 画像+自媒体',
  },
  {
    id: 'Q4',
    question: '应该优先选择哪些自媒体创作者？',
    suggestedScenario: 'C',
    tables: ['visitor_profiles', 'creator_profiles'],
    tag: '场景C · 达人优选',
  },
  {
    id: 'Q5',
    question: '如何提升游客满意度？',
    suggestedScenario: 'D',
    tables: ['public_opinion', 'visitor_reviews', 'visitor_profiles', 'creator_profiles'],
    tag: '场景D · 四维综合',
  },
  {
    id: 'Q6',
    question: '四类数据反映出哪些值得关注的运营机会？',
    suggestedScenario: 'D',
    tables: ['public_opinion', 'visitor_reviews', 'visitor_profiles', 'creator_profiles'],
    tag: '场景D · 机会研判',
  },
];

export const SCENARIO_META: Record<
  Exclude<DecisionScenarioId, 'auto'>,
  { label: string; tables: FourDataTableName[]; desc: string }
> = {
  A: {
    label: '场景A：舆情 + 评价（体验痛点归因）',
    tables: ['public_opinion', 'visitor_reviews'],
    desc: '交叉比对社媒讨论声量与OTA真实评价，锁定游客集中反馈的核心痛点。',
  },
  B: {
    label: '场景B：游客画像 + 评价（客群体验差异）',
    tables: ['visitor_profiles', 'visitor_reviews'],
    desc: '联动客群结构满意度与分体验维度评价，识别体验落差较大的重点客群。',
  },
  C: {
    label: '场景C：游客画像 + 自媒体画像（精准推广匹配）',
    tables: ['visitor_profiles', 'creator_profiles'],
    desc: '对齐客群兴趣偏好、信息获知渠道与自媒体受众及评分，寻找高契合推广对象。',
  },
  D: {
    label: '场景D：四类数据综合（景区阶段运营计划）',
    tables: ['public_opinion', 'visitor_reviews', 'visitor_profiles', 'creator_profiles'],
    desc: '融合体验痛点、客群需求与传播渠道四维信号，输出统筹整改与营销阶段行动计划。',
  },
};

export const TABLE_DISPLAY_LABELS: Record<FourDataTableName, string> = {
  public_opinion: '舆情库 (public_opinion)',
  visitor_reviews: '评价库 (visitor_reviews)',
  visitor_profiles: '游客画像 (visitor_profiles)',
  creator_profiles: '自媒体库 (creator_profiles)',
};

/**
 * Step 1 & Step 2: Identify user question intent and dynamically determine required data tables.
 */
export function routeQuestionToPlan(
  question: string,
  requestedScenario: DecisionScenarioId = 'auto'
): {
  scenario: Exclude<DecisionScenarioId, 'auto'>;
  scenarioLabel: string;
  selectedTables: FourDataTableName[];
  routingReason: string;
} {
  if (requestedScenario !== 'auto') {
    const meta = SCENARIO_META[requestedScenario];
    return {
      scenario: requestedScenario,
      scenarioLabel: meta.label,
      selectedTables: [...meta.tables],
      routingReason: `管理员手动指定「${meta.label}」，调用指定数据表执行交叉分析。`,
    };
  }

  const q = String(question || '').trim();
  const hasOpinionKeyword = /舆情|热搜|吐槽|讨论|话题|声量|投诉|问题|痛点|排队|湿滑|信号/.test(q);
  const hasReviewKeyword = /评价|评分|差评|好评|体验|满意度|游船|步道|整改/.test(q);
  const hasVisitorKeyword = /游客|客群|画像|群体|亲子|老人|青年|研学|年龄|客源|兴趣|渠道/.test(q);
  const hasCreatorKeyword = /自媒体|创作者|达人|博主|推广|营销|短视频|小红书|抖音|内容|宣传/.test(q);
  const isOverallKeyword = /综合|阶段性运营|整体|运营计划|机会|全面|四类|提升.*满意度/.test(q);

  if (isOverallKeyword) {
    return {
      scenario: 'D',
      scenarioLabel: SCENARIO_META.D.label,
      selectedTables: [...SCENARIO_META.D.tables],
      routingReason: '问题涉及景区整体满意度提升、机会洞察或综合运营规划，需统筹四类数据交叉验证。',
    };
  }

  if (hasCreatorKeyword && !hasOpinionKeyword) {
    return {
      scenario: 'C',
      scenarioLabel: SCENARIO_META.C.label,
      selectedTables: [...SCENARIO_META.C.tables],
      routingReason: '问题聚焦内容推广与自媒体合作优选，动态调度游客画像与自媒体画像库进行匹配度计算。',
    };
  }

  if (hasVisitorKeyword && (hasReviewKeyword || /体验|改善|落差/.test(q)) && !hasCreatorKeyword) {
    return {
      scenario: 'B',
      scenarioLabel: SCENARIO_META.B.label,
      selectedTables: [...SCENARIO_META.B.tables],
      routingReason: '问题聚焦不同游客群体的体验差异与改善重点，动态调度游客画像与游客评价库。',
    };
  }

  if ((hasOpinionKeyword || hasReviewKeyword) && !hasVisitorKeyword && !hasCreatorKeyword) {
    return {
      scenario: 'A',
      scenarioLabel: SCENARIO_META.A.label,
      selectedTables: [...SCENARIO_META.A.tables],
      routingReason: '问题聚焦景区体验问题诊断与集中反馈识别，动态调度舆情库与游客评价库。',
    };
  }

  // Dynamic combination fallback when question touches multiple specific dimensions
  const dynamicTables = new Set<FourDataTableName>();
  if (hasOpinionKeyword) dynamicTables.add('public_opinion');
  if (hasReviewKeyword) dynamicTables.add('visitor_reviews');
  if (hasVisitorKeyword) dynamicTables.add('visitor_profiles');
  if (hasCreatorKeyword) dynamicTables.add('creator_profiles');

  if (dynamicTables.size === 0 || dynamicTables.size >= 3) {
    return {
      scenario: 'D',
      scenarioLabel: SCENARIO_META.D.label,
      selectedTables: [...SCENARIO_META.D.tables],
      routingReason: '问题覆盖多维运营决策要素，自动启用四类数据全景协同检索与交叉研判。',
    };
  }

  if (dynamicTables.has('creator_profiles')) {
    dynamicTables.add('visitor_profiles');
    return {
      scenario: 'C',
      scenarioLabel: SCENARIO_META.C.label,
      selectedTables: Array.from(dynamicTables),
      routingReason: '问题关联传播与受众匹配，自动组合游客画像与自媒体库。',
    };
  }

  if (dynamicTables.has('visitor_profiles')) {
    dynamicTables.add('visitor_reviews');
    return {
      scenario: 'B',
      scenarioLabel: SCENARIO_META.B.label,
      selectedTables: Array.from(dynamicTables),
      routingReason: '问题关联客群属性与体验反馈，自动组合游客画像与评价库。',
    };
  }

  return {
    scenario: 'A',
    scenarioLabel: SCENARIO_META.A.label,
    selectedTables: ['public_opinion', 'visitor_reviews'],
    routingReason: '问题聚焦游客体验反馈，自动组合舆情库与评价库交叉识别。',
  };
}

/**
 * Scenario A: public_opinion + visitor_reviews -> concentrated visitor feedback issues
 */
export function buildScenarioACrossAnalysis(
  opinions: PublicOpinionRecord[],
  reviews: VisitorReviewRecord[],
  weights: PriorityWeightConfig = DEFAULT_PRIORITY_WEIGHTS
) {
  const { filteredOpinions, filteredReviews, allItems } = filterExperienceSources(
    opinions,
    reviews,
    {
      timeRange: 'all',
      platform: '全部平台',
      topicCategory: '全部话题',
      sentiment: '全部情感',
      excludeSimulated: false,
    }
  );

  const painPoints = buildPainPointLeaderboard(allItems, weights);
  const topicBreakdown = buildTopicBreakdown(allItems);
  const reviewStats = buildReviewAnalytics(filteredReviews);

  const opinionNegCount = filteredOpinions.filter((o) => o.sentiment === '负面').length;
  const reviewNegCount = filteredReviews.filter((r) => r.sentiment === '负面').length;

  return {
    opinionCount: filteredOpinions.length,
    reviewCount: filteredReviews.length,
    opinionNegRate:
      filteredOpinions.length > 0
        ? Math.round((opinionNegCount / filteredOpinions.length) * 100)
        : 0,
    reviewNegRate:
      filteredReviews.length > 0
        ? Math.round((reviewNegCount / filteredReviews.length) * 100)
        : 0,
    avgReviewRating: reviewStats.avgRating,
    painPoints: painPoints.map((p) => ({
      issueName: p.issueName,
      topicCategory: p.topicCategory,
      priorityScore: p.priorityScore,
      priorityLevel: p.priorityLevel,
      occurrenceCount: p.occurrenceCount,
      opinionMentions: p.records.filter((r) => r.sourceTable === 'public_opinion').length,
      reviewMentions: p.records.filter((r) => r.sourceTable === 'visitor_reviews').length,
      negativeRate: p.negativeRate,
      platforms: p.platforms,
      recordIds: p.records.map((r) => r.id),
      hasSimulated: p.hasSimulated,
    })),
    topicBreakdown,
  };
}

/**
 * Scenario B: visitor_profiles + visitor_reviews -> segment experience differences
 */
export function buildScenarioBCrossAnalysis(
  profiles: VisitorProfileRecord[],
  reviews: VisitorReviewRecord[],
  overrides?: Record<string, VisitorSegmentName>
) {
  const classified = profiles.map((p) => {
    const { segment, reasons } = classifyVisitorSegment(p, 'balanced', overrides);
    return {
      ...p,
      segment,
      matchedReasons: reasons,
      interestList: splitInterestTags(p.interest_tags),
    };
  });

  const segmentStats = buildSegmentSatisfactionComparison(classified);
  const opportunities = buildDemandOpportunities(classified, reviews);

  const segmentExperienceMatrix = segmentStats.map((seg) => {
    const matchedReviews = matchReviewsForSegment(seg.segment, reviews);
    const negReviews = matchedReviews.filter(
      (r) => r.sentiment === '负面' || r.rating <= 3
    );
    const avgMatchedReviewRating =
      matchedReviews.length > 0
        ? Number(
            (
              matchedReviews.reduce((s, r) => s + Number(r.rating || 0), 0) /
              matchedReviews.length
            ).toFixed(2)
          )
        : null;
    const topProblemTags = Array.from(
      new Set(
        negReviews
          .map((r) => r.problem_tag)
          .filter((tag) => tag && tag !== '无明显问题')
      )
    );
    const segProfileIds = classified
      .filter((p) => p.segment === seg.segment)
      .map((p) => p.id);

    return {
      segment: seg.segment,
      profileCount: seg.count,
      avgProfileSatisfaction: seg.avgSatisfaction,
      matchedReviewCount: matchedReviews.length,
      negativeReviewCount: negReviews.length,
      avgMatchedReviewRating,
      topInterests: seg.topInterests,
      topChannels: seg.topChannels,
      topProblemTags,
      profileIds: segProfileIds,
      reviewIds: matchedReviews.map((r) => r.id),
      hasSimulated: seg.hasSimulated || matchedReviews.some((r) => r.data_type === '模拟数据'),
    };
  });

  return {
    totalProfiles: profiles.length,
    totalReviews: reviews.length,
    segmentExperienceMatrix,
    potentialOpportunities: opportunities,
    linkageCaveat:
      '注：问卷画像表(visitor_profiles)与平台评价表(visitor_reviews)无同一游客ID主键关联，两者按景点场景、出行关系与痛点关键词进行主题相关性映射，属于相关关系分析而非直接个人因果追踪。',
  };
}

/**
 * Scenario C: visitor_profiles + creator_profiles -> precision marketing & content alignment
 */
export function buildScenarioCCrossAnalysis(
  profiles: VisitorProfileRecord[],
  creators: CreatorProfileRecord[],
  overrides?: Record<string, VisitorSegmentName>
) {
  const scored = scoreCreatorsForSegment(creators, profiles, '全部客群', overrides);
  const alignment = analyzeContentDemandAlignment(creators, profiles);

  const classified = profiles.map((p) => {
    const res = classifyVisitorSegment(p, 'balanced', overrides);
    return {
      ...p,
      segment: res.segment,
      matchedReasons: res.reasons,
      interestList: splitInterestTags(p.interest_tags),
    };
  });
  const segmentCounts = buildSegmentSatisfactionComparison(classified);

  const segmentTopCreators = segmentCounts.map((seg) => {
    const segScored = scoreCreatorsForSegment(creators, profiles, seg.segment, overrides).filter(
      (s) => s.evaluable
    );
    const top = segScored[0];
    return {
      segment: seg.segment,
      visitorCount: seg.count,
      topCreatorId: top?.creator.id || null,
      topAccountName: top?.creator.account_name || '暂无可评估达人',
      topPlatform: top?.creator.platform || '-',
      topMatchScore: top?.matchScore ?? null,
      reason: top?.recommendationReason || '样本不足待评估',
    };
  });

  return {
    totalProfiles: profiles.length,
    totalCreators: creators.length,
    evaluableCreators: scored.filter((s) => s.evaluable).length,
    topCreators: scored.slice(0, 6).map((s) => ({
      creatorId: s.creator.id,
      accountName: s.creator.account_name,
      platform: s.creator.platform,
      category: s.contentCategory,
      followerCount: s.creator.follower_count,
      evaluable: s.evaluable,
      matchScore: s.matchScore,
      breakdown: s.breakdown,
      recommendationReason: s.recommendationReason,
      suitableContent: s.suitableContent,
      dataType: s.creator.data_type,
    })),
    segmentTopCreators,
    contentAlignment: alignment,
    conversionCaveat:
      '注：系统当前未接入实际曝光量、点击预约及门票核销数据，只提供内容需求匹配度与互动表现评估，不可计算真实营销转化率。',
  };
}

/**
 * Scenario D (and shared pipeline Step 3 & Step 4): retrieve filtered records and compute 4-table cross metrics.
 */
export function buildFourDimensionalContext(
  db: WorkbenchDatabase,
  options: {
    question: string;
    requestedScenario?: DecisionScenarioId;
    timeRange: TimeRangeOption;
    excludeSimulated: boolean;
  }
) {
  const routing = routeQuestionToPlan(options.question, options.requestedScenario || 'auto');

  const filterByScope = <T extends { data_type: string }>(
    rows: T[],
    getDate: (r: T) => string
  ) =>
    rows.filter((r) => {
      if (options.excludeSimulated && r.data_type === '模拟数据') return false;
      if (!isDateInTimeRange(getDate(r), options.timeRange)) return false;
      return true;
    });

  const scopedOpinions = filterByScope(db.public_opinion || [], (r) => r.publish_time);
  const scopedReviews = filterByScope(db.visitor_reviews || [], (r) => r.review_time);
  const scopedProfiles = filterByScope(db.visitor_profiles || [], (r) => r.survey_time);
  const scopedCreators = (db.creator_profiles || []).filter((c) =>
    options.excludeSimulated ? c.data_type !== '模拟数据' : true
  );

  // Score keyword relevance for Step 3 retrieval (always retaining IDs & full counts)
  const questionTokens = Array.from(
    new Set(
      String(options.question || '')
        .replace(/[？?，,、。；;！!（）()\s]+/g, ' ')
        .split(' ')
        .filter((t) => t.length >= 2)
    )
  );

  const rankByRelevance = <T>(items: T[], getText: (item: T) => string, limit = 16): T[] => {
    if (items.length <= limit) return items;
    return [...items]
      .sort((a, b) => {
        const ta = getText(a);
        const tb = getText(b);
        const ha = questionTokens.filter((kw) => ta.includes(kw)).length;
        const hb = questionTokens.filter((kw) => tb.includes(kw)).length;
        return hb - ha;
      })
      .slice(0, limit);
  };

  const retrievedOpinions = routing.selectedTables.includes('public_opinion')
    ? rankByRelevance(scopedOpinions, (r) => `${r.topic} ${r.content} ${r.sentiment}`)
    : [];
  const retrievedReviews = routing.selectedTables.includes('visitor_reviews')
    ? rankByRelevance(
        scopedReviews,
        (r) => `${r.experience_type} ${r.problem_tag} ${r.review_content} ${r.sentiment}`
      )
    : [];
  const retrievedProfiles = routing.selectedTables.includes('visitor_profiles')
    ? rankByRelevance(
        scopedProfiles,
        (r) => `${r.age_group} ${r.travel_companion} ${r.travel_purpose} ${r.interest_tags}`
      )
    : [];
  const retrievedCreators = routing.selectedTables.includes('creator_profiles')
    ? rankByRelevance(
        scopedCreators,
        (r) => `${r.account_name} ${r.creator_type} ${r.content_tags} ${r.audience_profile}`
      )
    : [];

  const scenarioA = buildScenarioACrossAnalysis(
    scopedOpinions,
    scopedReviews,
    db.priority_weights || DEFAULT_PRIORITY_WEIGHTS
  );
  const scenarioB = buildScenarioBCrossAnalysis(
    scopedProfiles,
    scopedReviews,
    db.profile_segment_overrides
  );
  const scenarioC = buildScenarioCCrossAnalysis(
    scopedProfiles,
    scopedCreators,
    db.profile_segment_overrides
  );

  const tableCounts: Record<FourDataTableName, number> = {
    public_opinion: scopedOpinions.length,
    visitor_reviews: scopedReviews.length,
    visitor_profiles: scopedProfiles.length,
    creator_profiles: scopedCreators.length,
  };

  const retrievedCounts: Record<FourDataTableName, number> = {
    public_opinion: retrievedOpinions.length,
    visitor_reviews: retrievedReviews.length,
    visitor_profiles: retrievedProfiles.length,
    creator_profiles: retrievedCreators.length,
  };

  const simulatedIncludedCounts: Record<FourDataTableName, number> = {
    public_opinion: scopedOpinions.filter((r) => r.data_type === '模拟数据').length,
    visitor_reviews: scopedReviews.filter((r) => r.data_type === '模拟数据').length,
    visitor_profiles: scopedProfiles.filter((r) => r.data_type === '模拟数据').length,
    creator_profiles: scopedCreators.filter((r) => r.data_type === '模拟数据').length,
  };

  const validRecordIds = new Set<string>([
    ...retrievedOpinions.map((r) => r.id),
    ...retrievedReviews.map((r) => r.id),
    ...retrievedProfiles.map((r) => r.id),
    ...retrievedCreators.map((r) => r.id),
  ]);

  const totalRetrieved =
    retrievedCounts.public_opinion +
    retrievedCounts.visitor_reviews +
    retrievedCounts.visitor_profiles +
    retrievedCounts.creator_profiles;

  const totalSimulated =
    simulatedIncludedCounts.public_opinion +
    simulatedIncludedCounts.visitor_reviews +
    simulatedIncludedCounts.visitor_profiles +
    simulatedIncludedCounts.creator_profiles;

  const insufficientSampleTables = routing.selectedTables.filter((t) => tableCounts[t] < 4);

  const pipelineTrace = [
    {
      stepNumber: 1,
      title: '识别管理问题',
      detail: `解析问题「${options.question}」，归类为 ${routing.scenarioLabel}。`,
    },
    {
      stepNumber: 2,
      title: '动态判断调用数据表',
      detail: `${routing.routingReason} 选定：${routing.selectedTables
        .map((t) => TABLE_DISPLAY_LABELS[t])
        .join('、')}。`,
    },
    {
      stepNumber: 3,
      title: '按口径检索四库证据',
      detail: `在时间范围「${options.timeRange}」与${
        options.excludeSimulated ? '已排除模拟数据' : '含标注模拟数据'
      }口径下，检索有效记录共 ${totalRetrieved} 条（舆情${retrievedCounts.public_opinion}/评价${retrievedCounts.visitor_reviews}/游客画像${retrievedCounts.visitor_profiles}/自媒体${retrievedCounts.creator_profiles}）。`,
    },
    {
      stepNumber: 4,
      title: '程序计算确定性统计指标',
      detail: `完成痛点权重排序（Top痛点${scenarioA.painPoints.length}项）、客群满意度对比（${scenarioB.segmentExperienceMatrix.length}类客群）及达人四维匹配模型计算（可评估${scenarioC.evaluableCreators}个账号）。`,
    },
    {
      stepNumber: 5,
      title: '提交统计摘要与证据给 Gemini',
      detail: '向 Gemini 模型传入程序统计结果与可追溯记录明细，约束严禁编造数字并区分相关与因果。',
    },
    {
      stepNumber: 6,
      title: '生成10要素结构化决策建议',
      detail: '核验每条结论引用的记录ID均真实存在于库中，并支持转为流程层「待审核」运营任务。',
    },
  ];

  // Build product matching summary for Scenario D overview
  const classifiedProfiles = scopedProfiles.map((p) => {
    const res = classifyVisitorSegment(p, 'balanced', db.profile_segment_overrides);
    return {
      ...p,
      segment: res.segment,
      matchedReasons: res.reasons,
      interestList: splitInterestTags(p.interest_tags),
    };
  });
  const productMatching = buildProductResourceMatching(classifiedProfiles, scopedReviews);

  return {
    routing,
    tableCounts,
    retrievedCounts,
    simulatedIncludedCounts,
    totalRetrieved,
    totalSimulated,
    insufficientSampleTables,
    validRecordIds,
    pipelineTrace,
    retrievedRecords: {
      public_opinion: retrievedOpinions,
      visitor_reviews: retrievedReviews,
      visitor_profiles: retrievedProfiles,
      creator_profiles: retrievedCreators,
    },
    crossAnalysis: {
      scenarioA,
      scenarioB,
      scenarioC,
      productMatching,
    },
  };
}

export function formatDecisionReportMarkdown(report: ComprehensiveDecisionReport): string {
  const lines: string[] = [];
  lines.push(`# ${report.title}`);
  lines.push('');
  lines.push(`- **报告编号**：${report.id}`);
  lines.push(`- **生成时间**：${report.createdAt}${report.updatedAt ? `（更新于 ${report.updatedAt}）` : ''}`);
  lines.push(`- **分析场景**：${report.scenarioLabel}`);
  lines.push(
    `- **调用数据表**：${report.selectedTables.map((t) => TABLE_DISPLAY_LABELS[t]).join('、')}`
  );
  lines.push('');
  lines.push(`## 1. 决策问题`);
  lines.push(report.decisionQuestion);
  lines.push('');
  lines.push(`## 2. 当前情况`);
  lines.push(report.currentSituation);
  lines.push('');
  lines.push(`## 3. 数据依据`);
  lines.push(report.dataBasis.summary);
  lines.push(
    `- 检索样本：舆情 ${report.dataBasis.retrievedCounts.public_opinion} 条、评价 ${report.dataBasis.retrievedCounts.visitor_reviews} 条、游客画像 ${report.dataBasis.retrievedCounts.visitor_profiles} 份、自媒体账号 ${report.dataBasis.retrievedCounts.creator_profiles} 个`
  );
  lines.push(`- 可追溯记录ID：${report.dataBasis.traceableRecordIds.join(', ') || '无'}`);
  lines.push('');
  lines.push(`## 4. 核心发现`);
  report.coreFindings.forEach((f, idx) => {
    lines.push(
      `${idx + 1}. **[${f.relationType}]** ${f.finding}（依据记录：${
        f.evidenceRecordIds.join(', ') || '汇总统计'
      }）`
    );
  });
  lines.push('');
  lines.push(`## 5. 原因分析`);
  lines.push(report.causeAnalysis);
  lines.push('');
  lines.push(`## 6. 具体行动建议`);
  report.actionRecommendations.forEach((a, idx) => {
    lines.push(`### 建议 ${idx + 1}：${a.title}`);
    lines.push(`- **优先级**：${a.priority} | **责任部门**：${a.department} | **区域**：${a.scenicZone} | **实施周期**：${a.implementationCycle}`);
    lines.push(`- **执行内容**：${a.description}`);
    lines.push(`- **效果评估指标**：${a.evaluationMetrics.join('；')}`);
    lines.push(`- **依据记录ID**：${a.evidenceRecordIds.join(', ') || '无'}`);
    if (a.convertedTaskId) {
      lines.push(`- **已转任务单号**：${a.convertedTaskId}（待审核）`);
    }
    lines.push('');
  });
  lines.push(`## 7. 总体优先级`);
  lines.push(report.overallPriority);
  lines.push('');
  lines.push(`## 8. 责任部门`);
  lines.push(report.responsibleDepartments.join('、'));
  lines.push('');
  lines.push(`## 9. 实施周期`);
  lines.push(report.implementationCycle);
  lines.push('');
  lines.push(`## 10. 效果评估指标`);
  report.evaluationMetrics.forEach((m) => lines.push(`- ${m}`));
  lines.push('');
  lines.push(`## 样本局限性与真实性说明`);
  lines.push(report.sampleLimitationNotice);
  return lines.join('\n');
}
