export type DataOriginType = '真实公开数据' | '问卷数据' | '公开报告数据' | '模拟数据';

export type TimeRangeOption = '7d' | '30d' | '90d' | 'all';

export type NavTabId =
  | 'overview'
  | 'knowledge'
  | 'flow'
  | 'judgment'
  | 'data-center'
  | 'experience-diagnosis'
  | 'demand-insight'
  | 'marketing-decision'
  | 'ai-decision-center'
  | 'task-tracking'
  | 'rules';

export type FourDataTableName =
  | 'public_opinion'
  | 'visitor_reviews'
  | 'visitor_profiles'
  | 'creator_profiles';

export type ScenicZone =
  | '洞口游客中心'
  | '龙宫大厅'
  | '地下河泛舟段'
  | '哪吒出世景点'
  | '碧水莲宫'
  | '溶洞主步道'
  | '景区全区';

/**
 * 01 知识层：游客反馈证据表（Phase 1 保留）
 */
export interface EvidenceRecord {
  id: string;
  date: string;
  channel: string;
  zone: ScenicZone;
  category: '排队拥堵' | '路面湿滑' | '灯光导览' | '交通配套' | '景观体验';
  summary: string;
  sentiment: '正面' | '中性' | '负面';
  dataOrigin: DataOriginType;
}

/**
 * 02 流程层：运营整改任务表（Phase 1 保留）
 */
export interface OperationTaskRecord {
  id: string;
  title: string;
  evidenceIds: string[];
  department: '游船运营部' | '安全设施部' | '导览讲解组' | '票务与客流部' | '品牌营销部';
  owner: string;
  dueDate: string;
  status: '待审核' | '执行中' | '已完成' | '已复盘';
  progressNote: string;
}

/**
 * 03 判断层：周度指标与决策复盘表（Phase 1 保留）
 */
export interface WeeklyJudgmentRecord {
  weekId: string;
  queueAlertCount: number;
  safetyGuideNegRate: number;
  otaAvgScore: number;
  linkedTaskId: string;
  conclusion: '显著有效' | '部分改善' | '待观察' | '需调整方案';
  nextDecision: string;
}

export interface GovernanceRules {
  scenicName: string;
  locationLabel: string;
  targetUserRole: string;
  weeklyRoutine: string;
  maintainerRule: string;
  updateCadenceRule: string;
  completionStandardRule: string;
  queueThreshold: number;
  negRateThreshold: number;
  otaTargetScore: number;
  excludeSimulatedByDefault: boolean;
}

export interface AiDiagnosisDraft {
  id: string;
  createdAt: string;
  sampleCount: number;
  dateRange: string;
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
}

/**
 * Phase 2 四类核心数据库
 */

// 1. 舆情数据库 public_opinion
export interface PublicOpinionRecord {
  id: string;
  platform: string;
  publish_time: string;
  content: string;
  topic: string;
  sentiment: '正面' | '中性' | '负面';
  likes: number;
  comments: number;
  shares: number;
  source_url: string;
  data_type: DataOriginType;
  created_at: string;
}

// 2. 游客评价数据库 visitor_reviews
export interface VisitorReviewRecord {
  id: string;
  platform: string;
  review_time: string;
  rating: number;
  review_content: string;
  experience_type: string;
  sentiment: '正面' | '中性' | '负面';
  problem_tag: string;
  source_url: string;
  data_type: DataOriginType;
  created_at: string;
}

// 3. 游客画像数据库 visitor_profiles
export interface VisitorProfileRecord {
  id: string;
  age_group: string;
  origin_city: string;
  travel_type: string;
  travel_companion: string;
  travel_purpose: string;
  interest_tags: string;
  information_channel: string;
  satisfaction: number;
  survey_time: string;
  data_type: DataOriginType;
}

// 4. 自媒体画像数据库 creator_profiles
export interface CreatorProfileRecord {
  id: string;
  account_name: string;
  platform: string;
  follower_count: number;
  creator_type: string;
  content_tags: string;
  average_likes: number;
  average_comments: number;
  average_shares: number;
  audience_profile: string;
  account_url: string;
  data_type: DataOriginType;
}

export type FourTableRecord =
  | PublicOpinionRecord
  | VisitorReviewRecord
  | VisitorProfileRecord
  | CreatorProfileRecord;

export interface FailedImportRow {
  rowNumber: number;
  rawRow: Record<string, unknown>;
  reason: string;
}

export type ExperienceTopicCategory =
  | '游览指引'
  | '交通接驳'
  | '服务质量'
  | '设施环境'
  | '文化讲解'
  | '景观体验';

export interface PriorityWeightConfig {
  frequency: number;
  negativeRate: number;
  spreadHeat: number;
  urgency: number;
}

export interface AiDiagnosisIssueItem {
  rank: number;
  issueTitle: string;
  sampleCount: number;
  evidenceCitations: Array<{
    recordId: string;
    sourceTable: 'public_opinion' | 'visitor_reviews';
    platform: string;
    publishTime: string;
    snippet: string;
    dataType: DataOriginType;
  }>;
  possibleCauses: string;
  affectedDimensions: string[];
  verificationMethods: string;
  rectificationMeasures: string;
  responsibleDepartment:
    | '游船运营部'
    | '安全设施部'
    | '导览讲解组'
    | '票务与客流部'
    | '品牌营销部';
  priority: '高' | '中' | '低';
}

export interface ExperienceDiagnosisReport {
  id: string;
  createdAt: string;
  title: string;
  filtersSnapshot: {
    timeRange: TimeRangeOption;
    platform: string;
    topicCategory: string;
    sentiment: string;
    excludeSimulated: boolean;
  };
  sampleStats: {
    opinionCount: number;
    reviewCount: number;
    totalSamples: number;
    negativeCount: number;
    simulatedIncluded: boolean;
    insufficientEvidence: boolean;
  };
  executiveSummary: string;
  rectificationPlanSummary: string;
  topIssues: AiDiagnosisIssueItem[];
  saved?: boolean;
}

export type VisitorSegmentName =
  | '青年游客'
  | '亲子家庭游客'
  | '中老年游客'
  | '文化探索型游客'
  | '自然观光型游客'
  | '其他待归类客群';

export type ScenicResourceProduct =
  | '溶洞观光'
  | '地下河景观'
  | '喀斯特地貌'
  | '地质科普'
  | '自然摄影'
  | '地方文化体验';

export interface DemandSegmentSummaryAi {
  segmentName: string;
  sampleCount: number;
  primaryInterests: string;
  experienceNeedDifferences: string;
  existingServiceIssues: string;
  recommendedProductDirections: string;
  serviceImprovementSuggestions: string;
  citationProfileIds: string[];
  citationReviewIds: string[];
}

export interface DemandInsightReport {
  id: string;
  createdAt: string;
  title: string;
  filtersSnapshot: {
    timeRange: TimeRangeOption;
    segment: string;
    channel: string;
    excludeSimulated: boolean;
    segmentationMode: 'balanced' | 'purpose_first' | 'demographic_first';
  };
  sampleStats: {
    profileCount: number;
    reviewCount: number;
    simulatedProfileCount: number;
    simulatedReviewCount: number;
    insufficientEvidence: boolean;
  };
  mainSegmentsOverview: string;
  segmentDetails: DemandSegmentSummaryAi[];
  potentialOpportunitiesSummary: string;
  dataEvidenceAndUncertainty: string;
  saved?: boolean;
}

export type CreatorContentCategory =
  | '旅游攻略'
  | '自然摄影'
  | '地质科普'
  | '亲子旅游'
  | '地方文化'
  | '综合文旅';

export interface MarketingCampaignPlanReport {
  id: string;
  createdAt: string;
  title: string;
  targetSegment: string;
  sampleStats: {
    creatorCount: number;
    evaluableCreatorCount: number;
    visitorProfileCount: number;
    simulatedCreatorCount: number;
    simulatedVisitorCount: number;
    hasConversionData: false;
  };
  recommendedCreators: Array<{
    creatorId: string;
    accountName: string;
    platform: string;
    matchScore: number | null;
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
  saved?: boolean;
}

export type DecisionScenarioId = 'auto' | 'A' | 'B' | 'C' | 'D';

export interface DecisionPipelineStepLog {
  stepNumber: number;
  title: string;
  detail: string;
}

export interface DecisionCoreFinding {
  finding: string;
  relationType: '相关关系' | '可能因果(待现场核查)';
  evidenceRecordIds: string[];
}

export interface DecisionActionItem {
  id: string;
  title: string;
  description: string;
  priority: 'P0-紧急' | 'P1-高' | 'P2-常规';
  department: OperationTaskRecord['department'];
  scenicZone: ScenicZone;
  implementationCycle: string;
  evaluationMetrics: string[];
  evidenceRecordIds: string[];
  convertedTaskId?: string;
}

export interface ComprehensiveDecisionReport {
  id: string;
  createdAt: string;
  updatedAt?: string;
  title: string;
  scenario: Exclude<DecisionScenarioId, 'auto'>;
  scenarioLabel: string;
  selectedTables: FourDataTableName[];
  decisionQuestion: string;
  currentSituation: string;
  dataBasis: {
    summary: string;
    tableCounts: Record<FourDataTableName, number>;
    retrievedCounts: Record<FourDataTableName, number>;
    simulatedIncludedCounts: Record<FourDataTableName, number>;
    traceableRecordIds: string[];
  };
  coreFindings: DecisionCoreFinding[];
  causeAnalysis: string;
  actionRecommendations: DecisionActionItem[];
  overallPriority: string;
  responsibleDepartments: OperationTaskRecord['department'][];
  implementationCycle: string;
  evaluationMetrics: string[];
  sampleLimitationNotice: string;
  pipelineTrace: DecisionPipelineStepLog[];
  saved?: boolean;
}

export type TrackedTaskStatus = '待审核' | '待处理' | '处理中' | '已完成' | '待复盘';

export interface TaskExecutionLogItem {
  id: string;
  timestamp: string;
  operator: string;
  progressPct: number;
  note: string;
}

export interface TrackedOperationTask {
  task_id: string;
  task_title: string;
  task_description: string;
  source_report_id: string;
  department: OperationTaskRecord['department'];
  priority: 'P0-紧急' | 'P1-高' | 'P2-常规';
  start_date: string;
  due_date: string;
  status: TrackedTaskStatus;
  execution_notes: string;
  completion_time: string;
  review_result: string;
  // Auxiliary metadata for consistent pre/post tracking & cross-module sync
  progress_pct?: number;
  topic_category?: ExperienceTopicCategory | '全部话题';
  scenic_zone?: ScenicZone;
  evidence_ids?: string[];
  execution_logs?: TaskExecutionLogItem[];
  linked_flow_task_id?: string;
}

export interface TaskReviewReport {
  id: string;
  createdAt: string;
  task_id: string;
  task_title: string;
  scopeSummary: {
    topicCategory: string;
    excludeSimulated: boolean;
    preWindow: string;
    postWindow: string;
    preSampleCount: number;
    postSampleCount: number;
    hasEnoughData: boolean;
  };
  taskExecutionSummary: string;
  metricChangesSummary: string;
  isExpectedOutcomeReached: '达到预期' | '部分改善' | '未达预期' | '无法判断效果';
  unresolvedIssues: string[];
  nextStepRecommendations: string[];
  citationRecordIds: string[];
  saved?: boolean;
}

export interface WorkbenchDatabase {
  // Phase 1 核心三表与规则
  evidence_records: EvidenceRecord[];
  operation_tasks: OperationTaskRecord[];
  weekly_judgments: WeeklyJudgmentRecord[];
  rules: GovernanceRules;
  latest_ai_draft?: AiDiagnosisDraft | null;
  // Phase 2 四类统一数据库
  public_opinion: PublicOpinionRecord[];
  visitor_reviews: VisitorReviewRecord[];
  visitor_profiles: VisitorProfileRecord[];
  creator_profiles: CreatorProfileRecord[];
  data_updated_at?: Record<FourDataTableName, string>;
  // Phase 3 游客体验诊断配置与报告留存
  priority_weights?: PriorityWeightConfig;
  experience_diagnosis_reports?: ExperienceDiagnosisReport[];
  // Phase 4 游客需求洞察报告与自定义客群归类覆盖
  demand_insight_reports?: DemandInsightReport[];
  profile_segment_overrides?: Record<string, VisitorSegmentName>;
  // Phase 5 精准营销决策方案留存
  marketing_campaign_plans?: MarketingCampaignPlanReport[];
  // Phase 6 AI综合决策中心报告留存
  comprehensive_decision_reports?: ComprehensiveDecisionReport[];
  // Phase 7 运营任务与效果追踪中心
  tracked_operation_tasks?: TrackedOperationTask[];
  task_review_reports?: TaskReviewReport[];
}
