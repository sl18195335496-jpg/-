import React, { useState } from 'react';
import { BarChart3, CheckCircle2, Plus } from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkbench } from '../context/WorkbenchContext';
import type { WeeklyJudgmentRecord } from '../types/workbench';

const CONCLUSIONS: WeeklyJudgmentRecord['conclusion'][] = [
  '显著有效',
  '部分改善',
  '待观察',
  '需调整方案',
];

export const JudgmentPage: React.FC = () => {
  const { judgments, tasks, upsertJudgment, updateTask, setActiveTab } = useWorkbench();

  const [weekId, setWeekId] = useState('2026-W52');
  const [queueAlertCount, setQueueAlertCount] = useState('1');
  const [safetyGuideNegRate, setSafetyGuideNegRate] = useState('8.5');
  const [otaAvgScore, setOtaAvgScore] = useState('4.55');
  const [linkedTaskId, setLinkedTaskId] = useState(tasks[1]?.id || 'TK-002');
  const [conclusion, setConclusion] = useState<WeeklyJudgmentRecord['conclusion']>('显著有效');
  const [nextDecision, setNextDecision] = useState(
    'TK-002 地下河分时预约试运行达标，关闭 TK-002 并推进 TK-003 导览升级。'
  );
  const [alsoCloseTask, setAlsoCloseTask] = useState(true);

  const handleSubmitJudgment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weekId.trim()) return;
    const ok = await upsertJudgment({
      weekId: weekId.trim(),
      queueAlertCount: Number(queueAlertCount) || 0,
      safetyGuideNegRate: Number(safetyGuideNegRate) || 0,
      otaAvgScore: Number(otaAvgScore) || 4.0,
      linkedTaskId,
      conclusion,
      nextDecision: nextDecision.trim() || '持续跟踪三大核心信号变化。',
    });

    if (ok && alsoCloseTask && linkedTaskId) {
      await updateTask(linkedTaskId, { status: '已复盘' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="karst-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[12px] text-emerald-300 font-medium">
            03 判断层 · 严格 7 字段周度指标与决策复盘表
          </div>
          <h2 className="text-[19px] font-semibold text-[#EDF2F7] mt-1">
            复盘台（三大核心信号 → 关联任务 → 闭环结论）
          </h2>
          <p className="text-[13px] text-[#8FA5BE] mt-1">
            不搞几十个虚无指标，每周只盯 3 个判断信号，检验流程层整改动作是否真正改善游客体验。
          </p>
        </div>
        <button
          onClick={() => setActiveTab('flow')}
          className="px-3.5 py-2 rounded-lg bg-[#0E2036] hover:bg-[#152D4A] border border-[#223C59] text-[12px] text-[#EDF2F7]"
        >
          查看流程层关联任务 →
        </button>
      </div>

      {/* Multi-week Signal Evolution Chart */}
      <div className="karst-panel-glow rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-4 h-4 text-teal-300" />
          <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
            三信号周度演进曲线（验证整改动作有效性）
          </h3>
        </div>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={judgments} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="judgmentBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#0D9488" stopOpacity={0.35} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#162B42" vertical={false} />
              <XAxis
                dataKey="weekId"
                tick={{ fill: '#8FA5BE', fontSize: 11 }}
                axisLine={{ stroke: '#1B334D' }}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fill: '#7890AA', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis yAxisId="right" orientation="right" domain={[3.5, 5]} hide />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#050E1B',
                  borderColor: '#23496D',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar
                yAxisId="left"
                dataKey="safetyGuideNegRate"
                name="安全导览负评(%)"
                fill="url(#judgmentBarGrad)"
                radius={[5, 5, 0, 0]}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="queueAlertCount"
                name="排队异常数(条)"
                stroke="#FBBF24"
                strokeWidth={2.4}
                dot={{ r: 3.5, fill: '#FBBF24' }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="otaAvgScore"
                name="OTA周均分"
                stroke="#38BDF8"
                strokeWidth={2.4}
                dot={{ r: 3.5, fill: '#38BDF8' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Record Weekly Judgment Form */}
      <form onSubmit={handleSubmitJudgment} className="karst-panel rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#EDF2F7]">
          <Plus className="w-4 h-4 text-teal-400" />
          <span>录入 / 更新周度信号与闭环复盘结论</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] text-[#7890AA] mb-1">周期编号</label>
            <input
              type="text"
              value={weekId}
              onChange={(e) => setWeekId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] font-mono-tabular text-[#EDF2F7]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#7890AA] mb-1">信号1：排队异常(条)</label>
            <input
              type="number"
              value={queueAlertCount}
              onChange={(e) => setQueueAlertCount(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] font-mono-tabular text-[#EDF2F7]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#7890AA] mb-1">信号2：安全导览负评(%)</label>
            <input
              type="number"
              step="0.1"
              value={safetyGuideNegRate}
              onChange={(e) => setSafetyGuideNegRate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] font-mono-tabular text-[#EDF2F7]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#7890AA] mb-1">信号3：OTA均分</label>
            <input
              type="number"
              step="0.01"
              max={5}
              min={1}
              value={otaAvgScore}
              onChange={(e) => setOtaAvgScore(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] font-mono-tabular text-[#EDF2F7]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#7890AA] mb-1">关联任务</label>
            <select
              value={linkedTaskId}
              onChange={(e) => setLinkedTaskId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            >
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[#7890AA] mb-1">复盘结论</label>
            <select
              value={conclusion}
              onChange={(e) =>
                setConclusion(e.target.value as WeeklyJudgmentRecord['conclusion'])
              }
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            >
              {CONCLUSIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <input
            type="text"
            value={nextDecision}
            onChange={(e) => setNextDecision(e.target.value)}
            placeholder="下周运营决策动作..."
            className="flex-1 px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
          />
          <label className="inline-flex items-center gap-2 text-[12px] text-[#CBD5E1] whitespace-nowrap cursor-pointer">
            <input
              type="checkbox"
              checked={alsoCloseTask}
              onChange={(e) => setAlsoCloseTask(e.target.checked)}
              className="accent-teal-500"
            />
            <span>同步将关联任务标记为「已复盘」闭环</span>
          </label>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-[12px] whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>写入周度复盘台</span>
          </button>
        </div>
      </form>

      {/* Strict 7-Field Weekly Table */}
      <div className="karst-panel rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-[#182D45] flex items-center justify-between text-[12px]">
          <span className="font-semibold text-[#EDF2F7] text-[14px]">
            周度指标与决策复盘表（共 {judgments.length} 周）
          </span>
          <span className="text-[#7890AA]">
            7字段清单：①周期 ②排队异常数 ③安全导览负评% ④OTA均分 ⑤关联任务 ⑥复盘结论 ⑦下周决策
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#050C17] border-b border-[#182D45] text-[#7890AA]">
                <th className="py-2.5 px-4 font-medium">周期</th>
                <th className="py-2.5 px-3 font-medium text-right">排队异常数</th>
                <th className="py-2.5 px-3 font-medium text-right">安全导览负评%</th>
                <th className="py-2.5 px-3 font-medium text-right">OTA周均分</th>
                <th className="py-2.5 px-4 font-medium">关联任务</th>
                <th className="py-2.5 px-3 font-medium">复盘结论</th>
                <th className="py-2.5 px-4 font-medium">下周决策动作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#13253B]">
              {judgments.map((row) => (
                <tr key={row.weekId} className="hover:bg-[#0D1E33] transition-colors">
                  <td className="py-3 px-4 font-mono-tabular text-teal-300 font-semibold">
                    {row.weekId}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular text-amber-300">
                    {row.queueAlertCount} 条
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular text-[#EDF2F7]">
                    {row.safetyGuideNegRate}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular text-sky-300">
                    {row.otaAvgScore}
                  </td>
                  <td className="py-3 px-4 font-mono-tabular text-teal-300">
                    {row.linkedTaskId}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={
                        row.conclusion === '显著有效'
                          ? 'text-emerald-300 font-medium'
                          : row.conclusion === '部分改善'
                          ? 'text-teal-300 font-medium'
                          : 'text-amber-400 font-medium'
                      }
                    >
                      {row.conclusion}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#CBD5E1] max-w-md">{row.nextDecision}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
