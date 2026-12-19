import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart2,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Columns3,
  Edit3,
  History,
  List,
  MessageSquarePlus,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkbench } from '../context/WorkbenchContext';
import type {
  ExperienceTopicCategory,
  OperationTaskRecord,
  TaskReviewReport,
  TrackedOperationTask,
  TrackedTaskStatus,
} from '../types/workbench';
import { EXPERIENCE_TOPICS } from '../utils/experienceAnalytics';
import {
  computeTaskEffectComparison,
  inferTaskTopicCategory,
} from '../utils/taskTrackingAnalytics';

const TASK_STATUSES: TrackedTaskStatus[] = [
  '待审核',
  '待处理',
  '处理中',
  '已完成',
  '待复盘',
];

const DEPARTMENTS: OperationTaskRecord['department'][] = [
  '游船运营部',
  '安全设施部',
  '导览讲解组',
  '票务与客流部',
  '品牌营销部',
];

const PRIORITIES: TrackedOperationTask['priority'][] = ['P0-紧急', 'P1-高', 'P2-常规'];

function statusBadgeClasses(status: TrackedTaskStatus): string {
  switch (status) {
    case '待审核':
      return 'bg-amber-500/15 text-amber-200 border-amber-400/45';
    case '待处理':
      return 'bg-sky-500/15 text-sky-200 border-sky-400/45';
    case '处理中':
      return 'bg-cyan-500/15 text-cyan-200 border-cyan-400/45';
    case '已完成':
      return 'bg-emerald-500/15 text-emerald-200 border-emerald-400/45';
    case '待复盘':
      return 'bg-purple-500/15 text-purple-200 border-purple-400/45';
  }
}

export const TaskTrackingCenterPage: React.FC = () => {
  const {
    db,
    excludeSimulated,
    setExcludeSimulated,
    taskReviewAiLoading,
    createTrackedTask,
    updateTrackedTask,
    appendTrackedTaskLog,
    deleteTrackedTask,
    runTaskAiReview,
    saveTaskReviewReport,
    deleteTaskReviewReport,
    notify,
  } = useWorkbench();

  const tasks = useMemo(() => db?.tracked_operation_tasks || [], [db?.tracked_operation_tasks]);
  const reviewReports = useMemo(() => db?.task_review_reports || [], [db?.task_review_reports]);

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [statusFilter, setStatusFilter] = useState<'全部' | TrackedTaskStatus>('全部');
  const [deptFilter, setDeptFilter] = useState<string>('全部部门');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected task for execution log / pre-post effect tracking & AI review
  const [selectedTaskId, setSelectedTaskId] = useState<string>('TK-001');
  const [topicOverride, setTopicOverride] = useState<'auto' | ExperienceTopicCategory | '全部话题'>('auto');
  const [windowDays, setWindowDays] = useState<number>(21);
  const [activeAiReview, setActiveAiReview] = useState<TaskReviewReport | null>(null);
  const [manualReviewText, setManualReviewText] = useState<string>('');

  // Create / Edit Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TrackedOperationTask | null>(null);
  const [formState, setFormState] = useState<{
    task_title: string;
    task_description: string;
    source_report_id: string;
    department: OperationTaskRecord['department'];
    priority: TrackedOperationTask['priority'];
    start_date: string;
    due_date: string;
    status: TrackedTaskStatus;
    progress_pct: number;
    topic_category: ExperienceTopicCategory | '全部话题';
    review_result: string;
  }>({
    task_title: '',
    task_description: '',
    source_report_id: 'MANUAL',
    department: '游船运营部',
    priority: 'P1-高',
    start_date: '2026-12-17',
    due_date: '2026-12-31',
    status: '待处理',
    progress_pct: 0,
    topic_category: '服务质量',
    review_result: '',
  });

  // Execution Log Modal
  const [logModalTask, setLogModalTask] = useState<TrackedOperationTask | null>(null);
  const [logOperator, setLogOperator] = useState('');
  const [logProgress, setLogProgress] = useState(50);
  const [logNote, setLogNote] = useState('');
  const [logNextStatus, setLogNextStatus] = useState<TrackedTaskStatus>('处理中');

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== '全部' && t.status !== statusFilter) return false;
      if (deptFilter !== '全部部门' && t.department !== deptFilter) return false;
      if (q) {
        const hit =
          t.task_id.toLowerCase().includes(q) ||
          t.task_title.toLowerCase().includes(q) ||
          t.task_description.toLowerCase().includes(q) ||
          t.source_report_id.toLowerCase().includes(q) ||
          t.department.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, deptFilter, searchQuery]);

  const statusStats = useMemo(() => {
    return TASK_STATUSES.map((st) => ({
      status: st,
      count: tasks.filter((t) => t.status === st).length,
    }));
  }, [tasks]);

  const avgProgressPct = useMemo(() => {
    if (tasks.length === 0) return 0;
    const total = tasks.reduce((s, t) => s + Number(t.progress_pct ?? (t.status === '已完成' ? 100 : 0)), 0);
    return Math.round(total / tasks.length);
  }, [tasks]);

  const selectedTask = useMemo(() => {
    return tasks.find((t) => t.task_id === selectedTaskId) || tasks[0] || null;
  }, [tasks, selectedTaskId]);

  const effectComparison = useMemo(() => {
    if (!db || !selectedTask) return null;
    return computeTaskEffectComparison(
      selectedTask,
      {
        opinions: db.public_opinion || [],
        reviews: db.visitor_reviews || [],
        profiles: db.visitor_profiles || [],
      },
      {
        topicOverride: topicOverride === 'auto' ? undefined : topicOverride,
        excludeSimulated,
        windowDays,
      }
    );
  }, [db, selectedTask, topicOverride, excludeSimulated, windowDays]);

  const openCreateModal = () => {
    setEditingTask(null);
    setFormState({
      task_title: '',
      task_description: '',
      source_report_id: 'MANUAL',
      department: '游船运营部',
      priority: 'P1-高',
      start_date: '2026-12-17',
      due_date: '2026-12-31',
      status: '待处理',
      progress_pct: 0,
      topic_category: '服务质量',
      review_result: '',
    });
    setTaskModalOpen(true);
  };

  const openEditModal = (t: TrackedOperationTask) => {
    setEditingTask(t);
    setFormState({
      task_title: t.task_title,
      task_description: t.task_description,
      source_report_id: t.source_report_id,
      department: t.department,
      priority: t.priority,
      start_date: t.start_date,
      due_date: t.due_date,
      status: t.status,
      progress_pct: t.progress_pct ?? 0,
      topic_category: inferTaskTopicCategory(t),
      review_result: t.review_result || '',
    });
    setTaskModalOpen(true);
  };

  const handleSaveTaskModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.task_title.trim()) {
      notify('请填写任务标题');
      return;
    }
    if (editingTask) {
      const ok = await updateTrackedTask(editingTask.task_id, formState);
      if (ok) setTaskModalOpen(false);
    } else {
      const created = await createTrackedTask(formState);
      if (created) {
        setSelectedTaskId(created.task_id);
        setTaskModalOpen(false);
      }
    }
  };

  const openLogModal = (t: TrackedOperationTask) => {
    setLogModalTask(t);
    setLogOperator(`${t.department}值班负责人`);
    setLogProgress(t.progress_pct ?? (t.status === '已完成' ? 100 : 35));
    setLogNote('');
    setLogNextStatus(t.status === '待处理' || t.status === '待审核' ? '处理中' : t.status);
  };

  const handleSubmitExecutionLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logModalTask || !logNote.trim()) {
      notify('请填写具体执行进展说明');
      return;
    }
    const ok = await appendTrackedTaskLog(logModalTask.task_id, {
      operator: logOperator,
      progressPct: logProgress,
      note: logNote,
      nextStatus: logNextStatus,
    });
    if (ok) {
      setLogModalTask(null);
    }
  };

  const handleRunAiReview = async () => {
    if (!selectedTask) return;
    const rep = await runTaskAiReview({
      taskId: selectedTask.task_id,
      topicOverride: topicOverride === 'auto' ? undefined : topicOverride,
      excludeSimulated,
      windowDays,
    });
    if (rep) {
      setActiveAiReview(rep);
    }
  };

  const handleSubmitManualReview = async () => {
    if (!selectedTask) return;
    const text = manualReviewText.trim();
    if (!text) {
      notify('请输入效果复盘结论或先采纳 AI 复盘结论');
      return;
    }
    await updateTrackedTask(selectedTask.task_id, {
      review_result: text,
      status: selectedTask.status === '已完成' ? '待复盘' : selectedTask.status,
    });
    setManualReviewText('');
  };

  const handleAdoptAiReviewToTask = async (rep: TaskReviewReport) => {
    const summary = `[${rep.isExpectedOutcomeReached}] ${rep.taskExecutionSummary}｜指标变化：${rep.metricChangesSummary}`;
    await updateTrackedTask(rep.task_id, {
      review_result: summary,
      status: '待复盘',
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="karst-panel rounded-xl p-5 border border-teal-500/30">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <ClipboardCheck className="w-5 h-5 text-teal-300" />
              <h2 className="text-[18px] font-semibold text-[#F8FAFC]">
                10. 运营任务与效果追踪中心
              </h2>
              <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-teal-500/15 text-teal-200 border border-teal-400/35">
                12字段闭环任务 · 同口径前后对比 · AI效果复盘
              </span>
            </div>
            <p className="text-[13px] text-[#8FA5BE] mt-1.5 leading-relaxed">
              承接 AI 决策建议并落入「待审核 → 待处理 → 处理中 → 已完成 → 待复盘」五态工作流，确保整改前后对比锁定一致的话题、样本来源与时间窗口，数据不足时严格标注「无法判断效果」。
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#081526] border border-[#1E3A56] text-[12px] text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={excludeSimulated}
                onChange={(e) => setExcludeSimulated(e.target.checked)}
                className="accent-teal-400"
              />
              <span>追踪仅统计真实数据（排除模拟）</span>
            </label>
            <button
              onClick={openCreateModal}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-[#031018] font-semibold text-[13px] flex items-center gap-1.5 shadow-[0_0_20px_rgba(20,184,166,0.28)]"
            >
              <Plus className="w-4 h-4" />
              <span>新建运营任务</span>
            </button>
          </div>
        </div>
      </div>

      {/* Section 1: Progress Statistics & Status Distribution Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="karst-panel rounded-xl p-4">
            <div className="text-[12px] text-[#7E96B0]">任务总计</div>
            <div className="text-[24px] font-semibold font-mono-tabular text-[#F8FAFC] mt-1">
              {tasks.length} 项
            </div>
            <div className="text-[11.5px] text-teal-300 font-mono-tabular mt-1">
              平均进度 {avgProgressPct}%
            </div>
          </div>
          {statusStats.map((st) => (
            <div key={st.status} className="karst-panel rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#7E96B0]">{st.status}</span>
                <span
                  className={`text-[10.5px] px-1.5 py-0.5 rounded border ${statusBadgeClasses(
                    st.status
                  )}`}
                >
                  {st.status}
                </span>
              </div>
              <div className="text-[24px] font-semibold font-mono-tabular text-[#F8FAFC] mt-1">
                {st.count} 项
              </div>
            </div>
          ))}
        </div>

        <div className="xl:col-span-5 karst-panel rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[13px] font-medium text-[#E2E8F0]">五态任务进度统计</span>
            <span className="text-[11px] font-mono-tabular text-[#7D96B0]">实时同步数据库</span>
          </div>
          <div className="h-[150px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#18314A" />
                <XAxis dataKey="status" tick={{ fill: '#8FA6BF', fontSize: 11 }} />
                <YAxis tick={{ fill: '#8FA6BF', fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#071424',
                    borderColor: '#1E3F5D',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="任务数" fill="#14B8A6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Section 2: Filter Toolbar + Kanban Board / List View */}
      <div className="karst-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6D859F] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索任务ID/标题/来源报告..."
                className="pl-8 pr-3 py-1.5 rounded-lg bg-[#071322] border border-[#22405D] text-[12.5px] text-white placeholder-[#5D758F] outline-none focus:border-teal-400 w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as '全部' | TrackedTaskStatus)}
              className="px-2.5 py-1.5 rounded-lg bg-[#071322] border border-[#22405D] text-[12px] text-[#E2E8F0] outline-none"
            >
              <option value="全部">全部状态</option>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#071322] border border-[#22405D] text-[12px] text-[#E2E8F0] outline-none"
            >
              <option value="全部部门">全部责任部门</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1.5 rounded-lg text-[12px] flex items-center gap-1.5 border ${
                viewMode === 'kanban'
                  ? 'bg-[#12334F] text-teal-200 border-teal-400/55'
                  : 'bg-[#071322] text-[#8EA6C0] border-[#1A334D]'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>任务看板</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-[12px] flex items-center gap-1.5 border ${
                viewMode === 'list'
                  ? 'bg-[#12334F] text-teal-200 border-teal-400/55'
                  : 'bg-[#071322] text-[#8EA6C0] border-[#1A334D]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>任务列表</span>
            </button>
          </div>
        </div>

        {/* View A: 5-Column Kanban Board */}
        {viewMode === 'kanban' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
            {TASK_STATUSES.map((colStatus) => {
              const colTasks = filteredTasks.filter((t) => t.status === colStatus);
              return (
                <div
                  key={colStatus}
                  className="karst-subpanel rounded-xl p-3 border border-[#1A334D] flex flex-col gap-2.5 min-h-[260px]"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#162C42]">
                    <span
                      className={`text-[11.5px] font-medium px-2 py-0.5 rounded border ${statusBadgeClasses(
                        colStatus
                      )}`}
                    >
                      {colStatus}
                    </span>
                    <span className="text-[11.5px] font-mono-tabular text-[#7D96B0]">
                      {colTasks.length} 项
                    </span>
                  </div>

                  {colTasks.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-[12px] text-[#5D758F] py-6">
                      暂无{colStatus}任务
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {colTasks.map((t) => {
                        const isSelected = selectedTask?.task_id === t.task_id;
                        return (
                          <div
                            key={t.task_id}
                            onClick={() => setSelectedTaskId(t.task_id)}
                            className={`p-3 rounded-lg bg-[#06111E] border cursor-pointer transition-all space-y-2 ${
                              isSelected
                                ? 'border-teal-400/70 shadow-[0_0_16px_rgba(20,184,166,0.16)]'
                                : 'border-[#1B3550] hover:border-teal-500/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[11px] font-mono-tabular text-teal-300">
                                {t.task_id}
                              </span>
                              <span className="text-[10.5px] font-mono-tabular px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-200 border border-rose-400/30">
                                {t.priority}
                              </span>
                            </div>

                            <div className="text-[12.5px] font-medium text-[#F8FAFC] leading-snug line-clamp-2">
                              {t.task_title}
                            </div>

                            <div className="text-[11px] text-[#8EA6C0] space-y-0.5">
                              <div>部门：{t.department}</div>
                              <div>来源：{t.source_report_id}</div>
                              <div className="font-mono-tabular">
                                期限：{t.start_date} ~ {t.due_date}
                              </div>
                            </div>

                            {/* Progress bar */}
                            <div>
                              <div className="flex items-center justify-between text-[10.5px] text-[#7D96B0] mb-1">
                                <span>执行进度</span>
                                <span className="font-mono-tabular text-teal-300">
                                  {t.progress_pct ?? 0}%
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#0C1D30] overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-teal-400 to-cyan-400"
                                  style={{ width: `${t.progress_pct ?? 0}%` }}
                                />
                              </div>
                            </div>

                            {/* Quick Action Buttons */}
                            <div
                              className="pt-2 border-t border-[#152A40] flex items-center justify-between gap-1 flex-wrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {t.status === '待审核' && (
                                <button
                                  onClick={() =>
                                    updateTrackedTask(t.task_id, {
                                      status: '待处理',
                                    })
                                  }
                                  className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-[11px] text-amber-200 flex items-center gap-1"
                                >
                                  <ShieldCheck className="w-3 h-3" />
                                  <span>审核通过</span>
                                </button>
                              )}

                              {(t.status === '待处理' || t.status === '处理中') && (
                                <button
                                  onClick={() =>
                                    updateTrackedTask(t.task_id, {
                                      status: '已完成',
                                      progress_pct: 100,
                                    })
                                  }
                                  className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-[11px] text-emerald-200 flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>标记完成</span>
                                </button>
                              )}

                              {t.status === '已完成' && (
                                <button
                                  onClick={() => {
                                    setSelectedTaskId(t.task_id);
                                    updateTrackedTask(t.task_id, { status: '待复盘' });
                                  }}
                                  className="px-2 py-1 rounded bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/45 text-[11px] text-purple-200"
                                >
                                  转入待复盘
                                </button>
                              )}

                              <div className="flex items-center gap-1 ml-auto">
                                <button
                                  onClick={() => openLogModal(t)}
                                  className="p-1 rounded hover:bg-[#132A43] text-cyan-300"
                                  title="添加执行记录/更新进度"
                                >
                                  <MessageSquarePlus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => openEditModal(t)}
                                  className="p-1 rounded hover:bg-[#132A43] text-[#CBD5E1]"
                                  title="编辑任务"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                {pendingDeleteId === t.task_id ? (
                                  <button
                                    onClick={() => {
                                      deleteTrackedTask(t.task_id);
                                      setPendingDeleteId(null);
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-200 text-[10.5px]"
                                  >
                                    确认删
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => setPendingDeleteId(t.task_id)}
                                    className="p-1 rounded hover:bg-[#2A141C] text-rose-300/80"
                                    title="删除任务"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* View B: Full 12-Field Task Table */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[#1A334D] text-[#7D96B0]">
                  <th className="py-2 pr-3 font-medium">task_id</th>
                  <th className="py-2 px-3 font-medium">任务标题与描述</th>
                  <th className="py-2 px-3 font-medium">来源报告</th>
                  <th className="py-2 px-3 font-medium">责任部门</th>
                  <th className="py-2 px-3 font-medium">优先级</th>
                  <th className="py-2 px-3 font-medium">起止日期</th>
                  <th className="py-2 px-3 font-medium">状态 / 进度</th>
                  <th className="py-2 px-3 font-medium">完成时间 / 复盘结果</th>
                  <th className="py-2 pl-3 font-medium text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#14283D]">
                {filteredTasks.map((t) => (
                  <tr
                    key={t.task_id}
                    onClick={() => setSelectedTaskId(t.task_id)}
                    className={`cursor-pointer ${
                      selectedTask?.task_id === t.task_id
                        ? 'bg-[#0D253B]/70'
                        : 'hover:bg-[#0A192B]/60'
                    }`}
                  >
                    <td className="py-2.5 pr-3 font-mono-tabular text-teal-300 whitespace-nowrap">
                      {t.task_id}
                    </td>
                    <td className="py-2.5 px-3 max-w-[260px]">
                      <div className="font-medium text-[#F8FAFC]">{t.task_title}</div>
                      <div className="text-[11px] text-[#839BB5] line-clamp-1 mt-0.5">
                        {t.task_description}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular text-[#9BB2CA] whitespace-nowrap">
                      {t.source_report_id}
                    </td>
                    <td className="py-2.5 px-3 text-[#CBD5E1] whitespace-nowrap">
                      {t.department}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular text-rose-200 whitespace-nowrap">
                      {t.priority}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular text-[#9BB2CA] whitespace-nowrap">
                      {t.start_date} ~ {t.due_date}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded border ${statusBadgeClasses(
                          t.status
                        )}`}
                      >
                        {t.status} · {t.progress_pct ?? 0}%
                      </span>
                    </td>
                    <td className="py-2.5 px-3 max-w-[220px]">
                      <div className="text-[11px] font-mono-tabular text-[#8EA6C0]">
                        {t.completion_time || '未完成'}
                      </div>
                      <div className="text-[11px] text-[#CBD5E1] line-clamp-1">
                        {t.review_result || '待提交复盘'}
                      </div>
                    </td>
                    <td
                      className="py-2.5 pl-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        {t.status === '待审核' && (
                          <button
                            onClick={() => updateTrackedTask(t.task_id, { status: '待处理' })}
                            className="px-2 py-1 rounded bg-amber-500/20 text-amber-200 text-[11px]"
                          >
                            审过
                          </button>
                        )}
                        <button
                          onClick={() => openLogModal(t)}
                          className="px-2 py-1 rounded bg-[#0E243B] text-cyan-200 text-[11px]"
                        >
                          记录
                        </button>
                        <button
                          onClick={() => openEditModal(t)}
                          className="px-2 py-1 rounded bg-[#0E243B] text-[#DCE7F5] text-[11px]"
                        >
                          编辑
                        </button>
                        <button
                          onClick={() => deleteTrackedTask(t.task_id)}
                          className="px-2 py-1 rounded bg-rose-500/15 text-rose-200 text-[11px]"
                        >
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section 3: Selected Task Execution Timeline + Pre/Post Effect Tracking & AI Review */}
      {selectedTask && effectComparison && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left: Execution Notes & Manual Review */}
          <div className="xl:col-span-5 karst-panel rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11.5px] font-mono-tabular px-2 py-0.5 rounded bg-teal-500/15 text-teal-200 border border-teal-400/40">
                    {selectedTask.task_id}
                  </span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded border ${statusBadgeClasses(
                      selectedTask.status
                    )}`}
                  >
                    {selectedTask.status}
                  </span>
                </div>
                <h3 className="text-[15px] font-semibold text-[#F8FAFC] mt-2">
                  {selectedTask.task_title}
                </h3>
                <p className="text-[12px] text-[#8EA6C0] mt-1">
                  {selectedTask.task_description}
                </p>
              </div>
            </div>

            <div className="karst-subpanel rounded-lg p-3.5 text-[12px] text-[#CBD5E1] space-y-1.5 border border-[#1B3550]">
              <div>
                <span className="text-[#7890AA]">责任部门：</span>
                {selectedTask.department} ｜ <span className="text-[#7890AA]">优先级：</span>
                {selectedTask.priority}
              </div>
              <div>
                <span className="text-[#7890AA]">来源报告：</span>
                <span className="font-mono-tabular text-cyan-300">
                  {selectedTask.source_report_id}
                </span>
              </div>
              <div className="font-mono-tabular">
                <span className="text-[#7890AA]">执行周期：</span>
                {selectedTask.start_date} ~ {selectedTask.due_date} ｜{' '}
                <span className="text-[#7890AA]">完成时间：</span>
                {selectedTask.completion_time || '尚未完成'}
              </div>
            </div>

            {/* Execution Notes / Logs */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#E2E8F0]">执行记录轨迹</span>
                <button
                  onClick={() => openLogModal(selectedTask)}
                  className="px-2.5 py-1 rounded-lg bg-[#0D2339] hover:bg-[#143352] border border-teal-500/40 text-[11.5px] text-teal-200 flex items-center gap-1"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>添加执行记录</span>
                </button>
              </div>

              <div className="karst-subpanel rounded-lg p-3 border border-[#1A334D] max-h-[160px] overflow-y-auto text-[12px] text-[#CBD5E1] whitespace-pre-line leading-relaxed">
                {selectedTask.execution_notes || '暂无执行记录。'}
              </div>
            </div>

            {/* Submit Review Result */}
            <div className="space-y-2 pt-2 border-t border-[#183048]">
              <div className="text-[13px] font-medium text-[#E2E8F0]">
                效果复盘结论（review_result）
              </div>
              {selectedTask.review_result && (
                <div className="p-2.5 rounded-lg bg-[#0B2236] border border-teal-500/35 text-[12px] text-teal-100 leading-relaxed">
                  当前存档结论：{selectedTask.review_result}
                </div>
              )}
              <textarea
                rows={2}
                value={manualReviewText}
                onChange={(e) => setManualReviewText(e.target.value)}
                placeholder="输入人工效果核验结论，或右侧点击「采纳 AI 结论」..."
                className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-[12.5px] text-white placeholder-[#5D758F] outline-none focus:border-teal-400"
              />
              <button
                onClick={handleSubmitManualReview}
                className="px-3.5 py-1.5 rounded-lg bg-[#0C243A] hover:bg-[#133352] border border-teal-400/50 text-[12px] text-teal-200 flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>提交效果复盘并保存至数据库</span>
              </button>
            </div>
          </div>

          {/* Right: Pre/Post Strict Same-Scope Comparison + AI Effect Review */}
          <div className="xl:col-span-7 karst-panel rounded-xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-teal-300" />
                  <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                    同口径整改前后效果追踪与 AI 复盘
                  </h3>
                </div>
                <p className="text-[11.5px] text-[#7D96B0] mt-0.5">
                  {effectComparison.scopeConsistencyNotice}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={topicOverride}
                  onChange={(e) =>
                    setTopicOverride(
                      e.target.value as 'auto' | ExperienceTopicCategory | '全部话题'
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#071322] border border-[#22405D] text-[11.5px] text-[#E2E8F0]"
                >
                  <option value="auto">
                    自动话题({inferTaskTopicCategory(selectedTask)})
                  </option>
                  <option value="全部话题">全部话题</option>
                  {EXPERIENCE_TOPICS.map((tp) => (
                    <option key={tp} value={tp}>
                      {tp}
                    </option>
                  ))}
                </select>
                <select
                  value={windowDays}
                  onChange={(e) => setWindowDays(Number(e.target.value))}
                  className="px-2.5 py-1 rounded-lg bg-[#071322] border border-[#22405D] text-[11.5px] text-[#E2E8F0]"
                >
                  <option value={14}>前后各14天</option>
                  <option value={21}>前后各21天</option>
                  <option value={30}>前后各30天</option>
                </select>
              </div>
            </div>

            {/* Insufficiency Warning OR Pre/Post Metrics */}
            {!effectComparison.hasEnoughData && (
              <div className="px-4 py-3 rounded-lg bg-[#1D160B] border border-amber-500/45 text-[12.5px] text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">无法判断效果：</span>
                  <span>{effectComparison.insufficiencyReason}</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="karst-subpanel rounded-lg p-3 border border-[#1B3550]">
                <div className="text-[11px] text-[#7D96B0]">相关反馈样本数</div>
                <div className="text-[14px] font-mono-tabular text-[#F8FAFC] mt-1">
                  前 {effectComparison.pre.totalFeedbackCount} → 后{' '}
                  {effectComparison.post.totalFeedbackCount}
                </div>
                <div className="text-[11px] text-[#8EA6C0] mt-0.5">
                  变化 {effectComparison.deltas.feedbackCountDelta >= 0 ? '+' : ''}
                  {effectComparison.deltas.feedbackCountDelta} 条
                </div>
              </div>

              <div className="karst-subpanel rounded-lg p-3 border border-[#1B3550]">
                <div className="text-[11px] text-[#7D96B0]">负面反馈占比</div>
                <div className="text-[14px] font-mono-tabular text-[#F8FAFC] mt-1">
                  {effectComparison.pre.negativeRatePct !== null
                    ? `${effectComparison.pre.negativeRatePct}%`
                    : '--'}{' '}
                  →{' '}
                  {effectComparison.post.negativeRatePct !== null
                    ? `${effectComparison.post.negativeRatePct}%`
                    : '--'}
                </div>
                <div className="text-[11px] text-teal-300 mt-0.5 font-mono-tabular">
                  {effectComparison.deltas.negativeRateDeltaPct !== null
                    ? `变化 ${effectComparison.deltas.negativeRateDeltaPct > 0 ? '+' : ''}${
                        effectComparison.deltas.negativeRateDeltaPct
                      }%`
                    : '缺对比样本'}
                </div>
              </div>

              <div className="karst-subpanel rounded-lg p-3 border border-[#1B3550]">
                <div className="text-[11px] text-[#7D96B0]">OTA评价均分</div>
                <div className="text-[14px] font-mono-tabular text-[#F8FAFC] mt-1">
                  {effectComparison.pre.avgRating ?? '--'} →{' '}
                  {effectComparison.post.avgRating ?? '--'}
                </div>
                <div className="text-[11px] text-cyan-300 mt-0.5 font-mono-tabular">
                  {effectComparison.deltas.avgRatingDelta !== null
                    ? `变化 ${effectComparison.deltas.avgRatingDelta > 0 ? '+' : ''}${
                        effectComparison.deltas.avgRatingDelta
                      } 分`
                    : '缺评分样本'}
                </div>
              </div>

              <div className="karst-subpanel rounded-lg p-3 border border-[#1B3550]">
                <div className="text-[11px] text-[#7D96B0]">问卷满意度均分</div>
                <div className="text-[14px] font-mono-tabular text-[#F8FAFC] mt-1">
                  {effectComparison.pre.avgSatisfaction ?? '--'} →{' '}
                  {effectComparison.post.avgSatisfaction ?? '--'}
                </div>
                <div className="text-[11px] text-[#8EA6C0] mt-0.5 font-mono-tabular">
                  前{effectComparison.pre.profileCount}份 / 后{effectComparison.post.profileCount}份
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-7 h-[190px] karst-subpanel rounded-lg p-3 border border-[#1A334D]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={effectComparison.chartRows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#18314A" />
                    <XAxis dataKey="metric" tick={{ fill: '#8FA6BF', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#8FA6BF', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#071424',
                        borderColor: '#1E3F5D',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="整改前" fill="#64748B" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="整改后" fill="#14B8A6" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="lg:col-span-5 space-y-2.5">
                <div className="karst-subpanel rounded-lg p-3 border border-[#1A334D] text-[11.5px] space-y-1">
                  <div className="text-[#7D96B0]">前后窗引用记录 ID：</div>
                  <div className="text-[#CBD5E1] font-mono-tabular">
                    前：{effectComparison.pre.recordIds.join(', ') || '无'}
                  </div>
                  <div className="text-teal-200 font-mono-tabular">
                    后：{effectComparison.post.recordIds.join(', ') || '无'}
                  </div>
                </div>

                <button
                  onClick={handleRunAiReview}
                  disabled={taskReviewAiLoading}
                  className="w-full px-4 py-2.5 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 disabled:opacity-60 text-[#031018] font-semibold text-[13px] flex items-center justify-center gap-2"
                >
                  {taskReviewAiLoading ? (
                    <>
                      <RotateCcw className="w-4 h-4 animate-spin" />
                      <span>正在执行 AI 效果复盘...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>生成 AI 效果复盘报告</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Active AI Review Report */}
            {activeAiReview && (
              <div className="karst-subpanel rounded-xl p-4 border border-teal-400/45 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-[#18314A]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-mono-tabular text-teal-300">
                      {activeAiReview.id}
                    </span>
                    <span
                      className={`text-[11.5px] font-medium px-2 py-0.5 rounded border ${
                        activeAiReview.isExpectedOutcomeReached === '达到预期'
                          ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/45'
                          : activeAiReview.isExpectedOutcomeReached === '无法判断效果'
                          ? 'bg-amber-500/15 text-amber-200 border-amber-400/45'
                          : 'bg-cyan-500/15 text-cyan-200 border-cyan-400/45'
                      }`}
                    >
                      复盘结论：{activeAiReview.isExpectedOutcomeReached}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleAdoptAiReviewToTask(activeAiReview)}
                      className="px-2.5 py-1 rounded bg-[#0C243A] hover:bg-[#133352] border border-cyan-400/45 text-[11.5px] text-cyan-200"
                    >
                      采纳结论写入任务
                    </button>
                    <button
                      onClick={async () => {
                        const saved = await saveTaskReviewReport(activeAiReview);
                        if (saved) setActiveAiReview(saved);
                      }}
                      className="px-2.5 py-1 rounded bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/50 text-[11.5px] text-teal-200 flex items-center gap-1"
                    >
                      <Save className="w-3 h-3" />
                      <span>{activeAiReview.saved ? '已存档' : '保存复盘报告'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12.5px]">
                  <div className="space-y-1">
                    <div className="text-[11.5px] font-semibold text-teal-300">
                      1. 任务执行情况
                    </div>
                    <p className="text-[#E2E8F0] leading-relaxed">
                      {activeAiReview.taskExecutionSummary}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11.5px] font-semibold text-teal-300">
                      2. 指标变化（同口径对比）
                    </div>
                    <p className="text-[#CBD5E1] leading-relaxed">
                      {activeAiReview.metricChangesSummary}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11.5px] font-semibold text-amber-300">
                      4. 尚未解决的问题
                    </div>
                    <ul className="list-disc list-inside text-[#CBD5E1] space-y-0.5">
                      {activeAiReview.unresolvedIssues.map((u, i) => (
                        <li key={i}>{u}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11.5px] font-semibold text-cyan-300">
                      5. 下一步建议
                    </div>
                    <ul className="list-disc list-inside text-[#CBD5E1] space-y-0.5">
                      {activeAiReview.nextStepRecommendations.map((n, i) => (
                        <li key={i}>{n}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Section 4: Historical Task Effect Review Reports */}
      <div className="karst-panel rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-teal-300" />
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              历史效果复盘报告（{reviewReports.length} 份）
            </h3>
          </div>
          <span className="text-[11.5px] text-[#7890AA]">
            按任务留存历次同口径效果评估与整改复盘轨迹
          </span>
        </div>

        {reviewReports.length === 0 ? (
          <div className="karst-subpanel rounded-lg p-6 text-center text-[12.5px] text-[#7890AA]">
            暂无已保存的效果复盘报告。在上方选择任意运营任务并点击「生成 AI 效果复盘报告」后可保存归档。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {reviewReports.map((rep) => (
              <div
                key={rep.id}
                className="karst-subpanel rounded-lg p-3.5 border border-[#1B3550] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono-tabular text-teal-300">
                    {rep.id} · {rep.task_id}
                  </span>
                  <span
                    className={`text-[10.5px] px-1.5 py-0.5 rounded border ${
                      rep.isExpectedOutcomeReached === '达到预期'
                        ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/40'
                        : rep.isExpectedOutcomeReached === '无法判断效果'
                        ? 'bg-amber-500/15 text-amber-200 border-amber-400/40'
                        : 'bg-cyan-500/15 text-cyan-200 border-cyan-400/40'
                    }`}
                  >
                    {rep.isExpectedOutcomeReached}
                  </span>
                </div>
                <div className="text-[13px] font-medium text-[#F8FAFC] line-clamp-1">
                  {rep.task_title}
                </div>
                <div className="text-[11.5px] text-[#8EA6C0] line-clamp-2">
                  {rep.metricChangesSummary}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#162C42]">
                  <button
                    onClick={() => {
                      setSelectedTaskId(rep.task_id);
                      setActiveAiReview(rep);
                    }}
                    className="text-[12px] text-teal-300 hover:text-teal-200"
                  >
                    调阅详情
                  </button>
                  <button
                    onClick={() => deleteTaskReviewReport(rep.id)}
                    className="p-1 text-rose-300/80 hover:text-rose-200"
                    title="删除复盘报告"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Task Modal */}
      {taskModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTaskModal}
            className="w-full max-w-2xl karst-panel rounded-xl border border-teal-400/50 p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#19324B]">
              <h3 className="text-[16px] font-semibold text-[#F8FAFC]">
                {editingTask ? `编辑运营任务 ${editingTask.task_id}` : '新建梅山龙宫运营任务'}
              </h3>
              <button
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12.5px]">
              <div className="md:col-span-2">
                <label className="block text-[#8EA6C0] mb-1">任务标题 (task_title)*</label>
                <input
                  required
                  value={formState.task_title}
                  onChange={(e) => setFormState({ ...formState, task_title: e.target.value })}
                  placeholder="例如：地下河码头高峰分时排班与导视牌增设"
                  className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none focus:border-teal-400"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[#8EA6C0] mb-1">任务描述 (task_description)</label>
                <textarea
                  rows={2}
                  value={formState.task_description}
                  onChange={(e) =>
                    setFormState({ ...formState, task_description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <label className="block text-[#8EA6C0] mb-1">来源报告编号 (source_report_id)</label>
                <input
                  value={formState.source_report_id}
                  onChange={(e) =>
                    setFormState({ ...formState, source_report_id: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[#8EA6C0] mb-1">责任部门 (department)</label>
                <select
                  value={formState.department}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      department: e.target.value as OperationTaskRecord['department'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#8EA6C0] mb-1">优先级 (priority)</label>
                <select
                  value={formState.priority}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      priority: e.target.value as TrackedOperationTask['priority'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#8EA6C0] mb-1">任务状态 (status)</label>
                <select
                  value={formState.status}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      status: e.target.value as TrackedTaskStatus,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none"
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#8EA6C0] mb-1">开始日期 (start_date)</label>
                <input
                  type="date"
                  value={formState.start_date}
                  onChange={(e) => setFormState({ ...formState, start_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[#8EA6C0] mb-1">截止日期 (due_date)</label>
                <input
                  type="date"
                  value={formState.due_date}
                  onChange={(e) => setFormState({ ...formState, due_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[#8EA6C0] mb-1">关联效果追踪话题</label>
                <select
                  value={formState.topic_category}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      topic_category: e.target.value as ExperienceTopicCategory | '全部话题',
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none"
                >
                  <option value="全部话题">全部话题</option>
                  {EXPERIENCE_TOPICS.map((tp) => (
                    <option key={tp} value={tp}>
                      {tp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#8EA6C0] mb-1">
                  当前执行进度（{formState.progress_pct}%）
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={formState.progress_pct}
                  onChange={(e) =>
                    setFormState({ ...formState, progress_pct: Number(e.target.value) })
                  }
                  className="w-full accent-teal-400 mt-2"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#19324B]">
              <button
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="px-3.5 py-2 rounded-lg bg-[#0A1D31] border border-[#244769] text-[12.5px] text-[#9BB2CA]"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 text-[#031018] font-semibold text-[12.5px]"
              >
                {editingTask ? '保存修改' : '确认创建任务'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Execution Log & Progress Update Modal */}
      {logModalTask && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitExecutionLog}
            className="w-full max-w-lg karst-panel rounded-xl border border-teal-400/50 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#19324B]">
              <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                添加执行记录 · {logModalTask.task_id}
              </h3>
              <button
                type="button"
                onClick={() => setLogModalTask(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-[12.5px]">
              <div>
                <label className="block text-[#8EA6C0] mb-1">执行填写人</label>
                <input
                  value={logOperator}
                  onChange={(e) => setLogOperator(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#8EA6C0] mb-1">
                    推进后进度（{logProgress}%）
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={logProgress}
                    onChange={(e) => setLogProgress(Number(e.target.value))}
                    className="w-full accent-teal-400 mt-2"
                  />
                </div>
                <div>
                  <label className="block text-[#8EA6C0] mb-1">同步更新状态</label>
                  <select
                    value={logNextStatus}
                    onChange={(e) => setLogNextStatus(e.target.value as TrackedTaskStatus)}
                    className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none"
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#8EA6C0] mb-1">本次执行情况记录*</label>
                <textarea
                  required
                  rows={3}
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="描述现场施工进度、分时系统上线或物料安装情况..."
                  className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#22405D] text-white outline-none focus:border-teal-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#19324B]">
              <button
                type="button"
                onClick={() => setLogModalTask(null)}
                className="px-3.5 py-2 rounded-lg bg-[#0A1D31] border border-[#244769] text-[12.5px] text-[#9BB2CA]"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 text-[#031018] font-semibold text-[12.5px]"
              >
                保存执行记录
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
