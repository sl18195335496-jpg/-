import fs from 'fs';
import path from 'path';
import type {
  ComprehensiveDecisionReport,
  DataOriginType,
  DecisionActionItem,
  DemandInsightReport,
  EvidenceRecord,
  ExperienceDiagnosisReport,
  FailedImportRow,
  FourDataTableName,
  GovernanceRules,
  MarketingCampaignPlanReport,
  OperationTaskRecord,
  PriorityWeightConfig,
  TaskExecutionLogItem,
  TaskReviewReport,
  TrackedOperationTask,
  TrackedTaskStatus,
  VisitorSegmentName,
  WeeklyJudgmentRecord,
  WorkbenchDatabase,
} from '../src/types/workbench';
import {
  getDuplicateFingerprint,
  validateAndTransformRow,
} from '../src/utils/fourTableSchemas';
import { INITIAL_DATABASE } from './seedData';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'meishan_db.json');

function nowTimestamp(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

function ensureDb(): WorkbenchDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_DATABASE, null, 2), 'utf-8');
    return structuredClone(INITIAL_DATABASE);
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<WorkbenchDatabase>;
    if (
      !Array.isArray(parsed.evidence_records) ||
      !Array.isArray(parsed.operation_tasks) ||
      !Array.isArray(parsed.weekly_judgments) ||
      !parsed.rules
    ) {
      throw new Error('Invalid DB structure');
    }

    let needsSave = false;
    const hydrated: WorkbenchDatabase = {
      evidence_records: parsed.evidence_records,
      operation_tasks: parsed.operation_tasks,
      weekly_judgments: parsed.weekly_judgments,
      rules: parsed.rules,
      latest_ai_draft: parsed.latest_ai_draft ?? null,
      public_opinion: Array.isArray(parsed.public_opinion)
        ? parsed.public_opinion
        : ((needsSave = true), structuredClone(INITIAL_DATABASE.public_opinion)),
      visitor_reviews: Array.isArray(parsed.visitor_reviews)
        ? parsed.visitor_reviews
        : ((needsSave = true), structuredClone(INITIAL_DATABASE.visitor_reviews)),
      visitor_profiles: Array.isArray(parsed.visitor_profiles)
        ? parsed.visitor_profiles
        : ((needsSave = true), structuredClone(INITIAL_DATABASE.visitor_profiles)),
      creator_profiles: Array.isArray(parsed.creator_profiles)
        ? parsed.creator_profiles
        : ((needsSave = true), structuredClone(INITIAL_DATABASE.creator_profiles)),
      data_updated_at: parsed.data_updated_at || structuredClone(INITIAL_DATABASE.data_updated_at),
      priority_weights: parsed.priority_weights
        ? parsed.priority_weights
        : ((needsSave = true), structuredClone(INITIAL_DATABASE.priority_weights)),
      experience_diagnosis_reports: Array.isArray(parsed.experience_diagnosis_reports)
        ? parsed.experience_diagnosis_reports
        : ((needsSave = true), []),
      demand_insight_reports: Array.isArray(parsed.demand_insight_reports)
        ? parsed.demand_insight_reports
        : ((needsSave = true), []),
      profile_segment_overrides: parsed.profile_segment_overrides
        ? parsed.profile_segment_overrides
        : ((needsSave = true), {}),
      marketing_campaign_plans: Array.isArray(parsed.marketing_campaign_plans)
        ? parsed.marketing_campaign_plans
        : ((needsSave = true), []),
      comprehensive_decision_reports: Array.isArray(parsed.comprehensive_decision_reports)
        ? parsed.comprehensive_decision_reports
        : ((needsSave = true), []),
      tracked_operation_tasks: Array.isArray(parsed.tracked_operation_tasks)
        ? parsed.tracked_operation_tasks
        : ((needsSave = true), structuredClone(INITIAL_DATABASE.tracked_operation_tasks)),
      task_review_reports: Array.isArray(parsed.task_review_reports)
        ? parsed.task_review_reports
        : ((needsSave = true), []),
    };

    if (needsSave) {
      fs.writeFileSync(DB_FILE, JSON.stringify(hydrated, null, 2), 'utf-8');
    }
    return hydrated;
  } catch {
    fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_DATABASE, null, 2), 'utf-8');
    return structuredClone(INITIAL_DATABASE);
  }
}

export function readDb(): WorkbenchDatabase {
  return ensureDb();
}

export function writeDb(db: WorkbenchDatabase): WorkbenchDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  return db;
}

export function resetDb(): WorkbenchDatabase {
  return writeDb(structuredClone(INITIAL_DATABASE));
}

// ---------- Phase 1 CRUD (preserved) ----------

export function appendEvidenceRecords(
  records: Record<string, unknown>[],
  defaultOrigin: DataOriginType = '真实公开数据'
): { db: WorkbenchDatabase; insertedCount: number } {
  const db = readDb();
  let insertedCount = 0;

  records.forEach((raw, idx) => {
    const id =
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `EV-${String(db.evidence_records.length + idx + 1).padStart(3, '0')}`;

    const originRaw = String(raw.dataOrigin || defaultOrigin);
    const dataOrigin: DataOriginType =
      originRaw === '真实公开数据' ||
      originRaw === '问卷数据' ||
      originRaw === '公开报告数据' ||
      originRaw === '模拟数据'
        ? originRaw
        : defaultOrigin;

    const categoryRaw = String(raw.category || '景观体验');
    const category: EvidenceRecord['category'] =
      categoryRaw === '排队拥堵' ||
      categoryRaw === '路面湿滑' ||
      categoryRaw === '灯光导览' ||
      categoryRaw === '交通配套' ||
      categoryRaw === '景观体验'
        ? categoryRaw
        : '景观体验';

    const sentimentRaw = String(raw.sentiment || '中性');
    const sentiment: EvidenceRecord['sentiment'] =
      sentimentRaw === '正面' || sentimentRaw === '负面' || sentimentRaw === '中性'
        ? sentimentRaw
        : '中性';

    const item: EvidenceRecord = {
      id,
      date: typeof raw.date === 'string' && raw.date.trim() ? raw.date.trim() : '2026-12-17',
      channel: String(raw.channel || '携程OTA'),
      zone: String(raw.zone || '景区全区') as EvidenceRecord['zone'],
      category,
      summary: String(raw.summary || raw.content || '游客体验反馈记录'),
      sentiment,
      dataOrigin,
    };

    db.evidence_records.unshift(item);
    insertedCount += 1;
  });

  writeDb(db);
  return { db, insertedCount };
}

export function deleteEvidenceRecord(id: string): WorkbenchDatabase {
  const db = readDb();
  db.evidence_records = db.evidence_records.filter((r) => r.id !== id);
  return writeDb(db);
}

export function createTask(payload: Partial<OperationTaskRecord>): {
  db: WorkbenchDatabase;
  task: OperationTaskRecord;
} {
  const db = readDb();
  const id =
    payload.id || `TK-${String(db.operation_tasks.length + 1).padStart(3, '0')}`;
  const task: OperationTaskRecord = {
    id,
    title: payload.title?.trim() || '新建梅山龙宫整改任务',
    evidenceIds: Array.isArray(payload.evidenceIds) ? payload.evidenceIds : [],
    department: payload.department || '游船运营部',
    owner: payload.owner?.trim() || '运营值班主管',
    dueDate: payload.dueDate || '2026-12-31',
    status: payload.status || '执行中',
    progressNote: payload.progressNote?.trim() || '已立项，待责任部门推进现场落实。',
  };
  db.operation_tasks.unshift(task);
  writeDb(db);
  return { db, task };
}

export function updateTask(
  id: string,
  patch: Partial<OperationTaskRecord>
): WorkbenchDatabase {
  const db = readDb();
  db.operation_tasks = db.operation_tasks.map((t) =>
    t.id === id ? { ...t, ...patch } : t
  );
  return writeDb(db);
}

export function deleteTask(id: string): WorkbenchDatabase {
  const db = readDb();
  db.operation_tasks = db.operation_tasks.filter((t) => t.id !== id);
  return writeDb(db);
}

export function upsertWeeklyJudgment(record: WeeklyJudgmentRecord): WorkbenchDatabase {
  const db = readDb();
  const exists = db.weekly_judgments.some((w) => w.weekId === record.weekId);
  if (exists) {
    db.weekly_judgments = db.weekly_judgments.map((w) =>
      w.weekId === record.weekId ? record : w
    );
  } else {
    db.weekly_judgments.push(record);
    db.weekly_judgments.sort((a, b) => a.weekId.localeCompare(b.weekId));
  }
  return writeDb(db);
}

export function updateRules(patch: Partial<GovernanceRules>): WorkbenchDatabase {
  const db = readDb();
  db.rules = { ...db.rules, ...patch };
  return writeDb(db);
}

export function saveLatestAiDraft(draft: WorkbenchDatabase['latest_ai_draft']): WorkbenchDatabase {
  const db = readDb();
  db.latest_ai_draft = draft;
  return writeDb(db);
}

// ---------- Phase 2 Four-Database Unified Operations ----------

function syncRecordToKnowledgeLayer(
  db: WorkbenchDatabase,
  table: FourDataTableName,
  record: Record<string, unknown>
) {
  if (table !== 'public_opinion' && table !== 'visitor_reviews') return;
  const summaryText = String(
    table === 'public_opinion' ? record.content : record.review_content
  ).trim();
  if (!summaryText) return;

  const alreadyExists = db.evidence_records.some(
    (e) => e.summary.trim() === summaryText
  );
  if (alreadyExists) return;

  const textLower = summaryText.toLowerCase();
  const topicText = String(record.topic || record.problem_tag || '');
  const expText = String(record.experience_type || '');

  const zone: EvidenceRecord['zone'] =
    expText.includes('地下河') || textLower.includes('游船') || textLower.includes('码头')
      ? '地下河泛舟段'
      : expText.includes('龙宫大厅') || textLower.includes('大厅')
      ? '龙宫大厅'
      : expText.includes('碧水莲宫') || textLower.includes('莲宫')
      ? '碧水莲宫'
      : expText.includes('哪吒') || textLower.includes('哪吒')
      ? '哪吒出世景点'
      : expText.includes('步道') || textLower.includes('湿滑') || textLower.includes('台阶')
      ? '溶洞主步道'
      : expText.includes('接驳') || textLower.includes('电瓶车') || textLower.includes('游客中心')
      ? '洞口游客中心'
      : '景区全区';

  const category: EvidenceRecord['category'] =
    topicText.includes('排队') || textLower.includes('排队') || textLower.includes('等船')
      ? '排队拥堵'
      : topicText.includes('滑') || textLower.includes('湿滑') || textLower.includes('防滑')
      ? '路面湿滑'
      : topicText.includes('导览') || topicText.includes('光影') || textLower.includes('信号') || textLower.includes('讲解')
      ? '灯光导览'
      : topicText.includes('交通') || topicText.includes('接驳') || textLower.includes('接驳')
      ? '交通配套'
      : '景观体验';

  db.evidence_records.unshift({
    id: `EV-${String(db.evidence_records.length + 1).padStart(3, '0')}`,
    date: String(table === 'public_opinion' ? record.publish_time : record.review_time) || '2026-12-17',
    channel: String(record.platform || '数据中心导入'),
    zone,
    category,
    summary: summaryText,
    sentiment: (record.sentiment as EvidenceRecord['sentiment']) || '中性',
    dataOrigin: (record.data_type as DataOriginType) || '真实公开数据',
  });
}

function touchTableTimestamp(db: WorkbenchDatabase, table: FourDataTableName) {
  db.data_updated_at = {
    public_opinion: db.data_updated_at?.public_opinion || nowTimestamp(),
    visitor_reviews: db.data_updated_at?.visitor_reviews || nowTimestamp(),
    visitor_profiles: db.data_updated_at?.visitor_profiles || nowTimestamp(),
    creator_profiles: db.data_updated_at?.creator_profiles || nowTimestamp(),
    [table]: nowTimestamp(),
  };
}

export function importFourTableRecords(
  table: FourDataTableName,
  rows: Array<{ rowNumber: number; mapped: Record<string, unknown>; raw: Record<string, unknown> }>
): {
  db: WorkbenchDatabase;
  insertedCount: number;
  failedRows: FailedImportRow[];
} {
  const db = readDb();
  const currentList = db[table] as unknown as Array<Record<string, unknown>>;
  const existingFingerprints = new Set(
    currentList.map((r) => getDuplicateFingerprint(table, r))
  );
  const batchFingerprints = new Set<string>();
  const failedRows: FailedImportRow[] = [];
  let insertedCount = 0;

  rows.forEach((item, idx) => {
    const result = validateAndTransformRow(
      table,
      item.mapped,
      existingFingerprints,
      batchFingerprints,
      currentList.length + insertedCount + 1
    );

    if (!result.ok) {
      failedRows.push({
        rowNumber: item.rowNumber || idx + 2,
        rawRow: item.raw,
        reason: result.reason,
      });
      return;
    }

    batchFingerprints.add(result.fingerprint);
    currentList.unshift(result.record);
    syncRecordToKnowledgeLayer(db, table, result.record);
    insertedCount += 1;
  });

  if (insertedCount > 0) {
    touchTableTimestamp(db, table);
    writeDb(db);
  }

  return { db, insertedCount, failedRows };
}

export function createFourTableRecord(
  table: FourDataTableName,
  mapped: Record<string, unknown>
): { ok: true; db: WorkbenchDatabase; record: Record<string, unknown> } | { ok: false; error: string } {
  const db = readDb();
  const currentList = db[table] as unknown as Array<Record<string, unknown>>;
  const existingFingerprints = new Set(
    currentList.map((r) => getDuplicateFingerprint(table, r))
  );

  const result = validateAndTransformRow(
    table,
    mapped,
    existingFingerprints,
    new Set(),
    currentList.length + 1
  );

  if (!result.ok) {
    return { ok: false, error: result.reason };
  }

  currentList.unshift(result.record);
  syncRecordToKnowledgeLayer(db, table, result.record);
  touchTableTimestamp(db, table);
  writeDb(db);
  return { ok: true, db, record: result.record };
}

export function updateFourTableRecord(
  table: FourDataTableName,
  id: string,
  patch: Record<string, unknown>
): { ok: true; db: WorkbenchDatabase } | { ok: false; error: string } {
  const db = readDb();
  const currentList = db[table] as unknown as Array<Record<string, unknown>>;
  const idx = currentList.findIndex((r) => String(r.id) === id);
  if (idx === -1) {
    return { ok: false, error: `未找到记录 ${id}` };
  }

  const merged = { ...currentList[idx], ...patch, id };
  const otherFingerprints = new Set(
    currentList
      .filter((r) => String(r.id) !== id)
      .map((r) => getDuplicateFingerprint(table, r))
  );

  const result = validateAndTransformRow(
    table,
    merged,
    otherFingerprints,
    new Set(),
    idx + 1
  );

  if (!result.ok) {
    return { ok: false, error: result.reason };
  }

  currentList[idx] = result.record;
  touchTableTimestamp(db, table);
  writeDb(db);
  return { ok: true, db };
}

export function deleteFourTableRecord(
  table: FourDataTableName,
  id: string
): WorkbenchDatabase {
  const db = readDb();
  (db[table] as unknown as Array<Record<string, unknown>>) = (
    db[table] as unknown as Array<Record<string, unknown>>
  ).filter((r) => String(r.id) !== id);
  touchTableTimestamp(db, table);
  return writeDb(db);
}

// ---------- Phase 3 Experience Diagnosis Weights & Reports ----------

export function updatePriorityWeights(weights: PriorityWeightConfig): WorkbenchDatabase {
  const db = readDb();
  db.priority_weights = {
    frequency: Math.max(0, Number(weights.frequency) || 0),
    negativeRate: Math.max(0, Number(weights.negativeRate) || 0),
    spreadHeat: Math.max(0, Number(weights.spreadHeat) || 0),
    urgency: Math.max(0, Number(weights.urgency) || 0),
  };
  return writeDb(db);
}

export function saveExperienceDiagnosisReport(
  report: ExperienceDiagnosisReport
): { db: WorkbenchDatabase; report: ExperienceDiagnosisReport } {
  const db = readDb();
  const list = Array.isArray(db.experience_diagnosis_reports)
    ? db.experience_diagnosis_reports
    : [];
  const nextReport: ExperienceDiagnosisReport = {
    ...report,
    saved: true,
  };
  const existsIdx = list.findIndex((r) => r.id === nextReport.id);
  if (existsIdx >= 0) {
    list[existsIdx] = nextReport;
  } else {
    list.unshift(nextReport);
  }
  db.experience_diagnosis_reports = list;
  writeDb(db);
  return { db, report: nextReport };
}

export function deleteExperienceDiagnosisReport(id: string): WorkbenchDatabase {
  const db = readDb();
  db.experience_diagnosis_reports = (db.experience_diagnosis_reports || []).filter(
    (r) => r.id !== id
  );
  return writeDb(db);
}

// ---------- Phase 4 Demand Insight Reports & Segment Overrides ----------

export function updateProfileSegmentOverride(
  profileId: string,
  segment: VisitorSegmentName | null
): WorkbenchDatabase {
  const db = readDb();
  const overrides = { ...(db.profile_segment_overrides || {}) };
  if (!segment) {
    delete overrides[profileId];
  } else {
    overrides[profileId] = segment;
  }
  db.profile_segment_overrides = overrides;
  return writeDb(db);
}

export function saveDemandInsightReport(
  report: DemandInsightReport
): { db: WorkbenchDatabase; report: DemandInsightReport } {
  const db = readDb();
  const list = Array.isArray(db.demand_insight_reports) ? db.demand_insight_reports : [];
  const nextReport: DemandInsightReport = { ...report, saved: true };
  const idx = list.findIndex((r) => r.id === nextReport.id);
  if (idx >= 0) {
    list[idx] = nextReport;
  } else {
    list.unshift(nextReport);
  }
  db.demand_insight_reports = list;
  writeDb(db);
  return { db, report: nextReport };
}

export function deleteDemandInsightReport(id: string): WorkbenchDatabase {
  const db = readDb();
  db.demand_insight_reports = (db.demand_insight_reports || []).filter((r) => r.id !== id);
  return writeDb(db);
}

// ---------- Phase 5 Precision Marketing Plans ----------

export function saveMarketingCampaignPlan(
  plan: MarketingCampaignPlanReport
): { db: WorkbenchDatabase; plan: MarketingCampaignPlanReport } {
  const db = readDb();
  const list = Array.isArray(db.marketing_campaign_plans) ? db.marketing_campaign_plans : [];
  const nextPlan: MarketingCampaignPlanReport = { ...plan, saved: true };
  const idx = list.findIndex((p) => p.id === nextPlan.id);
  if (idx >= 0) {
    list[idx] = nextPlan;
  } else {
    list.unshift(nextPlan);
  }
  db.marketing_campaign_plans = list;
  writeDb(db);
  return { db, plan: nextPlan };
}

export function deleteMarketingCampaignPlan(id: string): WorkbenchDatabase {
  const db = readDb();
  db.marketing_campaign_plans = (db.marketing_campaign_plans || []).filter((p) => p.id !== id);
  return writeDb(db);
}

// ---------- Phase 6 Comprehensive AI Decision Reports & Task Conversion ----------

export function saveComprehensiveDecisionReport(
  report: ComprehensiveDecisionReport
): { db: WorkbenchDatabase; report: ComprehensiveDecisionReport } {
  const db = readDb();
  const list = Array.isArray(db.comprehensive_decision_reports)
    ? db.comprehensive_decision_reports
    : [];
  const existsIdx = list.findIndex((r) => r.id === report.id);
  const nextReport: ComprehensiveDecisionReport = {
    ...report,
    saved: true,
    updatedAt: existsIdx >= 0 ? nowTimestamp() : report.updatedAt,
  };
  if (existsIdx >= 0) {
    list[existsIdx] = nextReport;
  } else {
    list.unshift(nextReport);
  }
  db.comprehensive_decision_reports = list;
  writeDb(db);
  return { db, report: nextReport };
}

export function deleteComprehensiveDecisionReport(id: string): WorkbenchDatabase {
  const db = readDb();
  db.comprehensive_decision_reports = (db.comprehensive_decision_reports || []).filter(
    (r) => r.id !== id
  );
  return writeDb(db);
}

export function convertDecisionActionsToPendingTasks(
  reportId: string | undefined,
  actions: DecisionActionItem[]
): { db: WorkbenchDatabase; createdTasks: OperationTaskRecord[] } {
  const db = readDb();
  const createdTasks: OperationTaskRecord[] = [];
  const existingCount = db.operation_tasks.length;

  // Compute dueDate based on cycle hint
  const computeDueDate = (cycle: string): string => {
    const base = new Date('2026-12-17T12:00:00Z');
    const days = /7天|本周|1周/.test(cycle)
      ? 7
      : /14天|2周|两周/.test(cycle)
      ? 14
      : /30天|1个月|一月/.test(cycle)
      ? 30
      : 21;
    base.setUTCDate(base.getUTCDate() + days);
    return base.toISOString().slice(0, 10);
  };

  const mapping: Record<string, string> = {};

  actions.forEach((act, idx) => {
    const taskId = `TK-${String(existingCount + idx + 1).padStart(3, '0')}`;
    const traceableText =
      act.evidenceRecordIds && act.evidenceRecordIds.length > 0
        ? act.evidenceRecordIds.join(', ')
        : '四库汇总统计';
    const metricsText =
      act.evaluationMetrics && act.evaluationMetrics.length > 0
        ? act.evaluationMetrics.join('；')
        : '待补充跟踪指标';

    const task: OperationTaskRecord = {
      id: taskId,
      title: `[${act.priority}] ${act.title}`.slice(0, 68),
      evidenceIds: Array.isArray(act.evidenceRecordIds) ? act.evidenceRecordIds : [],
      department: act.department || '品牌营销部',
      owner: `${act.department || '运营'}待指派负责人`,
      dueDate: computeDueDate(act.implementationCycle || ''),
      // Hard-enforced: AI recommendations ONLY enter pending-review state, never auto-published
      status: '待审核',
      progressNote: `【AI综合决策待审核草案${reportId ? ` · 来源:${reportId}` : ''}】${act.description}｜区域:${act.scenicZone}｜周期:${act.implementationCycle}｜依据:${traceableText}｜评估指标:${metricsText}`,
    };

    db.operation_tasks.unshift(task);
    createdTasks.push(task);
    mapping[act.id] = taskId;

    // Also mirror into Phase 7 tracked_operation_tasks strictly as 待审核
    if (!Array.isArray(db.tracked_operation_tasks)) {
      db.tracked_operation_tasks = [];
    }
    const tracked: TrackedOperationTask = {
      task_id: taskId,
      task_title: act.title,
      task_description: act.description,
      source_report_id: reportId || 'AI综合决策报告',
      department: act.department || '品牌营销部',
      priority: act.priority || 'P1-高',
      start_date: '2026-12-17',
      due_date: task.dueDate,
      status: '待审核',
      execution_notes: `[${nowTimestamp()}] AI建议生成(0%)：等待运营主管审核确认并分配执行。`,
      completion_time: '',
      review_result: '',
      progress_pct: 0,
      scenic_zone: act.scenicZone || '景区全区',
      evidence_ids: Array.isArray(act.evidenceRecordIds) ? act.evidenceRecordIds : [],
      execution_logs: [],
      linked_flow_task_id: taskId,
    };
    db.tracked_operation_tasks.unshift(tracked);
  });

  if (reportId && Array.isArray(db.comprehensive_decision_reports)) {
    db.comprehensive_decision_reports = db.comprehensive_decision_reports.map((rep) => {
      if (rep.id !== reportId) return rep;
      return {
        ...rep,
        actionRecommendations: rep.actionRecommendations.map((a) =>
          mapping[a.id] ? { ...a, convertedTaskId: mapping[a.id] } : a
        ),
      };
    });
  }

  writeDb(db);
  return { db, createdTasks };
}

// ---------- Phase 7 Tracked Operation Tasks & Effect Review Reports ----------

function mapTrackedStatusToFlowStatus(
  status: TrackedTaskStatus,
  reviewResult?: string
): OperationTaskRecord['status'] {
  if (status === '待审核') return '待审核';
  if (status === '待处理' || status === '处理中') return '执行中';
  if (status === '待复盘') return reviewResult?.trim() ? '已复盘' : '已完成';
  return '已完成';
}

export function createTrackedTask(
  payload: Partial<TrackedOperationTask>
): { db: WorkbenchDatabase; task: TrackedOperationTask } {
  const db = readDb();
  const list = Array.isArray(db.tracked_operation_tasks) ? db.tracked_operation_tasks : [];
  const nextNum = Math.max(list.length, db.operation_tasks.length) + 1;
  const taskId = payload.task_id?.trim() || `TK-${String(nextNum).padStart(3, '0')}`;
  const status: TrackedTaskStatus = payload.status || '待处理';
  const startDate = payload.start_date || '2026-12-17';
  const dueDate = payload.due_date || '2026-12-31';
  const completionTime =
    status === '已完成' ? payload.completion_time || nowTimestamp() : payload.completion_time || '';

  const task: TrackedOperationTask = {
    task_id: taskId,
    task_title: payload.task_title?.trim() || '新建梅山龙宫运营整改任务',
    task_description: payload.task_description?.trim() || '待补充具体整改措施与现场落实要求。',
    source_report_id: payload.source_report_id?.trim() || 'MANUAL',
    department: payload.department || '游船运营部',
    priority: payload.priority || 'P1-高',
    start_date: startDate,
    due_date: dueDate,
    status,
    execution_notes:
      payload.execution_notes?.trim() || `[${nowTimestamp()}] 系统建档(${payload.progress_pct ?? 0}%)：任务已创建。`,
    completion_time: completionTime,
    review_result: payload.review_result?.trim() || '',
    progress_pct: payload.progress_pct ?? (status === '已完成' ? 100 : 0),
    topic_category: payload.topic_category,
    scenic_zone: payload.scenic_zone || '景区全区',
    evidence_ids: Array.isArray(payload.evidence_ids) ? payload.evidence_ids : [],
    execution_logs: Array.isArray(payload.execution_logs) ? payload.execution_logs : [],
    linked_flow_task_id: taskId,
  };

  list.unshift(task);
  db.tracked_operation_tasks = list;

  // Mirror into Phase 1 operation_tasks so 02.流程层 stays synchronized
  db.operation_tasks.unshift({
    id: taskId,
    title: task.task_title,
    evidenceIds: task.evidence_ids || [],
    department: task.department,
    owner: `${task.department}主管`,
    dueDate: task.due_date,
    status: mapTrackedStatusToFlowStatus(task.status, task.review_result),
    progressNote: task.execution_notes,
  });

  writeDb(db);
  return { db, task };
}

export function updateTrackedTask(
  taskId: string,
  patch: Partial<TrackedOperationTask>
): { ok: true; db: WorkbenchDatabase; task: TrackedOperationTask } | { ok: false; error: string } {
  const db = readDb();
  const list = Array.isArray(db.tracked_operation_tasks) ? db.tracked_operation_tasks : [];
  const idx = list.findIndex((t) => t.task_id === taskId);
  if (idx === -1) {
    return { ok: false, error: `未找到任务 ${taskId}` };
  }

  const prev = list[idx];
  const nextStatus: TrackedTaskStatus = patch.status || prev.status;
  let completionTime =
    patch.completion_time !== undefined ? patch.completion_time : prev.completion_time;
  if ((nextStatus === '已完成' || nextStatus === '待复盘') && !completionTime) {
    completionTime = nowTimestamp();
  }
  const progressPct =
    patch.progress_pct !== undefined
      ? Math.max(0, Math.min(100, Number(patch.progress_pct)))
      : nextStatus === '已完成'
      ? 100
      : prev.progress_pct ?? 0;

  const updated: TrackedOperationTask = {
    ...prev,
    ...patch,
    task_id: prev.task_id,
    status: nextStatus,
    completion_time: completionTime,
    progress_pct: progressPct,
  };

  list[idx] = updated;
  db.tracked_operation_tasks = list;

  // Sync to Phase 1 operation_tasks if linked
  const linkedId = updated.linked_flow_task_id || updated.task_id;
  db.operation_tasks = db.operation_tasks.map((ft) =>
    ft.id === linkedId
      ? {
          ...ft,
          title: updated.task_title,
          department: updated.department,
          dueDate: updated.due_date,
          status: mapTrackedStatusToFlowStatus(updated.status, updated.review_result),
          progressNote: updated.review_result
            ? `${updated.execution_notes}\n[效果复盘] ${updated.review_result}`
            : updated.execution_notes,
        }
      : ft
  );

  writeDb(db);
  return { ok: true, db, task: updated };
}

export function appendTrackedTaskExecutionLog(
  taskId: string,
  payload: {
    operator: string;
    progressPct: number;
    note: string;
    nextStatus?: TrackedTaskStatus;
  }
): { ok: true; db: WorkbenchDatabase; task: TrackedOperationTask } | { ok: false; error: string } {
  const db = readDb();
  const list = Array.isArray(db.tracked_operation_tasks) ? db.tracked_operation_tasks : [];
  const idx = list.findIndex((t) => t.task_id === taskId);
  if (idx === -1) {
    return { ok: false, error: `未找到任务 ${taskId}` };
  }
  const prev = list[idx];
  const stamp = nowTimestamp();
  const pct = Math.max(0, Math.min(100, Number(payload.progressPct)));
  const operator = payload.operator?.trim() || `${prev.department}执行人`;
  const cleanNote = payload.note?.trim() || '更新执行进度';

  const logItem: TaskExecutionLogItem = {
    id: `LOG-${Date.now().toString().slice(-5)}`,
    timestamp: stamp,
    operator,
    progressPct: pct,
    note: cleanNote,
  };

  const nextLogs = [logItem, ...(prev.execution_logs || [])];
  const nextLine = `[${stamp}] ${operator}(${pct}%)：${cleanNote}`;
  const combinedNotes = prev.execution_notes
    ? `${nextLine}\n${prev.execution_notes}`
    : nextLine;

  const nextStatus: TrackedTaskStatus =
    payload.nextStatus || (pct >= 100 ? '已完成' : prev.status === '待处理' ? '处理中' : prev.status);

  return updateTrackedTask(taskId, {
    status: nextStatus,
    progress_pct: pct,
    execution_notes: combinedNotes,
    execution_logs: nextLogs,
    completion_time:
      nextStatus === '已完成' || nextStatus === '待复盘'
        ? prev.completion_time || stamp
        : prev.completion_time,
  });
}

export function deleteTrackedTask(taskId: string): WorkbenchDatabase {
  const db = readDb();
  const target = (db.tracked_operation_tasks || []).find((t) => t.task_id === taskId);
  db.tracked_operation_tasks = (db.tracked_operation_tasks || []).filter(
    (t) => t.task_id !== taskId
  );
  if (target) {
    const linkedId = target.linked_flow_task_id || target.task_id;
    db.operation_tasks = db.operation_tasks.filter((ft) => ft.id !== linkedId);
  }
  return writeDb(db);
}

export function saveTaskReviewReport(
  report: TaskReviewReport
): { db: WorkbenchDatabase; report: TaskReviewReport } {
  const db = readDb();
  const list = Array.isArray(db.task_review_reports) ? db.task_review_reports : [];
  const nextReport: TaskReviewReport = { ...report, saved: true };
  const idx = list.findIndex((r) => r.id === nextReport.id);
  if (idx >= 0) {
    list[idx] = nextReport;
  } else {
    list.unshift(nextReport);
  }
  db.task_review_reports = list;
  writeDb(db);
  return { db, report: nextReport };
}

export function deleteTaskReviewReport(id: string): WorkbenchDatabase {
  const db = readDb();
  db.task_review_reports = (db.task_review_reports || []).filter((r) => r.id !== id);
  return writeDb(db);
}





