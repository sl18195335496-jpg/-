import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AiDiagnosisDraft,
  ComprehensiveDecisionReport,
  DataOriginType,
  DecisionActionItem,
  DecisionScenarioId,
  DemandInsightReport,
  EvidenceRecord,
  ExperienceDiagnosisReport,
  ExperienceTopicCategory,
  FailedImportRow,
  FourDataTableName,
  GovernanceRules,
  MarketingCampaignPlanReport,
  NavTabId,
  OperationTaskRecord,
  PriorityWeightConfig,
  ScenicZone,
  TaskReviewReport,
  TimeRangeOption,
  TrackedOperationTask,
  TrackedTaskStatus,
  VisitorSegmentName,
  WeeklyJudgmentRecord,
  WorkbenchDatabase,
} from '../types/workbench';
import type { SegmentationMode } from '../utils/demandAnalytics';

interface WorkbenchContextValue {
  db: WorkbenchDatabase | null;
  filteredEvidence: EvidenceRecord[];
  tasks: OperationTaskRecord[];
  judgments: WeeklyJudgmentRecord[];
  loading: boolean;
  aiLoading: boolean;
  experienceAiLoading: boolean;
  demandAiLoading: boolean;
  marketingAiLoading: boolean;
  decisionAiLoading: boolean;
  taskReviewAiLoading: boolean;
  error: string | null;
  toast: string | null;
  activeTab: NavTabId;
  setActiveTab: (tab: NavTabId) => void;
  timeRange: TimeRangeOption;
  setTimeRange: (range: TimeRangeOption) => void;
  excludeSimulated: boolean;
  setExcludeSimulated: (val: boolean) => void;
  selectedZone: ScenicZone | '全部区域';
  setSelectedZone: (zone: ScenicZone | '全部区域') => void;
  inspectedEvidenceId: string | null;
  setInspectedEvidenceId: (id: string | null) => void;
  runAiDiagnosis: (focusTopic?: string) => Promise<AiDiagnosisDraft | null>;
  importEvidence: (
    records: Record<string, unknown>[],
    defaultOrigin: DataOriginType
  ) => Promise<number>;
  deleteEvidence: (id: string) => Promise<boolean>;
  createTask: (payload: Partial<OperationTaskRecord>) => Promise<boolean>;
  updateTask: (id: string, patch: Partial<OperationTaskRecord>) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  upsertJudgment: (record: WeeklyJudgmentRecord) => Promise<boolean>;
  saveRules: (patch: Partial<GovernanceRules>) => Promise<boolean>;
  importFourData: (
    table: FourDataTableName,
    rows: Array<{ rowNumber: number; mapped: Record<string, unknown>; raw: Record<string, unknown> }>
  ) => Promise<{ insertedCount: number; failedRows: FailedImportRow[] } | null>;
  createFourRecord: (
    table: FourDataTableName,
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; error?: string }>;
  updateFourRecord: (
    table: FourDataTableName,
    id: string,
    patch: Record<string, unknown>
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteFourRecord: (table: FourDataTableName, id: string) => Promise<boolean>;
  runExperienceAiDiagnosis: (params: {
    timeRange: TimeRangeOption;
    platform: string;
    topicCategory: string;
    sentiment: string;
    excludeSimulated: boolean;
    weights: PriorityWeightConfig;
    focusMode: 'diagnosis' | 'rectification';
  }) => Promise<ExperienceDiagnosisReport | null>;
  saveExperienceWeights: (weights: PriorityWeightConfig) => Promise<boolean>;
  saveExperienceReport: (
    report: ExperienceDiagnosisReport
  ) => Promise<ExperienceDiagnosisReport | null>;
  deleteExperienceReport: (id: string) => Promise<boolean>;
  runDemandAiInsight: (params: {
    timeRange: TimeRangeOption;
    segment: string;
    channel: string;
    excludeSimulated: boolean;
    segmentationMode: SegmentationMode;
  }) => Promise<DemandInsightReport | null>;
  saveDemandSegmentOverride: (
    profileId: string,
    segment: VisitorSegmentName | null
  ) => Promise<boolean>;
  saveDemandInsight: (report: DemandInsightReport) => Promise<DemandInsightReport | null>;
  deleteDemandInsight: (id: string) => Promise<boolean>;
  runMarketingAiPlan: (params: {
    targetSegment: string;
    excludeSimulated: boolean;
    platformFilter?: string;
    categoryFilter?: string;
  }) => Promise<MarketingCampaignPlanReport | null>;
  saveMarketingPlan: (
    plan: MarketingCampaignPlanReport
  ) => Promise<MarketingCampaignPlanReport | null>;
  deleteMarketingPlan: (id: string) => Promise<boolean>;
  runComprehensiveDecision: (params: {
    question: string;
    requestedScenario?: DecisionScenarioId;
    timeRange: TimeRangeOption;
    excludeSimulated: boolean;
  }) => Promise<ComprehensiveDecisionReport | null>;
  saveDecisionReport: (
    report: ComprehensiveDecisionReport
  ) => Promise<ComprehensiveDecisionReport | null>;
  deleteDecisionReport: (id: string) => Promise<boolean>;
  convertDecisionActionsToTasks: (
    reportId: string | undefined,
    actions: DecisionActionItem[]
  ) => Promise<{ createdTasks: OperationTaskRecord[] } | null>;
  createTrackedTask: (payload: Partial<TrackedOperationTask>) => Promise<TrackedOperationTask | null>;
  updateTrackedTask: (
    taskId: string,
    patch: Partial<TrackedOperationTask>
  ) => Promise<boolean>;
  appendTrackedTaskLog: (
    taskId: string,
    payload: {
      operator: string;
      progressPct: number;
      note: string;
      nextStatus?: TrackedTaskStatus;
    }
  ) => Promise<boolean>;
  deleteTrackedTask: (taskId: string) => Promise<boolean>;
  runTaskAiReview: (params: {
    taskId: string;
    topicOverride?: ExperienceTopicCategory | '全部话题';
    excludeSimulated: boolean;
    windowDays?: number;
  }) => Promise<TaskReviewReport | null>;
  saveTaskReviewReport: (report: TaskReviewReport) => Promise<TaskReviewReport | null>;
  deleteTaskReviewReport: (id: string) => Promise<boolean>;
  resetDatabase: () => Promise<boolean>;
  clearError: () => void;
  notify: (msg: string) => void;
}

const WorkbenchContext = createContext<WorkbenchContextValue | null>(null);

function isWithinRange(dateStr: string, range: TimeRangeOption): boolean {
  if (range === 'all' || !dateStr) return true;
  const ref = new Date('2026-12-17T23:59:59Z').getTime();
  const target = new Date(dateStr + 'T12:00:00Z').getTime();
  if (Number.isNaN(target)) return true;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  return ref - target <= days * 24 * 60 * 60 * 1000;
}

export const WorkbenchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<WorkbenchDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [experienceAiLoading, setExperienceAiLoading] = useState(false);
  const [demandAiLoading, setDemandAiLoading] = useState(false);
  const [marketingAiLoading, setMarketingAiLoading] = useState(false);
  const [decisionAiLoading, setDecisionAiLoading] = useState(false);
  const [taskReviewAiLoading, setTaskReviewAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<NavTabId>('overview');
  const [timeRange, setTimeRange] = useState<TimeRangeOption>('30d');
  const [excludeSimulated, setExcludeSimulated] = useState<boolean>(false);
  const [selectedZone, setSelectedZone] = useState<ScenicZone | '全部区域'>('全部区域');
  const [inspectedEvidenceId, setInspectedEvidenceId] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const fetchDb = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/data');
      if (!res.ok) throw new Error('无法读取梅山龙宫三层工作台数据库');
      const data = (await res.json()) as WorkbenchDatabase;
      setDb(data);
      setExcludeSimulated(Boolean(data.rules?.excludeSimulatedByDefault));
    } catch (err) {
      setError(err instanceof Error ? err.message : '数据加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDb();
  }, [fetchDb]);

  const filteredEvidence = useMemo(() => {
    if (!db) return [];
    return db.evidence_records.filter((r) => {
      if (excludeSimulated && r.dataOrigin === '模拟数据') return false;
      if (!isWithinRange(r.date, timeRange)) return false;
      if (selectedZone !== '全部区域' && r.zone !== selectedZone) return false;
      return true;
    });
  }, [db, excludeSimulated, timeRange, selectedZone]);

  const tasks = useMemo(() => db?.operation_tasks ?? [], [db]);
  const judgments = useMemo(() => db?.weekly_judgments ?? [], [db]);

  const runAiDiagnosis = useCallback(
    async (focusTopic?: string) => {
      try {
        setAiLoading(true);
        setError(null);
        const res = await fetch('/api/ai/diagnose', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ timeRange, excludeSimulated, focusTopic }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI 证据归因失败');
        setDb(data.db);
        notify('Gemini 已完成知识层证据归因并生成流程层任务草案');
        return data.draft as AiDiagnosisDraft;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'AI 分析异常');
        return null;
      } finally {
        setAiLoading(false);
      }
    },
    [timeRange, excludeSimulated, notify]
  );

  const importEvidence = useCallback(
    async (records: Record<string, unknown>[], defaultOrigin: DataOriginType) => {
      try {
        const res = await fetch('/api/evidence/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ records, defaultOrigin }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '导入证据失败');
        setDb(data.db);
        notify(`已写入 ${data.insertedCount} 条证据至 01 知识层`);
        return data.insertedCount as number;
      } catch (err) {
        setError(err instanceof Error ? err.message : '导入失败');
        return 0;
      }
    },
    [notify]
  );

  const deleteEvidence = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/evidence/${encodeURIComponent(id)}`, { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '删除失败');
        setDb(data.db);
        notify(`已移除证据 ${id}`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除失败');
        return false;
      }
    },
    [notify]
  );

  const createTask = useCallback(
    async (payload: Partial<OperationTaskRecord>) => {
      try {
        const res = await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '创建任务失败');
        setDb(data.db);
        notify(`已在 02 流程层建立任务 ${data.task.id}`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '创建任务失败');
        return false;
      }
    },
    [notify]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<OperationTaskRecord>) => {
      try {
        const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '更新任务失败');
        setDb(data.db);
        notify(`已更新任务 ${id}`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '更新任务失败');
        return false;
      }
    },
    [notify]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '删除任务失败');
        setDb(data.db);
        notify(`已删除任务 ${id}`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除任务失败');
        return false;
      }
    },
    [notify]
  );

  const upsertJudgment = useCallback(
    async (record: WeeklyJudgmentRecord) => {
      try {
        const res = await fetch('/api/judgments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '保存周度复盘失败');
        setDb(data.db);
        notify(`已更新 ${record.weekId} 判断层复盘记录`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存失败');
        return false;
      }
    },
    [notify]
  );

  const saveRules = useCallback(
    async (patch: Partial<GovernanceRules>) => {
      try {
        const res = await fetch('/api/rules', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '保存规则失败');
        setDb(data.db);
        if (typeof patch.excludeSimulatedByDefault === 'boolean') {
          setExcludeSimulated(patch.excludeSimulatedByDefault);
        }
        notify('工作台运行规则与阈值已保存');
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存失败');
        return false;
      }
    },
    [notify]
  );

  const importFourData = useCallback(
    async (
      table: FourDataTableName,
      rows: Array<{ rowNumber: number; mapped: Record<string, unknown>; raw: Record<string, unknown> }>
    ) => {
      try {
        const res = await fetch(`/api/four-data/${table}/import`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rows }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '批量导入失败');
        setDb(data.db);
        notify(`已成功导入 ${data.insertedCount} 条至 ${table} 并同步统一数据层`);
        return {
          insertedCount: data.insertedCount as number,
          failedRows: (data.failedRows || []) as FailedImportRow[],
        };
      } catch (err) {
        setError(err instanceof Error ? err.message : '导入失败');
        return null;
      }
    },
    [notify]
  );

  const createFourRecord = useCallback(
    async (table: FourDataTableName, payload: Record<string, unknown>) => {
      try {
        const res = await fetch(`/api/four-data/${table}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || '新增记录失败' };
        }
        setDb(data.db);
        notify(`已在 ${table} 新增记录 ${data.record?.id || ''}`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : '新增记录失败' };
      }
    },
    [notify]
  );

  const updateFourRecord = useCallback(
    async (table: FourDataTableName, id: string, patch: Record<string, unknown>) => {
      try {
        const res = await fetch(`/api/four-data/${table}/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || '更新记录失败' };
        }
        setDb(data.db);
        notify(`已更新 ${table} 记录 ${id}`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : '更新记录失败' };
      }
    },
    [notify]
  );

  const deleteFourRecord = useCallback(
    async (table: FourDataTableName, id: string) => {
      try {
        const res = await fetch(`/api/four-data/${table}/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '删除记录失败');
        setDb(data.db);
        notify(`已删除 ${table} 记录 ${id}`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除失败');
        return false;
      }
    },
    [notify]
  );

  const runExperienceAiDiagnosis = useCallback(
    async (params: {
      timeRange: TimeRangeOption;
      platform: string;
      topicCategory: string;
      sentiment: string;
      excludeSimulated: boolean;
      weights: PriorityWeightConfig;
      focusMode: 'diagnosis' | 'rectification';
    }) => {
      try {
        setExperienceAiLoading(true);
        setError(null);
        const res = await fetch('/api/ai/experience-diagnose', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '体验诊断 AI 分析失败');
        notify('Gemini 已生成结构化游客体验诊断报告');
        return data.report as ExperienceDiagnosisReport;
      } catch (err) {
        setError(err instanceof Error ? err.message : '体验诊断异常');
        return null;
      } finally {
        setExperienceAiLoading(false);
      }
    },
    [notify]
  );

  const saveExperienceWeights = useCallback(
    async (weights: PriorityWeightConfig) => {
      try {
        const res = await fetch('/api/experience-weights', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(weights),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '保存权重配置失败');
        setDb(data.db);
        notify('问题优先级权重参数已保存');
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存失败');
        return false;
      }
    },
    [notify]
  );

  const saveExperienceReport = useCallback(
    async (report: ExperienceDiagnosisReport) => {
      try {
        const res = await fetch('/api/experience-reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(report),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '保存诊断报告失败');
        setDb(data.db);
        notify(`已存档体验诊断报告 ${data.report.id}`);
        return data.report as ExperienceDiagnosisReport;
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存报告失败');
        return null;
      }
    },
    [notify]
  );

  const deleteExperienceReport = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/experience-reports/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '删除报告失败');
        setDb(data.db);
        notify(`已删除诊断报告 ${id}`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除报告失败');
        return false;
      }
    },
    [notify]
  );

  const runDemandAiInsight = useCallback(
    async (params: {
      timeRange: TimeRangeOption;
      segment: string;
      channel: string;
      excludeSimulated: boolean;
      segmentationMode: SegmentationMode;
    }) => {
      try {
        setDemandAiLoading(true);
        setError(null);
        const res = await fetch('/api/ai/demand-diagnose', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI 客群分析失败');
        notify('Gemini 已生成梅山龙宫客群与需求匹配洞察报告');
        return data.report as DemandInsightReport;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'AI 客群分析异常');
        return null;
      } finally {
        setDemandAiLoading(false);
      }
    },
    [notify]
  );

  const saveDemandSegmentOverride = useCallback(
    async (profileId: string, segment: VisitorSegmentName | null) => {
      try {
        const res = await fetch('/api/demand-segment-override', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profileId, segment }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '调整客群归类失败');
        setDb(data.db);
        notify(`已调整画像 ${profileId} 客群归类`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存归类失败');
        return false;
      }
    },
    [notify]
  );

  const saveDemandInsight = useCallback(
    async (report: DemandInsightReport) => {
      try {
        const res = await fetch('/api/demand-reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(report),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '保存客群报告失败');
        setDb(data.db);
        notify(`已存档客群洞察报告 ${data.report.id}`);
        return data.report as DemandInsightReport;
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存报告失败');
        return null;
      }
    },
    [notify]
  );

  const deleteDemandInsight = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/demand-reports/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '删除客群报告失败');
        setDb(data.db);
        notify(`已删除客群报告 ${id}`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除失败');
        return false;
      }
    },
    [notify]
  );

  const runMarketingAiPlan = useCallback(
    async (params: {
      targetSegment: string;
      excludeSimulated: boolean;
      platformFilter?: string;
      categoryFilter?: string;
    }) => {
      try {
        setMarketingAiLoading(true);
        setError(null);
        const res = await fetch('/api/ai/marketing-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI 营销方案生成失败');
        notify('Gemini 已生成梅山龙宫精准营销推广方案');
        return data.plan as MarketingCampaignPlanReport;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'AI 营销方案生成异常');
        return null;
      } finally {
        setMarketingAiLoading(false);
      }
    },
    [notify]
  );

  const saveMarketingPlan = useCallback(
    async (plan: MarketingCampaignPlanReport) => {
      try {
        const res = await fetch('/api/marketing-plans', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(plan),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '保存营销方案失败');
        setDb(data.db);
        notify(`已存档营销方案 ${data.plan.id}`);
        return data.plan as MarketingCampaignPlanReport;
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存营销方案失败');
        return null;
      }
    },
    [notify]
  );

  const deleteMarketingPlan = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/marketing-plans/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '删除营销方案失败');
        setDb(data.db);
        notify(`已删除营销方案 ${id}`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除营销方案失败');
        return false;
      }
    },
    [notify]
  );

  const runComprehensiveDecision = useCallback(
    async (params: {
      question: string;
      requestedScenario?: DecisionScenarioId;
      timeRange: TimeRangeOption;
      excludeSimulated: boolean;
    }) => {
      try {
        setDecisionAiLoading(true);
        setError(null);
        const res = await fetch('/api/ai/decision-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI 综合决策分析失败');
        notify('Gemini 已生成10要素梅山龙宫综合运营决策报告');
        return data.report as ComprehensiveDecisionReport;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'AI 综合决策分析异常');
        return null;
      } finally {
        setDecisionAiLoading(false);
      }
    },
    [notify]
  );

  const saveDecisionReport = useCallback(
    async (report: ComprehensiveDecisionReport) => {
      try {
        const res = await fetch('/api/decision-reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(report),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '保存决策报告失败');
        setDb(data.db);
        notify(`已存档综合决策报告 ${data.report.id}`);
        return data.report as ComprehensiveDecisionReport;
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存决策报告失败');
        return null;
      }
    },
    [notify]
  );

  const deleteDecisionReport = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/decision-reports/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '删除决策报告失败');
        setDb(data.db);
        notify(`已删除综合决策报告 ${id}`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除决策报告失败');
        return false;
      }
    },
    [notify]
  );

  const convertDecisionActionsToTasks = useCallback(
    async (reportId: string | undefined, actions: DecisionActionItem[]) => {
      try {
        const res = await fetch('/api/decision-reports/convert-tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reportId, actions }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '转为待审核任务失败');
        setDb(data.db);
        notify(`已将 ${data.createdTasks.length} 条建议转为「待审核」任务，请至 02.流程层 审核签发`);
        return { createdTasks: data.createdTasks as OperationTaskRecord[] };
      } catch (err) {
        setError(err instanceof Error ? err.message : '转为待审核任务失败');
        return null;
      }
    },
    [notify]
  );

  const createTrackedTask = useCallback(
    async (payload: Partial<TrackedOperationTask>) => {
      try {
        const res = await fetch('/api/tracked-tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '新建运营任务失败');
        setDb(data.db);
        notify(`已创建运营任务 ${data.task.task_id}`);
        return data.task as TrackedOperationTask;
      } catch (err) {
        setError(err instanceof Error ? err.message : '新建运营任务失败');
        return null;
      }
    },
    [notify]
  );

  const updateTrackedTask = useCallback(
    async (taskId: string, patch: Partial<TrackedOperationTask>) => {
      try {
        const res = await fetch(`/api/tracked-tasks/${encodeURIComponent(taskId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '更新运营任务失败');
        setDb(data.db);
        notify(`已更新任务 ${taskId}（状态：${data.task.status}）`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '更新运营任务失败');
        return false;
      }
    },
    [notify]
  );

  const appendTrackedTaskLog = useCallback(
    async (
      taskId: string,
      payload: {
        operator: string;
        progressPct: number;
        note: string;
        nextStatus?: TrackedTaskStatus;
      }
    ) => {
      try {
        const res = await fetch(`/api/tracked-tasks/${encodeURIComponent(taskId)}/logs`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '添加执行记录失败');
        setDb(data.db);
        notify(`已记录 ${taskId} 最新进展（${data.task.progress_pct}%）`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '添加执行记录失败');
        return false;
      }
    },
    [notify]
  );

  const deleteTrackedTask = useCallback(
    async (taskId: string) => {
      try {
        const res = await fetch(`/api/tracked-tasks/${encodeURIComponent(taskId)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '删除运营任务失败');
        setDb(data.db);
        notify(`已删除运营任务 ${taskId}`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除运营任务失败');
        return false;
      }
    },
    [notify]
  );

  const runTaskAiReview = useCallback(
    async (params: {
      taskId: string;
      topicOverride?: ExperienceTopicCategory | '全部话题';
      excludeSimulated: boolean;
      windowDays?: number;
    }) => {
      try {
        setTaskReviewAiLoading(true);
        setError(null);
        const res = await fetch('/api/ai/task-review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI 效果复盘失败');
        notify(`Gemini 已完成 ${params.taskId} 同口径整改效果复盘`);
        return data.report as TaskReviewReport;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'AI 效果复盘异常');
        return null;
      } finally {
        setTaskReviewAiLoading(false);
      }
    },
    [notify]
  );

  const saveTaskReviewReport = useCallback(
    async (report: TaskReviewReport) => {
      try {
        const res = await fetch('/api/task-reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(report),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '保存复盘报告失败');
        setDb(data.db);
        notify(`已存档效果复盘报告 ${data.report.id}`);
        return data.report as TaskReviewReport;
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存复盘报告失败');
        return null;
      }
    },
    [notify]
  );

  const deleteTaskReviewReport = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/task-reviews/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '删除复盘报告失败');
        setDb(data.db);
        notify(`已删除复盘报告 ${id}`);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除复盘报告失败');
        return false;
      }
    },
    [notify]
  );

  const resetDatabase = useCallback(async () => {
    try {
      const res = await fetch('/api/data/reset', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '重置失败');
      setDb(data.db);
      setSelectedZone('全部区域');
      setTimeRange('30d');
      notify('已恢复梅山龙宫三层三表及四库初始演示数据');
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '重置失败');
      return false;
    }
  }, [notify]);

  return (
    <WorkbenchContext.Provider
      value={{
        db,
        filteredEvidence,
        tasks,
        judgments,
        loading,
        aiLoading,
        experienceAiLoading,
        demandAiLoading,
        marketingAiLoading,
        decisionAiLoading,
        taskReviewAiLoading,
        error,
        toast,
        activeTab,
        setActiveTab,
        timeRange,
        setTimeRange,
        excludeSimulated,
        setExcludeSimulated,
        selectedZone,
        setSelectedZone,
        inspectedEvidenceId,
        setInspectedEvidenceId,
        runAiDiagnosis,
        importEvidence,
        deleteEvidence,
        createTask,
        updateTask,
        deleteTask,
        upsertJudgment,
        saveRules,
        importFourData,
        createFourRecord,
        updateFourRecord,
        deleteFourRecord,
        runExperienceAiDiagnosis,
        saveExperienceWeights,
        saveExperienceReport,
        deleteExperienceReport,
        runDemandAiInsight,
        saveDemandSegmentOverride,
        saveDemandInsight,
        deleteDemandInsight,
        runMarketingAiPlan,
        saveMarketingPlan,
        deleteMarketingPlan,
        runComprehensiveDecision,
        saveDecisionReport,
        deleteDecisionReport,
        convertDecisionActionsToTasks,
        createTrackedTask,
        updateTrackedTask,
        appendTrackedTaskLog,
        deleteTrackedTask,
        runTaskAiReview,
        saveTaskReviewReport,
        deleteTaskReviewReport,
        resetDatabase,
        clearError,
        notify,
      }}
    >
      {children}
    </WorkbenchContext.Provider>
  );
};

export function useWorkbench() {
  const ctx = useContext(WorkbenchContext);
  if (!ctx) throw new Error('useWorkbench must be used inside WorkbenchProvider');
  return ctx;
}
