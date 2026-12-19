import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useWorkbench } from '../context/WorkbenchContext';
import type { OperationTaskRecord } from '../types/workbench';

const STATUS_TABS: Array<'全部' | OperationTaskRecord['status']> = [
  '全部',
  '待审核',
  '执行中',
  '已完成',
  '已复盘',
];

const DEPARTMENTS: OperationTaskRecord['department'][] = [
  '游船运营部',
  '安全设施部',
  '导览讲解组',
  '票务与客流部',
  '品牌营销部',
];

export const FlowPage: React.FC = () => {
  const {
    db,
    tasks,
    createTask,
    updateTask,
    deleteTask,
    setInspectedEvidenceId,
    setActiveTab,
    runAiDiagnosis,
    aiLoading,
  } = useWorkbench();

  const [statusFilter, setStatusFilter] = useState<'全部' | OperationTaskRecord['status']>('全部');
  const [showCreate, setShowCreate] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');

  // New task form
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState<OperationTaskRecord['department']>('游船运营部');
  const [owner, setOwner] = useState('陈思远');
  const [dueDate, setDueDate] = useState('2026-12-28');
  const [evidenceText, setEvidenceText] = useState('EV-001,EV-002');
  const [progressNote, setProgressNote] = useState('');

  const visibleTasks = useMemo(() => {
    if (statusFilter === '全部') return tasks;
    return tasks.filter((t) => t.status === statusFilter);
  }, [tasks, statusFilter]);

  const aiDraft = db?.latest_ai_draft;

  const handleAdoptDraftTask = async (
    item: NonNullable<typeof aiDraft>['proposedTasks'][number]
  ) => {
    await createTask({
      title: item.title,
      department: item.department,
      owner: item.owner,
      dueDate: item.dueDate,
      evidenceIds: item.evidenceIds,
      status: '执行中',
      progressNote: `[AI归因立项] ${item.progressNote}`,
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const evidenceIds = evidenceText
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const ok = await createTask({
      title: title.trim(),
      department,
      owner: owner.trim() || '值班主管',
      dueDate,
      evidenceIds,
      status: '执行中',
      progressNote: progressNote.trim() || '已正式立项，责任部门推进整改中。',
    });
    if (ok) {
      setTitle('');
      setProgressNote('');
      setShowCreate(false);
    }
  };

  const handleSaveNote = async (taskId: string) => {
    if (!draftNote.trim()) return;
    await updateTask(taskId, { progressNote: draftNote.trim() });
    setEditingNoteId(null);
    setDraftNote('');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="karst-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[12px] text-sky-300 font-medium">
            02 流程层 · 严格 8 字段运营整改任务表
          </div>
          <h2 className="text-[19px] font-semibold text-[#EDF2F7] mt-1">
            任务流（引用证据 → 责任人 → 截止日期 → 执行状态）
          </h2>
          <p className="text-[13px] text-[#8FA5BE] mt-1">
            每一项任务都必须绑定知识层证据 ID，有明确责任人与截止日；只有现场执行完毕且经判断层指标核验后，才准闭环为「已复盘」。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => runAiDiagnosis()}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E2036] hover:bg-[#152D4A] border border-[#223C59] text-[12px] text-teal-300"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'AI 归因中...' : '刷新 AI 任务草案'}</span>
          </button>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-400 text-slate-950 font-semibold text-[12px]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>新建任务</span>
          </button>
        </div>
      </div>

      {/* Latest Gemini AI Task Draft Banner */}
      {aiDraft && (
        <div className="karst-panel rounded-xl p-5 border-teal-400/45 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-teal-300">
              <Sparkles className="w-4 h-4" />
              <span>
                Gemini 证据归因草案 {aiDraft.id}（基于 {aiDraft.sampleCount} 条证据 ·{' '}
                {aiDraft.dateRange}）
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-[#7890AA]">依据：</span>
              {aiDraft.evidenceCitations.map((eid) => (
                <button
                  key={eid}
                  onClick={() => setInspectedEvidenceId(eid)}
                  className="px-2 py-0.5 rounded bg-[#0E2238] border border-[#234568] font-mono-tabular text-sky-300"
                >
                  {eid}
                </button>
              ))}
            </div>
          </div>

          <p className="text-[13px] text-[#EDF2F7] leading-relaxed">{aiDraft.diagnosisSummary}</p>
          <p className="text-[12px] text-[#8FA5BE]">根因分析：{aiDraft.rootCause}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {aiDraft.proposedTasks.map((pt, idx) => (
              <div
                key={idx}
                className="karst-subpanel rounded-lg p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-[13px] font-semibold text-[#EDF2F7]">{pt.title}</div>
                  <div className="text-[11px] text-[#8FA5BE]">
                    {pt.department} · {pt.owner} · 建议截止 {pt.dueDate}
                  </div>
                  <div className="text-[12px] text-[#CBD5E1]">{pt.progressNote}</div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#152940]">
                  <div className="flex items-center gap-1 text-[11px]">
                    {pt.evidenceIds.map((eid) => (
                      <button
                        key={eid}
                        onClick={() => setInspectedEvidenceId(eid)}
                        className="font-mono-tabular text-sky-300 hover:underline"
                      >
                        {eid}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => handleAdoptDraftTask(pt)}
                    className="px-3 py-1.5 rounded bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-[11px]"
                  >
                    审核通过并写入任务表
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Task Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="karst-panel rounded-xl p-5 space-y-3 border-teal-500/40">
          <div className="text-[14px] font-semibold text-[#EDF2F7]">新建流程层整改任务</div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="任务名称（如：地下河码头加装排队LED屏）"
              className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            />
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value as OperationTaskRecord['department'])}
              className="px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="负责人"
              className="px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            />
            <input
              type="text"
              value={evidenceText}
              onChange={(e) => setEvidenceText(e.target.value)}
              placeholder="引用证据ID（逗号分隔，如 EV-001,EV-002）"
              className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            />
          </div>
          <textarea
            rows={2}
            value={progressNote}
            onChange={(e) => setProgressNote(e.target.value)}
            placeholder="执行简记与考核目标KPI..."
            className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-3.5 py-1.5 rounded bg-[#0E2036] text-[12px] text-[#94A8BF]"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded bg-teal-500 text-slate-950 font-semibold text-[12px]"
            >
              立项派发
            </button>
          </div>
        </form>
      )}

      {/* Status Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
                statusFilter === tab
                  ? 'bg-[#123047] text-teal-300 border border-teal-500/40'
                  : 'bg-[#091423] text-[#8FA5BE] border border-[#1A314A] hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <span className="text-[12px] text-[#7890AA]">
          8字段清单：①任务ID ②任务名称 ③引用证据ID ④部门 ⑤负责人 ⑥截止日 ⑦状态 ⑧执行简记
        </span>
      </div>

      {/* 8-Field Task Cards / Rows */}
      <div className="space-y-3">
        {visibleTasks.map((task) => (
          <div key={task.id} className="karst-panel rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="font-mono-tabular text-teal-300 font-semibold">{task.id}</span>
                  <span className="text-[#4F6882]">·</span>
                  <span className="text-[#CBD5E1]">{task.department}</span>
                  <span className="text-[#4F6882]">·</span>
                  <span className="text-[#8FA5BE]">负责人：{task.owner}</span>
                  <span className="text-[#4F6882]">·</span>
                  <span className="font-mono-tabular text-[#8FA5BE]">截止：{task.dueDate}</span>
                </div>
                <h3 className="text-[15px] font-semibold text-[#EDF2F7]">{task.title}</h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={task.status}
                  onChange={(e) =>
                    updateTask(task.id, {
                      status: e.target.value as OperationTaskRecord['status'],
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#040A13] border border-[#244466] text-[12px] text-teal-300 font-medium"
                >
                  <option value="待审核">待审核</option>
                  <option value="执行中">执行中</option>
                  <option value="已完成">已完成</option>
                  <option value="已复盘">已复盘</option>
                </select>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="p-1.5 rounded-lg text-[#6F86A0] hover:text-rose-400"
                  title="删除任务"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Progress Note */}
            {editingNoteId === task.id ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-[#040A13] border border-teal-500/50 text-[12px] text-[#EDF2F7]"
                />
                <button
                  onClick={() => handleSaveNote(task.id)}
                  className="px-3.5 py-2 rounded-lg bg-teal-500 text-slate-950 font-semibold text-[12px]"
                >
                  保存简记
                </button>
                <button
                  onClick={() => setEditingNoteId(null)}
                  className="px-3 py-2 rounded-lg bg-[#0E2036] text-[12px] text-[#94A8BF]"
                >
                  取消
                </button>
              </div>
            ) : (
              <div className="karst-subpanel rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <span className="text-[#CBD5E1] flex-1">{task.progressNote}</span>
                <button
                  onClick={() => {
                    setEditingNoteId(task.id);
                    setDraftNote(task.progressNote);
                  }}
                  className="text-teal-300 hover:underline shrink-0"
                >
                  编辑执行简记
                </button>
              </div>
            )}

            {/* Traceability & Rule Hint */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[#7890AA]">引用证据：</span>
                {task.evidenceIds.length === 0 ? (
                  <span className="text-amber-400">尚未绑定知识层证据</span>
                ) : (
                  task.evidenceIds.map((eid) => (
                    <button
                      key={eid}
                      onClick={() => setInspectedEvidenceId(eid)}
                      className="px-2 py-0.5 rounded bg-[#0E2238] hover:bg-[#163454] border border-[#234568] font-mono-tabular text-sky-300"
                    >
                      {eid}
                    </button>
                  ))
                )}
              </div>

              {task.status === '已完成' && (
                <button
                  onClick={() => setActiveTab('judgment')}
                  className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200 font-medium"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>按规则需前往 03 判断层核验指标后方可标记「已复盘」 →</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
