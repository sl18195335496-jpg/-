import { GoogleGenAI } from '@google/genai';
import type {
  AiDiagnosisDraft,
  AiDiagnosisIssueItem,
  ComprehensiveDecisionReport,
  DecisionActionItem,
  DecisionScenarioId,
  DemandInsightReport,
  EvidenceRecord,
  ExperienceDiagnosisReport,
  ExperienceTopicCategory,
  MarketingCampaignPlanReport,
  OperationTaskRecord,
  PriorityWeightConfig,
  ScenicZone,
  TaskReviewReport,
  TimeRangeOption,
  WorkbenchDatabase,
} from '../src/types/workbench';
import { computeTaskEffectComparison } from '../src/utils/taskTrackingAnalytics';
import {
  buildFourDimensionalContext,
  TABLE_DISPLAY_LABELS,
} from '../src/utils/comprehensiveDecision';
import {
  buildDemandOpportunities,
  buildProductResourceMatching,
  buildSegmentSatisfactionComparison,
  classifyVisitorSegment,
  filterDemandSources,
  type SegmentationMode,
} from '../src/utils/demandAnalytics';
import {
  buildPainPointLeaderboard,
  buildReviewAnalytics,
  buildTopicBreakdown,
  DEFAULT_PRIORITY_WEIGHTS,
  filterExperienceSources,
} from '../src/utils/experienceAnalytics';
import {
  analyzeContentDemandAlignment,
  scoreCreatorsForSegment,
} from '../src/utils/marketingAnalytics';

function getAiClient(): GoogleGenAI {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY ||
    ''
  ).trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      '尚未配置 Gemini API 密钥：请点击 AI Studio 右上角/左侧的 Settings > Secrets，添加名为 GEMINI_API_KEY 的密钥后刷新即可实时调用。'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function isWithinRange(dateStr: string, range: TimeRangeOption): boolean {
  if (range === 'all' || !dateStr) return true;
  const ref = new Date('2026-12-17T23:59:59Z').getTime();
  const target = new Date(dateStr + 'T12:00:00Z').getTime();
  if (Number.isNaN(target)) return true;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  return ref - target <= days * 24 * 60 * 60 * 1000;
}

export async function generateGroundedTaskDraft(
  db: WorkbenchDatabase,
  params: {
    timeRange: TimeRangeOption;
    excludeSimulated: boolean;
    focusTopic?: string;
  }
): Promise<AiDiagnosisDraft> {
  const evidenceSlice: EvidenceRecord[] = db.evidence_records.filter((r) => {
    if (params.excludeSimulated && r.dataOrigin === '模拟数据') return false;
    return isWithinRange(r.date, params.timeRange);
  });

  if (evidenceSlice.length === 0) {
    throw new Error('当前时间范围与口径下没有可分析的证据记录，请调整筛选条件或导入新证据。');
  }

  const dates = evidenceSlice.map((e) => e.date).sort();
  const dateRange = `${dates[0]} 至 ${dates[dates.length - 1]}`;
  const queueNegCount = evidenceSlice.filter(
    (e) => e.category === '排队拥堵' && e.sentiment === '负面'
  ).length;
  const safetyGuideNegCount = evidenceSlice.filter(
    (e) =>
      (e.category === '路面湿滑' || e.category === '灯光导览') &&
      e.sentiment === '负面'
  ).length;

  const ai = getAiClient();

  const payload = {
    scenicSpot: `${db.rules.locationLabel} · ${db.rules.scenicName}`,
    focusTopic: params.focusTopic || '识别当前三大核心信号异常并从知识层证据提炼可派发的流程层整改任务',
    verifiedStats: {
      totalEvidenceCount: evidenceSlice.length,
      dateRange,
      queueNegCount,
      safetyGuideNegCount,
      existingTasksCount: db.operation_tasks.length,
      fourDatabaseCounts: {
        public_opinion: db.public_opinion.length,
        visitor_reviews: db.visitor_reviews.length,
        visitor_profiles: db.visitor_profiles.length,
        creator_profiles: db.creator_profiles.length,
      },
    },
    evidence_records: evidenceSlice,
    four_databases: {
      public_opinion: db.public_opinion.slice(0, 12),
      visitor_reviews: db.visitor_reviews.slice(0, 12),
      visitor_profiles: db.visitor_profiles.slice(0, 10),
      creator_profiles: db.creator_profiles.slice(0, 10),
    },
    existing_tasks: db.operation_tasks,
    recent_judgments: db.weekly_judgments.slice(-3),
  };

  const systemInstruction = `你是梅山龙宫景区工作台的智能运营助理，负责将“01 知识层”证据归因提炼为“02 流程层”可执行任务草案。
严格要求：
1. 必须仅基于输入 JSON 中的 evidence_records 进行归纳，禁止编造任何未出现的记录ID或统计数。
2. 提出的新任务草案不得与已有且正在执行/已复盘的任务完全重复，要聚焦尚未闭环或新出现的痛点。
3. 每个建议任务必须明确引用具体的 evidenceIds（如 ["EV-001", "EV-002"]），指派明确的责任部门、负责人建议与截止日期，并在 progressNote 中写清量化目标 KPI。
4. 严格输出合法 JSON。`;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: systemInstruction,
    input: `请分析以下梅山龙宫三层工作台实时切片数据，提炼核心根因并生成1-2个可直接转入流程层审核的任务草案：\n${JSON.stringify(payload, null, 2)}`,
    store: false,
    generation_config: { thinking_level: 'medium' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          diagnosisSummary: {
            type: 'string',
            description: '必须包含本次样本数、日期区间与核心判断信号摘要',
          },
          rootCause: {
            type: 'string',
            description: '结合景区区域与客群的深层因果归因',
          },
          proposedTasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string', description: '简洁明确的整改任务名称' },
                department: {
                  type: 'string',
                  enum: ['游船运营部', '安全设施部', '导览讲解组', '票务与客流部', '品牌营销部'],
                },
                owner: { type: 'string', description: '建议责任人或岗位' },
                dueDate: { type: 'string', description: '建议截止日期 YYYY-MM-DD' },
                evidenceIds: {
                  type: 'array',
                  items: { type: 'string' },
                },
                progressNote: {
                  type: 'string',
                  description: '包含具体动作与验收KPI目标的执行简记',
                },
              },
              required: ['title', 'department', 'owner', 'dueDate', 'evidenceIds', 'progressNote'],
            },
          },
          evidenceCitations: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['diagnosisSummary', 'rootCause', 'proposedTasks', 'evidenceCitations'],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Gemini 模型未返回结构化草案内容，请重试。');
  }

  const parsed = JSON.parse(text) as {
    diagnosisSummary: string;
    rootCause: string;
    proposedTasks: Array<{
      title: string;
      department: OperationTaskRecord['department'];
      owner: string;
      dueDate: string;
      evidenceIds: string[];
      progressNote: string;
    }>;
    evidenceCitations: string[];
  };

  return {
    id: `AI-${Date.now().toString().slice(-4)}`,
    createdAt: '2026-12-17',
    sampleCount: evidenceSlice.length,
    dateRange,
    diagnosisSummary: parsed.diagnosisSummary,
    rootCause: parsed.rootCause,
    proposedTasks: parsed.proposedTasks || [],
    evidenceCitations: parsed.evidenceCitations || [],
  };
}

export async function generateExperienceDiagnosisReport(
  db: WorkbenchDatabase,
  params: {
    timeRange: TimeRangeOption;
    platform: string;
    topicCategory: string;
    sentiment: string;
    excludeSimulated: boolean;
    weights?: PriorityWeightConfig;
    focusMode?: 'diagnosis' | 'rectification';
  }
): Promise<ExperienceDiagnosisReport> {
  const { filteredOpinions, filteredReviews, allItems } = filterExperienceSources(
    db.public_opinion || [],
    db.visitor_reviews || [],
    {
      timeRange: params.timeRange,
      platform: params.platform || '全部平台',
      topicCategory: params.topicCategory || '全部话题',
      sentiment: params.sentiment || '全部情感',
      excludeSimulated: Boolean(params.excludeSimulated),
    }
  );

  if (allItems.length === 0) {
    throw new Error('当前筛选条件下没有可分析的舆情或评价记录，请放宽筛选条件或先在数据管理中心导入样本。');
  }

  const weights = params.weights || db.priority_weights || DEFAULT_PRIORITY_WEIGHTS;
  const leaderboard = buildPainPointLeaderboard(allItems, weights);
  const topicBreakdown = buildTopicBreakdown(allItems);
  const reviewAnalytics = buildReviewAnalytics(filteredReviews);
  const negativeCount = allItems.filter((i) => i.sentiment === '负面').length;
  const simulatedIncluded = allItems.some((i) => i.dataType === '模拟数据');
  const insufficientEvidence = allItems.length < 4 || negativeCount === 0;

  const itemById = new Map(allItems.map((i) => [i.id, i]));

  const verifiedSummaryPayload = {
    scenicSpot: `${db.rules.locationLabel} · ${db.rules.scenicName}`,
    filterScope: {
      timeRange: params.timeRange,
      platform: params.platform,
      topicCategory: params.topicCategory,
      sentiment: params.sentiment,
      excludeSimulated: params.excludeSimulated,
    },
    verifiedProgramCounts: {
      opinionCount: filteredOpinions.length,
      reviewCount: filteredReviews.length,
      totalSamples: allItems.length,
      negativeCount,
      avgReviewRating: reviewAnalytics.avgRating,
      simulatedIncluded,
      insufficientEvidence,
    },
    programPainPointLeaderboard: leaderboard.slice(0, 6).map((item) => ({
      issueName: item.issueName,
      topicCategory: item.topicCategory,
      occurrenceCount: item.occurrenceCount,
      negativeRatePct: item.negativeRate,
      platforms: item.platforms,
      priorityScore: item.priorityScore,
      priorityLevel: item.priorityLevel,
      recordIds: item.records.map((r) => r.id),
    })),
    programTopicStats: topicBreakdown,
    rawRecords: allItems.map((r) => ({
      id: r.id,
      sourceTable: r.sourceTable,
      platform: r.platform,
      date: r.date,
      sentiment: r.sentiment,
      rating: r.rating ?? null,
      topicCategory: r.topicCategory,
      problemTag: r.problemTag,
      content: r.content,
      dataType: r.dataType,
    })),
  };

  const ai = getAiClient();

  const systemInstruction = `你是梅山龙宫景区游客体验诊断专家。你只负责解释程序已计算出的统计指标并提出可落地整改建议，绝对不允许自行编造统计数字或虚构评论ID。
严格规则：
1. 必须基于输入 JSON 中的 rawRecords 与 programPainPointLeaderboard，输出当前最突出的问题（最多 3 个，若不足 3 个按实际问题数输出）。
2. 每个问题必须包含：issueTitle、sampleCount（必须等于你引用的真实样本条数）、citationRecordIds（必须是 rawRecords 中真实存在的 id 数组）、possibleCauses、affectedDimensions（如 ["候船等候体验","空间安全感"]）、verificationMethods、rectificationMeasures、responsibleDepartment（仅限：游船运营部、安全设施部、导览讲解组、票务与客流部、品牌营销部）、priority（高/中/低）。
3. 如果 insufficientEvidence 为 true 或样本少于4条，必须在 executiveSummary 中明确写明“样本证据有限，以下结论仅作初步参考”。
4. 若 simulatedIncluded 为 true，须说明本次样本包含标注为“模拟数据”的演示记录。
5. 严格返回合法 JSON。`;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: systemInstruction,
    input: `${
      params.focusMode === 'rectification'
        ? '请重点围绕当前筛选数据生成可直接派单执行的结构化整改方案：'
        : '请对以下梅山龙宫真实筛选范围内的舆情与评价数据进行游客体验深度诊断：'
    }\n${JSON.stringify(verifiedSummaryPayload, null, 2)}`,
    store: false,
    generation_config: { thinking_level: 'medium' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: '诊断报告标题' },
          executiveSummary: {
            type: 'string',
            description: '包含精确样本数、负评情况及数据口径声明的诊断总述',
          },
          rectificationPlanSummary: {
            type: 'string',
            description: '分阶段协同整改总方案与验收建议',
          },
          topIssues: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                issueTitle: { type: 'string' },
                sampleCount: { type: 'number' },
                citationRecordIds: {
                  type: 'array',
                  items: { type: 'string' },
                },
                possibleCauses: { type: 'string' },
                affectedDimensions: {
                  type: 'array',
                  items: { type: 'string' },
                },
                verificationMethods: { type: 'string' },
                rectificationMeasures: { type: 'string' },
                responsibleDepartment: {
                  type: 'string',
                  enum: ['游船运营部', '安全设施部', '导览讲解组', '票务与客流部', '品牌营销部'],
                },
                priority: { type: 'string', enum: ['高', '中', '低'] },
              },
              required: [
                'issueTitle',
                'sampleCount',
                'citationRecordIds',
                'possibleCauses',
                'affectedDimensions',
                'verificationMethods',
                'rectificationMeasures',
                'responsibleDepartment',
                'priority',
              ],
            },
          },
        },
        required: ['title', 'executiveSummary', 'rectificationPlanSummary', 'topIssues'],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Gemini 模型未返回体验诊断结构化内容，请重试。');
  }

  const parsed = JSON.parse(text) as {
    title: string;
    executiveSummary: string;
    rectificationPlanSummary: string;
    topIssues: Array<{
      issueTitle: string;
      sampleCount: number;
      citationRecordIds: string[];
      possibleCauses: string;
      affectedDimensions: string[];
      verificationMethods: string;
      rectificationMeasures: string;
      responsibleDepartment: AiDiagnosisIssueItem['responsibleDepartment'];
      priority: '高' | '中' | '低';
    }>;
  };

  // Hydrate citations exclusively from verified DB records so zero fabricated text appears
  const topIssues: AiDiagnosisIssueItem[] = (parsed.topIssues || []).slice(0, 3).map((item, idx) => {
    const validRecords = (item.citationRecordIds || [])
      .map((id) => itemById.get(id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));

    const fallbackRecords =
      validRecords.length > 0
        ? validRecords
        : leaderboard[idx]?.records.slice(0, 3) || allItems.slice(0, 2);

    return {
      rank: idx + 1,
      issueTitle: item.issueTitle,
      sampleCount: fallbackRecords.length,
      evidenceCitations: fallbackRecords.map((r) => ({
        recordId: r.id,
        sourceTable: r.sourceTable,
        platform: r.platform,
        publishTime: r.date,
        snippet: r.content,
        dataType: r.dataType,
      })),
      possibleCauses: item.possibleCauses,
      affectedDimensions: item.affectedDimensions || [],
      verificationMethods: item.verificationMethods,
      rectificationMeasures: item.rectificationMeasures,
      responsibleDepartment: item.responsibleDepartment || '游船运营部',
      priority: item.priority || '中',
    };
  });

  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return {
    id: `DX-${Date.now().toString().slice(-5)}`,
    createdAt: stamp,
    title: parsed.title || '梅山龙宫游客体验AI专项诊断报告',
    filtersSnapshot: {
      timeRange: params.timeRange,
      platform: params.platform || '全部平台',
      topicCategory: params.topicCategory || '全部话题',
      sentiment: params.sentiment || '全部情感',
      excludeSimulated: Boolean(params.excludeSimulated),
    },
    sampleStats: {
      opinionCount: filteredOpinions.length,
      reviewCount: filteredReviews.length,
      totalSamples: allItems.length,
      negativeCount,
      simulatedIncluded,
      insufficientEvidence,
    },
    executiveSummary: parsed.executiveSummary,
    rectificationPlanSummary: parsed.rectificationPlanSummary,
    topIssues,
    saved: false,
  };
}

export async function generateDemandInsightReport(
  db: WorkbenchDatabase,
  params: {
    timeRange: TimeRangeOption;
    segment: string;
    channel: string;
    excludeSimulated: boolean;
    segmentationMode: SegmentationMode;
  }
): Promise<DemandInsightReport> {
  const { filteredProfiles, filteredReviews } = filterDemandSources(
    db.visitor_profiles || [],
    db.visitor_reviews || [],
    {
      timeRange: params.timeRange,
      segment: params.segment || '全部客群',
      channel: params.channel || '全部渠道',
      excludeSimulated: Boolean(params.excludeSimulated),
      segmentationMode: params.segmentationMode || 'balanced',
      overrides: db.profile_segment_overrides,
    }
  );

  if (filteredProfiles.length === 0) {
    throw new Error('当前筛选条件下没有可分析的游客画像记录，请放宽筛选或先在数据中心导入样本。');
  }

  const segmentComparison = buildSegmentSatisfactionComparison(filteredProfiles);
  const matching = buildProductResourceMatching(filteredProfiles, filteredReviews);
  const opportunities = buildDemandOpportunities(filteredProfiles, filteredReviews);

  const simulatedProfileCount = filteredProfiles.filter((p) => p.data_type === '模拟数据').length;
  const simulatedReviewCount = filteredReviews.filter((r) => r.data_type === '模拟数据').length;
  const insufficientEvidence = filteredProfiles.length < 4;

  const validProfileIds = new Set(filteredProfiles.map((p) => p.id));
  const validReviewIds = new Set(filteredReviews.map((r) => r.id));

  const payload = {
    scenicSpot: `${db.rules.locationLabel} · ${db.rules.scenicName}`,
    filterScope: params,
    hasSupplySideInventoryData: false,
    verifiedCounts: {
      profileCount: filteredProfiles.length,
      reviewCount: filteredReviews.length,
      simulatedProfileCount,
      simulatedReviewCount,
      insufficientEvidence,
    },
    programSegmentStats: segmentComparison,
    programProductMatchingMatrix: matching.matrix,
    programPotentialOpportunities: opportunities,
    rawVisitorProfiles: filteredProfiles,
    rawVisitorReviews: filteredReviews,
  };

  const ai = getAiClient();

  const systemInstruction = `你是梅山龙宫景区游客需求与客群洞察专家。你必须基于程序提供的真实 visitor_profiles 和 visitor_reviews 数据展开分析，严禁编造任何统计数字、样本数量或虚假评论/画像ID。
严格规则：
1. 输出必须涵盖：当前主要游客群体、各群体精确样本数量（必须严格等于 programSegmentStats 中对应群体的 count）、主要兴趣偏好、体验需求差异、目前存在的服务问题（关联 rawVisitorReviews）、推荐产品方向（结合溶洞观光、地下河景观、喀斯特地貌、地质科普、自然摄影、地方文化体验）、服务改善建议、数据证据和不确定性。
2. 关于“游客需求机会分析”：由于 hasSupplySideInventoryData 为 false（系统暂无景区内部排班、产能、硬件投入和商业供给侧数据），你必须明确声明所有机会仅属于“基于游客兴趣与评价摩擦推演的潜在机会，不能认定景区当前确实存在供给不足”。
3. 若 insufficientEvidence 为 true 或存在模拟数据，必须在 dataEvidenceAndUncertainty 中如实声明样本局限性与模拟数据标识。
4. 严格输出合法 JSON。`;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: systemInstruction,
    input: `请基于以下梅山龙宫 visitor_profiles 与 visitor_reviews 实时切片生成客群与需求匹配洞察报告：\n${JSON.stringify(payload, null, 2)}`,
    store: false,
    generation_config: { thinking_level: 'medium' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          mainSegmentsOverview: { type: 'string' },
          segmentDetails: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                segmentName: { type: 'string' },
                sampleCount: { type: 'number' },
                primaryInterests: { type: 'string' },
                experienceNeedDifferences: { type: 'string' },
                existingServiceIssues: { type: 'string' },
                recommendedProductDirections: { type: 'string' },
                serviceImprovementSuggestions: { type: 'string' },
                citationProfileIds: { type: 'array', items: { type: 'string' } },
                citationReviewIds: { type: 'array', items: { type: 'string' } },
              },
              required: [
                'segmentName',
                'sampleCount',
                'primaryInterests',
                'experienceNeedDifferences',
                'existingServiceIssues',
                'recommendedProductDirections',
                'serviceImprovementSuggestions',
                'citationProfileIds',
                'citationReviewIds',
              ],
            },
          },
          potentialOpportunitiesSummary: { type: 'string' },
          dataEvidenceAndUncertainty: { type: 'string' },
        },
        required: [
          'title',
          'mainSegmentsOverview',
          'segmentDetails',
          'potentialOpportunitiesSummary',
          'dataEvidenceAndUncertainty',
        ],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Gemini 模型未返回客群分析结构化内容，请重试。');
  }

  const parsed = JSON.parse(text) as {
    title: string;
    mainSegmentsOverview: string;
    segmentDetails: Array<{
      segmentName: string;
      sampleCount: number;
      primaryInterests: string;
      experienceNeedDifferences: string;
      existingServiceIssues: string;
      recommendedProductDirections: string;
      serviceImprovementSuggestions: string;
      citationProfileIds: string[];
      citationReviewIds: string[];
    }>;
    potentialOpportunitiesSummary: string;
    dataEvidenceAndUncertainty: string;
  };

  // Validate cited IDs strictly against filtered slices
  const segmentCountMap = new Map<string, number>(
    segmentComparison.map((s) => [s.segment, s.count])
  );

  const segmentDetails = (parsed.segmentDetails || []).map((item) => {
    const verifiedProfiles = (item.citationProfileIds || []).filter((id) =>
      validProfileIds.has(id)
    );
    const verifiedReviews = (item.citationReviewIds || []).filter((id) =>
      validReviewIds.has(id)
    );
    const programCount = segmentCountMap.get(item.segmentName);
    return {
      ...item,
      sampleCount: programCount ?? (verifiedProfiles.length || item.sampleCount),
      citationProfileIds: verifiedProfiles,
      citationReviewIds: verifiedReviews,
    };
  });

  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return {
    id: `DM-${Date.now().toString().slice(-5)}`,
    createdAt: stamp,
    title: parsed.title || '梅山龙宫游客客群需求与产品匹配AI洞察报告',
    filtersSnapshot: {
      timeRange: params.timeRange,
      segment: params.segment || '全部客群',
      channel: params.channel || '全部渠道',
      excludeSimulated: Boolean(params.excludeSimulated),
      segmentationMode: params.segmentationMode || 'balanced',
    },
    sampleStats: {
      profileCount: filteredProfiles.length,
      reviewCount: filteredReviews.length,
      simulatedProfileCount,
      simulatedReviewCount,
      insufficientEvidence,
    },
    mainSegmentsOverview: parsed.mainSegmentsOverview,
    segmentDetails,
    potentialOpportunitiesSummary: parsed.potentialOpportunitiesSummary,
    dataEvidenceAndUncertainty: parsed.dataEvidenceAndUncertainty,
    saved: false,
  };
}

export async function generateMarketingPlanReport(
  db: WorkbenchDatabase,
  params: {
    targetSegment: string;
    excludeSimulated: boolean;
    platformFilter?: string;
    categoryFilter?: string;
  }
): Promise<MarketingCampaignPlanReport> {
  const targetSegment = params.targetSegment || '全部客群';
  const rawCreators = (db.creator_profiles || []).filter((c) => {
    if (params.excludeSimulated && c.data_type === '模拟数据') return false;
    if (params.platformFilter && params.platformFilter !== '全部平台' && c.platform !== params.platformFilter) {
      return false;
    }
    return true;
  });

  const rawVisitors = (db.visitor_profiles || []).filter((v) => {
    if (params.excludeSimulated && v.data_type === '模拟数据') return false;
    if (targetSegment === '全部客群') return true;
    return classifyVisitorSegment(v, 'balanced', db.profile_segment_overrides).segment === targetSegment;
  });

  if (rawCreators.length === 0) {
    throw new Error('当前筛选口径下没有可用的自媒体创作者账号，请调整筛选或先在数据管理中心导入账号。');
  }
  if (rawVisitors.length === 0) {
    throw new Error(`当前口径下「${targetSegment}」暂无游客画像样本，无法制定有依据的精准营销方案。`);
  }

  const scoredCreators = scoreCreatorsForSegment(
    rawCreators,
    db.visitor_profiles || [],
    targetSegment,
    db.profile_segment_overrides
  );

  const alignment = analyzeContentDemandAlignment(rawCreators, rawVisitors);
  const evaluableCreators = scoredCreators.filter((s) => s.evaluable);

  const simulatedCreatorCount = rawCreators.filter((c) => c.data_type === '模拟数据').length;
  const simulatedVisitorCount = rawVisitors.filter((v) => v.data_type === '模拟数据').length;

  const creatorById = new Map(scoredCreators.map((s) => [s.creator.id, s]));

  const payload = {
    scenicSpot: `${db.rules.locationLabel} · ${db.rules.scenicName}`,
    targetSegment,
    hasExposureOrBookingConversionData: false,
    verifiedStats: {
      creatorCount: rawCreators.length,
      evaluableCreatorCount: evaluableCreators.length,
      visitorProfileCount: rawVisitors.length,
      simulatedCreatorCount,
      simulatedVisitorCount,
    },
    scoredCreatorLeaderboard: scoredCreators.map((s) => ({
      creatorId: s.creator.id,
      accountName: s.creator.account_name,
      platform: s.creator.platform,
      contentCategory: s.contentCategory,
      followerCount: s.creator.follower_count,
      evaluable: s.evaluable,
      matchScore: s.matchScore,
      breakdown: s.breakdown,
      recommendationReason: s.recommendationReason,
      dataType: s.creator.data_type,
      contentTags: s.creator.content_tags,
      audienceProfile: s.creator.audience_profile,
    })),
    targetVisitorProfiles: rawVisitors,
    contentDemandAlignment: alignment,
  };

  const ai = getAiClient();

  const systemInstruction = `你是梅山龙宫景区精准文旅营销策划专家。你必须基于系统输入的 creator_profiles（含程序计算出的匹配分数）和 visitor_profiles 生成可直接落地的自媒体推广方案。
严格规则：
1. 只能从 scoredCreatorLeaderboard 中选取真实存在的 creatorId 和账号名称；对于 matchScore 为 null（待评估）的账号不能编造分数。
2. 必须完整输出：推荐创作者（最多3名）、推荐理由、推广主题、短视频选题、内容创意、传播平台、效果评估指标，以及宣传内容与游客需求的契合/偏差分析。
3. 严禁虚构营销转化率：由于 hasExposureOrBookingConversionData 为 false（暂无实际曝光、点击、预约与核销数据），效果评估指标只能定义待跟踪的互动与引流观测口径（如完播率、收藏/分享比、评论咨询意图率、分渠道券码追踪建议），绝不允许声称系统已算出或能保证“实际转化率”。
4. 若存在模拟数据或样本量较少，必须在 uncertaintyAndTruthNotice 中明确说明。
5. 严格输出合法 JSON。`;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: systemInstruction,
    input: `请针对目标客群「${targetSegment}」，结合以下梅山龙宫自媒体评分与游客画像数据生成精准营销决策方案：\n${JSON.stringify(payload, null, 2)}`,
    store: false,
    generation_config: { thinking_level: 'medium' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          recommendedCreators: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                creatorId: { type: 'string' },
                recommendationReason: { type: 'string' },
                promotedContentAngle: { type: 'string' },
              },
              required: ['creatorId', 'recommendationReason', 'promotedContentAngle'],
            },
          },
          campaignTheme: { type: 'string' },
          shortVideoTopics: { type: 'array', items: { type: 'string' } },
          contentIdeas: { type: 'array', items: { type: 'string' } },
          distributionPlatforms: { type: 'array', items: { type: 'string' } },
          evaluationMetrics: { type: 'array', items: { type: 'string' } },
          contentAlignmentAnalysis: { type: 'string' },
          uncertaintyAndTruthNotice: { type: 'string' },
        },
        required: [
          'title',
          'recommendedCreators',
          'campaignTheme',
          'shortVideoTopics',
          'contentIdeas',
          'distributionPlatforms',
          'evaluationMetrics',
          'contentAlignmentAnalysis',
          'uncertaintyAndTruthNotice',
        ],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Gemini 模型未返回精准营销方案内容，请重试。');
  }

  const parsed = JSON.parse(text) as {
    title: string;
    recommendedCreators: Array<{
      creatorId: string;
      recommendationReason: string;
      promotedContentAngle: string;
    }>;
    campaignTheme: string;
    shortVideoTopics: string[];
    contentIdeas: string[];
    distributionPlatforms: string[];
    evaluationMetrics: string[];
    contentAlignmentAnalysis: string;
    uncertaintyAndTruthNotice: string;
  };

  // Hydrate creator metadata exclusively from verified DB records
  const hydratedCreators = (parsed.recommendedCreators || [])
    .map((item) => {
      const matched = creatorById.get(item.creatorId);
      if (!matched) return null;
      return {
        creatorId: matched.creator.id,
        accountName: matched.creator.account_name,
        platform: matched.creator.platform,
        matchScore: matched.matchScore,
        recommendationReason: item.recommendationReason,
        promotedContentAngle: item.promotedContentAngle,
      };
    })
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const finalCreators =
    hydratedCreators.length > 0
      ? hydratedCreators
      : evaluableCreators.slice(0, 3).map((s) => ({
          creatorId: s.creator.id,
          accountName: s.creator.account_name,
          platform: s.creator.platform,
          matchScore: s.matchScore,
          recommendationReason: s.recommendationReason,
          promotedContentAngle: s.suitableContent,
        }));

  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return {
    id: `MK-${Date.now().toString().slice(-5)}`,
    createdAt: stamp,
    title: parsed.title || `梅山龙宫「${targetSegment}」精准自媒体营销方案`,
    targetSegment,
    sampleStats: {
      creatorCount: rawCreators.length,
      evaluableCreatorCount: evaluableCreators.length,
      visitorProfileCount: rawVisitors.length,
      simulatedCreatorCount,
      simulatedVisitorCount,
      hasConversionData: false,
    },
    recommendedCreators: finalCreators,
    campaignTheme: parsed.campaignTheme,
    shortVideoTopics: parsed.shortVideoTopics || [],
    contentIdeas: parsed.contentIdeas || [],
    distributionPlatforms: parsed.distributionPlatforms || [],
    evaluationMetrics: parsed.evaluationMetrics || [],
    contentAlignmentAnalysis: parsed.contentAlignmentAnalysis,
    uncertaintyAndTruthNotice: parsed.uncertaintyAndTruthNotice,
    saved: false,
  };
}

export async function generateComprehensiveDecisionReport(
  db: WorkbenchDatabase,
  params: {
    question: string;
    requestedScenario?: DecisionScenarioId;
    timeRange: TimeRangeOption;
    excludeSimulated: boolean;
  }
): Promise<ComprehensiveDecisionReport> {
  const question = String(params.question || '').trim();
  if (!question) {
    throw new Error('请输入景区管理决策问题或点击快捷问题。');
  }

  // Steps 1-4: Identify question, select tables, retrieve records, compute deterministic metrics
  const ctx = buildFourDimensionalContext(db, {
    question,
    requestedScenario: params.requestedScenario || 'auto',
    timeRange: params.timeRange || 'all',
    excludeSimulated: Boolean(params.excludeSimulated),
  });

  if (ctx.totalRetrieved === 0) {
    throw new Error('当前时间范围与真实性口径下，所选数据表暂无可用记录，请放宽筛选或在四类数据管理中心导入样本。');
  }

  const ai = getAiClient();

  const payload = {
    scenicSpot: `${db.rules.locationLabel} · ${db.rules.scenicName}`,
    decisionQuestion: question,
    scenario: ctx.routing.scenarioLabel,
    selectedTables: ctx.routing.selectedTables.map((t) => TABLE_DISPLAY_LABELS[t]),
    filterScope: {
      timeRange: params.timeRange,
      excludeSimulated: Boolean(params.excludeSimulated),
    },
    verifiedTableCounts: ctx.tableCounts,
    retrievedCounts: ctx.retrievedCounts,
    simulatedIncludedCounts: ctx.simulatedIncludedCounts,
    insufficientSampleTables: ctx.insufficientSampleTables,
    deterministicCrossAnalytics: ctx.crossAnalysis,
    retrievedEvidenceRecords: ctx.retrievedRecords,
  };

  const systemInstruction = `你是「梅山龙宫·智游运营」景区总控级AI综合运营决策顾问。你必须严格基于系统程序已计算的统计指标（deterministicCrossAnalytics）和真实检索到的四类数据记录（retrievedEvidenceRecords）回答管理者的决策问题。

严格真实性铁律：
1. 所有结论必须可以追溯到 retrievedEvidenceRecords 中的真实记录ID（如 PO-001、VR-001、VP-001、CR-001），严禁编造不存在的ID或任何未出现在 verifiedTableCounts / deterministicCrossAnalytics 中的统计数字。
2. 必须严格区分“相关关系”与“可能因果(待现场核查)”：问卷画像与OTA评价无同人ID关联，且缺乏曝光/核销/产能供给数据时，绝不可将相关性断言为确定因果，也不得编造营销转化率。
3. 若 insufficientSampleTables 非空或 simulatedIncludedCounts > 0，必须在 sampleLimitationNotice 中主动说明样本量局限性与模拟数据口径。
4. 必须完整输出以下10项结构化决策内容：
   (1) decisionQuestion: 决策问题
   (2) currentSituation: 当前情况（必须只引用真实统计指标）
   (3) dataBasisSummary: 数据依据综述
   (4) coreFindings: 核心发现数组（每项含 finding, relationType['相关关系'|'可能因果(待现场核查)'], evidenceRecordIds）
   (5) causeAnalysis: 原因分析（区分已观测数据关联与待核查运营成因）
   (6) actionRecommendations: 具体行动建议数组（3-5条，每条含 title, description, priority['P0-紧急'|'P1-高'|'P2-常规'], department['游船运营部'|'安全设施部'|'导览讲解组'|'票务与客流部'|'品牌营销部'], scenicZone, implementationCycle, evaluationMetrics, evidenceRecordIds）
   (7) overallPriority: 优先级总览说明
   (8) responsibleDepartments: 责任部门列表
   (9) implementationCycle: 总体实施周期安排
   (10) evaluationMetrics: 效果评估指标数组
5. 严格输出合法 JSON。`;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: systemInstruction,
    input: `请针对决策问题「${question}」，基于以下梅山龙宫动态检索的四类数据与交叉统计结果生成10要素结构化决策报告：\n${JSON.stringify(
      payload,
      null,
      2
    )}`,
    store: false,
    generation_config: { thinking_level: 'medium' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          decisionQuestion: { type: 'string' },
          currentSituation: { type: 'string' },
          dataBasisSummary: { type: 'string' },
          coreFindings: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                finding: { type: 'string' },
                relationType: {
                  type: 'string',
                  enum: ['相关关系', '可能因果(待现场核查)'],
                },
                evidenceRecordIds: { type: 'array', items: { type: 'string' } },
              },
              required: ['finding', 'relationType', 'evidenceRecordIds'],
            },
          },
          causeAnalysis: { type: 'string' },
          actionRecommendations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                description: { type: 'string' },
                priority: { type: 'string', enum: ['P0-紧急', 'P1-高', 'P2-常规'] },
                department: {
                  type: 'string',
                  enum: [
                    '游船运营部',
                    '安全设施部',
                    '导览讲解组',
                    '票务与客流部',
                    '品牌营销部',
                  ],
                },
                scenicZone: {
                  type: 'string',
                  enum: [
                    '洞口游客中心',
                    '龙宫大厅',
                    '地下河泛舟段',
                    '哪吒出世景点',
                    '碧水莲宫',
                    '溶洞主步道',
                    '景区全区',
                  ],
                },
                implementationCycle: { type: 'string' },
                evaluationMetrics: { type: 'array', items: { type: 'string' } },
                evidenceRecordIds: { type: 'array', items: { type: 'string' } },
              },
              required: [
                'title',
                'description',
                'priority',
                'department',
                'scenicZone',
                'implementationCycle',
                'evaluationMetrics',
                'evidenceRecordIds',
              ],
            },
          },
          overallPriority: { type: 'string' },
          responsibleDepartments: {
            type: 'array',
            items: {
              type: 'string',
              enum: ['游船运营部', '安全设施部', '导览讲解组', '票务与客流部', '品牌营销部'],
            },
          },
          implementationCycle: { type: 'string' },
          evaluationMetrics: { type: 'array', items: { type: 'string' } },
          sampleLimitationNotice: { type: 'string' },
        },
        required: [
          'title',
          'decisionQuestion',
          'currentSituation',
          'dataBasisSummary',
          'coreFindings',
          'causeAnalysis',
          'actionRecommendations',
          'overallPriority',
          'responsibleDepartments',
          'implementationCycle',
          'evaluationMetrics',
          'sampleLimitationNotice',
        ],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Gemini 模型未返回综合决策结构化内容，请重试。');
  }

  const parsed = JSON.parse(text) as {
    title: string;
    decisionQuestion: string;
    currentSituation: string;
    dataBasisSummary: string;
    coreFindings: Array<{
      finding: string;
      relationType: '相关关系' | '可能因果(待现场核查)';
      evidenceRecordIds: string[];
    }>;
    causeAnalysis: string;
    actionRecommendations: Array<{
      title: string;
      description: string;
      priority: 'P0-紧急' | 'P1-高' | 'P2-常规';
      department: OperationTaskRecord['department'];
      scenicZone: ScenicZone;
      implementationCycle: string;
      evaluationMetrics: string[];
      evidenceRecordIds: string[];
    }>;
    overallPriority: string;
    responsibleDepartments: OperationTaskRecord['department'][];
    implementationCycle: string;
    evaluationMetrics: string[];
    sampleLimitationNotice: string;
  };

  // Validate cited IDs strictly against retrieved records so zero fabricated IDs survive
  const filterValidIds = (ids: string[] | undefined) =>
    Array.from(new Set((ids || []).filter((id) => ctx.validRecordIds.has(id))));

  const allTraceableIds = new Set<string>();
  const coreFindings = (parsed.coreFindings || []).map((f) => {
    const verified = filterValidIds(f.evidenceRecordIds);
    verified.forEach((id) => allTraceableIds.add(id));
    return {
      finding: f.finding,
      relationType: f.relationType || '相关关系',
      evidenceRecordIds: verified,
    };
  });

  const actionRecommendations: DecisionActionItem[] = (parsed.actionRecommendations || []).map(
    (act, idx) => {
      const verified = filterValidIds(act.evidenceRecordIds);
      verified.forEach((id) => allTraceableIds.add(id));
      return {
        id: `ACT-${Date.now().toString().slice(-4)}-${idx + 1}`,
        title: act.title,
        description: act.description,
        priority: act.priority || 'P1-高',
        department: act.department || '品牌营销部',
        scenicZone: act.scenicZone || '景区全区',
        implementationCycle: act.implementationCycle || '14天内阶段推进',
        evaluationMetrics: act.evaluationMetrics || [],
        evidenceRecordIds: verified,
      };
    }
  );

  // Also ensure traceableRecordIds includes all cited IDs (or retrieved sample IDs if sparse)
  if (allTraceableIds.size === 0) {
    Array.from(ctx.validRecordIds)
      .slice(0, 8)
      .forEach((id) => allTraceableIds.add(id));
  }

  const depts = Array.from(
    new Set([
      ...(parsed.responsibleDepartments || []),
      ...actionRecommendations.map((a) => a.department),
    ])
  );

  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return {
    id: `DC-${Date.now().toString().slice(-5)}`,
    createdAt: stamp,
    title: parsed.title || `梅山龙宫AI综合决策报告：${question.slice(0, 24)}`,
    scenario: ctx.routing.scenario,
    scenarioLabel: ctx.routing.scenarioLabel,
    selectedTables: ctx.routing.selectedTables,
    decisionQuestion: parsed.decisionQuestion || question,
    currentSituation: parsed.currentSituation,
    dataBasis: {
      summary: parsed.dataBasisSummary,
      tableCounts: ctx.tableCounts,
      retrievedCounts: ctx.retrievedCounts,
      simulatedIncludedCounts: ctx.simulatedIncludedCounts,
      traceableRecordIds: Array.from(allTraceableIds),
    },
    coreFindings,
    causeAnalysis: parsed.causeAnalysis,
    actionRecommendations,
    overallPriority: parsed.overallPriority,
    responsibleDepartments: depts,
    implementationCycle: parsed.implementationCycle,
    evaluationMetrics: parsed.evaluationMetrics || [],
    sampleLimitationNotice: parsed.sampleLimitationNotice,
    pipelineTrace: ctx.pipelineTrace,
    saved: false,
  };
}

export async function generateTaskAiReviewReport(
  db: WorkbenchDatabase,
  params: {
    taskId: string;
    topicOverride?: ExperienceTopicCategory | '全部话题';
    excludeSimulated: boolean;
    windowDays?: number;
  }
): Promise<TaskReviewReport> {
  const task = (db.tracked_operation_tasks || []).find((t) => t.task_id === params.taskId);
  if (!task) {
    throw new Error(`未找到运营任务 ${params.taskId}`);
  }

  const comparison = computeTaskEffectComparison(
    task,
    {
      opinions: db.public_opinion || [],
      reviews: db.visitor_reviews || [],
      profiles: db.visitor_profiles || [],
    },
    {
      topicOverride: params.topicOverride,
      excludeSimulated: Boolean(params.excludeSimulated),
      windowDays: params.windowDays ?? 21,
    }
  );

  const validCitationIds = new Set([
    ...comparison.pre.recordIds,
    ...comparison.post.recordIds,
    ...(task.evidence_ids || []),
  ]);

  const preRecords = [
    ...(db.public_opinion || []).filter((o) => comparison.pre.recordIds.includes(o.id)),
    ...(db.visitor_reviews || []).filter((r) => comparison.pre.recordIds.includes(r.id)),
  ];
  const postRecords = [
    ...(db.public_opinion || []).filter((o) => comparison.post.recordIds.includes(o.id)),
    ...(db.visitor_reviews || []).filter((r) => comparison.post.recordIds.includes(r.id)),
  ];

  const payload = {
    task,
    strictScopeComparison: comparison,
    preWindowRecords: preRecords,
    postWindowRecords: postRecords,
  };

  const ai = getAiClient();

  const systemInstruction = `你是梅山龙宫景区运营整改效果复盘专家。你必须严格基于任务实际执行记录（execution_notes / execution_logs）和程序在同口径（同一话题、同一数据来源、对称时间窗口）下计算的整改前后对比指标（strictScopeComparison）生成客观复盘。

严格规则：
1. 必须完整输出以下5项内容：
   (1) taskExecutionSummary：任务执行情况；
   (2) metricChangesSummary：指标变化（严格引用 strictScopeComparison 中的真实数字，禁止编造任何数字）；
   (3) isExpectedOutcomeReached：是否达到预期，只能从 ['达到预期', '部分改善', '未达预期', '无法判断效果'] 中选一；
   (4) unresolvedIssues：尚未解决的问题数组；
   (5) nextStepRecommendations：下一步建议数组。
2. 关键真实性铁律：当 strictScopeComparison.hasEnoughData 为 false 时，isExpectedOutcomeReached 必须严格输出 "无法判断效果"，并明确说明前后窗口样本不足的具体原因，绝不可主观推断“达到预期”或“有效”。
3. citationRecordIds 只能引用真实存在于 preWindowRecords / postWindowRecords 中的记录ID。
4. 严格输出合法 JSON。`;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: systemInstruction,
    input: `请基于以下梅山龙宫任务执行记录及同口径整改前后对比数据生成效果复盘报告：\n${JSON.stringify(
      payload,
      null,
      2
    )}`,
    store: false,
    generation_config: { thinking_level: 'medium' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          taskExecutionSummary: { type: 'string' },
          metricChangesSummary: { type: 'string' },
          isExpectedOutcomeReached: {
            type: 'string',
            enum: ['达到预期', '部分改善', '未达预期', '无法判断效果'],
          },
          unresolvedIssues: { type: 'array', items: { type: 'string' } },
          nextStepRecommendations: { type: 'array', items: { type: 'string' } },
          citationRecordIds: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'taskExecutionSummary',
          'metricChangesSummary',
          'isExpectedOutcomeReached',
          'unresolvedIssues',
          'nextStepRecommendations',
          'citationRecordIds',
        ],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Gemini 模型未返回任务效果复盘结构化内容，请重试。');
  }

  const parsed = JSON.parse(text) as {
    taskExecutionSummary: string;
    metricChangesSummary: string;
    isExpectedOutcomeReached: TaskReviewReport['isExpectedOutcomeReached'];
    unresolvedIssues: string[];
    nextStepRecommendations: string[];
    citationRecordIds: string[];
  };

  // Hard deterministic override: insufficient data MUST strictly report 无法判断效果
  const enforcedOutcome: TaskReviewReport['isExpectedOutcomeReached'] =
    !comparison.hasEnoughData
      ? '无法判断效果'
      : parsed.isExpectedOutcomeReached || '部分改善';

  const verifiedCitations = Array.from(
    new Set((parsed.citationRecordIds || []).filter((id) => validCitationIds.has(id)))
  );

  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return {
    id: `RV-${Date.now().toString().slice(-5)}`,
    createdAt: stamp,
    task_id: task.task_id,
    task_title: task.task_title,
    scopeSummary: {
      topicCategory: comparison.topicCategory,
      excludeSimulated: comparison.excludeSimulated,
      preWindow: `${comparison.pre.startDate} ~ ${comparison.pre.endDate}`,
      postWindow: `${comparison.post.startDate} ~ ${comparison.post.endDate}`,
      preSampleCount: comparison.pre.totalFeedbackCount,
      postSampleCount: comparison.post.totalFeedbackCount,
      hasEnoughData: comparison.hasEnoughData,
    },
    taskExecutionSummary: parsed.taskExecutionSummary,
    metricChangesSummary: !comparison.hasEnoughData
      ? `${comparison.insufficiencyReason} ${parsed.metricChangesSummary}`
      : parsed.metricChangesSummary,
    isExpectedOutcomeReached: enforcedOutcome,
    unresolvedIssues: parsed.unresolvedIssues || [],
    nextStepRecommendations: parsed.nextStepRecommendations || [],
    citationRecordIds:
      verifiedCitations.length > 0
        ? verifiedCitations
        : [...comparison.pre.recordIds, ...comparison.post.recordIds],
    saved: false,
  };
}





