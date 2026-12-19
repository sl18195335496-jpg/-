import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  GitPullRequest,
  Layers,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KarstZoneMap } from '../components/KarstZoneMap';
import { useWorkbench } from '../context/WorkbenchContext';

export const OverviewPage: React.FC = () => {
  const {
    db,
    filteredEvidence,
    tasks,
    judgments,
    setActiveTab,
    setInspectedEvidenceId,
    updateTask,
    runAiDiagnosis,
    aiLoading,
  } = useWorkbench();

  const latestWeek = judgments[judgments.length - 1];
  const prevWeek = judgments.length >= 2 ? judgments[judgments.length - 2] : undefined;

  const stats = useMemo(() => {
    const queueAlertNow = filteredEvidence.filter(
      (e) => e.category === '排队拥堵' && e.sentiment === '负面'
    ).length;

    const safetyGuideTotal = filteredEvidence.filter(
      (e) => e.category === '路面湿滑' || e.category === '灯光导览'
    );
    const safetyGuideNeg = safetyGuideTotal.filter((e) => e.sentiment === '负面').length;
    const liveNegRate =
      filteredEvidence.length > 0
        ? Number(((safetyGuideNeg / filteredEvidence.length) * 100).toFixed(1))
        : 0;

    const pendingTasks = tasks.filter((t) => t.status === '待审核' || t.status === '执行中');
    const closedTasks = tasks.filter((t) => t.status === '已复盘').length;
    const simulatedCount = filteredEvidence.filter((e) => e.dataOrigin === '模拟数据').length;

    return {
      queueAlertNow,
      liveNegRate,
      pendingTasks,
      closedTasks,
      simulatedCount,
    };
  }, [filteredEvidence, tasks]);

  const rules = db?.rules;
  const queueThreshold = rules?.queueThreshold ?? 2;
  const negRateThreshold = rules?.negRateThreshold ?? 15;
  const otaTarget = rules?.otaTargetScore ?? 4.3;

  const latestQueue = latestWeek ? latestWeek.queueAlertCount : stats.queueAlertNow;
  const latestNegRate = latestWeek ? latestWeek.safetyGuideNegRate : stats.liveNegRate;
  const latestOta = latestWeek ? latestWeek.otaAvgScore : 4.25;

  const queueDelta = prevWeek ? latestQueue - prevWeek.queueAlertCount : 0;
  const negDelta = prevWeek
    ? Number((latestNegRate - prevWeek.safetyGuideNegRate).toFixed(1))
    : 0;
  const otaDelta = prevWeek ? Number((latestOta - prevWeek.otaAvgScore).toFixed(2)) : 0;

  return (
    <div className="space-y-5">
      {/* 1. Luminous Hero Pipeline: Scenario + Connected 3-Layer Flow */}
      <div className="karst-panel-glow rounded-xl p-5 lg:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#1D3B59]">
          <div>
            <div className="flex items-center gap-2 text-[12px] text-teal-300 font-medium">
              <Layers className="w-4 h-4 text-teal-300" />
              <span>
                服务对象：{rules?.targetUserRole || '景区现场运营主管'} · 每周重复闭环
              </span>
            </div>
            <h2 className="text-[22px] font-semibold tracking-tight text-[#F8FAFC] mt-1">
              梅山龙宫游客体验与运营决策闭环工作台
            </h2>
            <p className="text-[13px] text-[#9BB2CA] mt-1 max-w-3xl">
              {rules?.weeklyRoutine ||
                '每周例行汇集游船/步道/导览反馈 → 识别3个核心异常信号 → 派单整改并下周复核指标'}
            </p>
          </div>
          <button
            onClick={async () => {
              const draft = await runAiDiagnosis();
              if (draft) setActiveTab('flow');
            }}
            disabled={aiLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-teal-400 via-cyan-300 to-sky-400 hover:brightness-110 disabled:opacity-50 text-slate-950 font-semibold text-[13px] whitespace-nowrap shadow-[0_0_24px_rgba(45,212,191,0.32)] transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>{aiLoading ? 'AI 归因提炼中...' : 'AI 从知识层生成任务草案'}</span>
          </button>
        </div>

        {/* Connected 3-Layer Architectural Chain */}
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-center mt-5">
          <button
            onClick={() => setActiveTab('knowledge')}
            className="lg:col-span-3 text-left karst-subpanel hover:border-teal-400/55 rounded-xl p-4 transition-all group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-teal-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                01 知识层 · 证据表（8字段）
              </span>
              <ArrowRight className="w-4 h-4 text-[#5D758F] group-hover:text-teal-300 transition-colors" />
            </div>
            <div className="text-[24px] font-semibold font-mono-tabular text-[#F8FAFC] mt-2">
              {filteredEvidence.length}
              <span className="text-[12px] text-[#8FA5BE] font-normal ml-1.5">
                条证据（{stats.simulatedCount}条模拟）
              </span>
            </div>
            <div className="text-[11px] text-[#7890AA] mt-1">
              资料 · 来源 · 区域 · 分类 · 情绪
            </div>
          </button>

          <div className="hidden lg:flex lg:col-span-1 flex-col items-center justify-center text-teal-400/70">
            <ChevronRight className="w-5 h-5" />
            <span className="text-[10px] text-[#7890AA] mt-0.5 whitespace-nowrap">AI归因</span>
          </div>

          <button
            onClick={() => setActiveTab('flow')}
            className="lg:col-span-3 text-left karst-subpanel hover:border-sky-400/55 rounded-xl p-4 transition-all group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-sky-300 flex items-center gap-1.5">
                <GitPullRequest className="w-3.5 h-3.5" />
                02 流程层 · 任务流（8字段）
              </span>
              <ArrowRight className="w-4 h-4 text-[#5D758F] group-hover:text-sky-300 transition-colors" />
            </div>
            <div className="text-[24px] font-semibold font-mono-tabular text-[#F8FAFC] mt-2">
              {stats.pendingTasks.length}
              <span className="text-[12px] text-[#8FA5BE] font-normal ml-1.5">
                项推进中（{stats.closedTasks}项已闭环）
              </span>
            </div>
            <div className="text-[11px] text-[#7890AA] mt-1">
              引用证据 → 责任人 → 截止日期
            </div>
          </button>

          <div className="hidden lg:flex lg:col-span-1 flex-col items-center justify-center text-sky-400/70">
            <ChevronRight className="w-5 h-5" />
            <span className="text-[10px] text-[#7890AA] mt-0.5 whitespace-nowrap">周度核验</span>
          </div>

          <button
            onClick={() => setActiveTab('judgment')}
            className="lg:col-span-3 text-left karst-subpanel hover:border-emerald-400/55 rounded-xl p-4 transition-all group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                03 判断层 · 复盘台（7字段）
              </span>
              <ArrowRight className="w-4 h-4 text-[#5D758F] group-hover:text-emerald-300 transition-colors" />
            </div>
            <div className="text-[24px] font-semibold font-mono-tabular text-[#F8FAFC] mt-2">
              {judgments.length}
              <span className="text-[12px] text-[#8FA5BE] font-normal ml-1.5">
                周追踪（{latestWeek?.weekId || '—'}）
              </span>
            </div>
            <div className="text-[11px] text-[#7890AA] mt-1">
              3核心信号对比 · 下周决策结论
            </div>
          </button>
        </div>
      </div>

      {/* 2. Three Core Judgment Signals with Inline Sparklines */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Signal 01 */}
        <div className="karst-panel rounded-xl p-5 overflow-hidden">
          <div className="h-[2px] -mx-5 -mt-5 mb-4 bg-gradient-to-r from-amber-400/80 via-amber-400/20 to-transparent" />
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-[#9BB2CA]">信号 01 · 地下河排队异常数</span>
            <span
              className={`font-medium ${
                latestQueue > queueThreshold ? 'text-amber-300' : 'text-teal-300'
              }`}
            >
              {latestQueue > queueThreshold
                ? `超警戒（≤${queueThreshold}条）`
                : `正常（≤${queueThreshold}条）`}
            </span>
          </div>
          <div className="flex items-end justify-between gap-3 mt-2">
            <div>
              <div className="text-[32px] font-semibold font-mono-tabular text-amber-300 leading-none">
                {latestQueue}
                <span className="text-[13px] text-[#7890AA] ml-1.5">条/周</span>
              </div>
              <div className="inline-flex items-center gap-1 text-[12px] font-mono-tabular text-teal-300 mt-2">
                <TrendingDown className="w-3.5 h-3.5" />
                较上周 {queueDelta > 0 ? `+${queueDelta}` : queueDelta}
              </div>
            </div>
            <div className="w-28 h-12 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={judgments}>
                  <defs>
                    <linearGradient id="sparkAmber" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="queueAlertCount"
                    stroke="#FBBF24"
                    strokeWidth={2}
                    fill="url(#sparkAmber)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="text-[11px] text-[#7890AA] mt-3 pt-2.5 border-t border-[#162C44]">
            知识层累计排队负面证据 <strong className="text-[#CBD5E1]">{stats.queueAlertNow}</strong> 条 · 关联任务 TK-002
          </div>
        </div>

        {/* Signal 02 */}
        <div className="karst-panel rounded-xl p-5 overflow-hidden">
          <div className="h-[2px] -mx-5 -mt-5 mb-4 bg-gradient-to-r from-teal-400/85 via-teal-400/20 to-transparent" />
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-[#9BB2CA]">信号 02 · 安全与导览负评占比</span>
            <span
              className={`font-medium ${
                latestNegRate > negRateThreshold ? 'text-amber-300' : 'text-teal-300'
              }`}
            >
              {latestNegRate > negRateThreshold
                ? `偏高（≤${negRateThreshold}%）`
                : `已达标（≤${negRateThreshold}%）`}
            </span>
          </div>
          <div className="flex items-end justify-between gap-3 mt-2">
            <div>
              <div className="text-[32px] font-semibold font-mono-tabular text-teal-300 leading-none">
                {latestNegRate}%
              </div>
              <div className="inline-flex items-center gap-1 text-[12px] font-mono-tabular text-teal-300 mt-2">
                <TrendingDown className="w-3.5 h-3.5" />
                较上周 {negDelta > 0 ? `+${negDelta}%` : `${negDelta}%`}
              </div>
            </div>
            <div className="w-28 h-12 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={judgments}>
                  <defs>
                    <linearGradient id="sparkTeal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.48} />
                      <stop offset="95%" stopColor="#14B8A6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="safetyGuideNegRate"
                    stroke="#2DD4BF"
                    strokeWidth={2}
                    fill="url(#sparkTeal)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="text-[11px] text-[#7890AA] mt-3 pt-2.5 border-t border-[#162C44]">
            防滑改造 TK-001 显著压降负评 · 当前关注碧水莲宫导览 TK-003
          </div>
        </div>

        {/* Signal 03 */}
        <div className="karst-panel rounded-xl p-5 overflow-hidden">
          <div className="h-[2px] -mx-5 -mt-5 mb-4 bg-gradient-to-r from-sky-400/85 via-sky-400/20 to-transparent" />
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-[#9BB2CA]">信号 03 · OTA 周度综合均分</span>
            <span
              className={`font-medium ${
                latestOta >= otaTarget ? 'text-teal-300' : 'text-amber-300'
              }`}
            >
              {latestOta >= otaTarget ? `达成目标（≥${otaTarget}）` : `冲刺目标（≥${otaTarget}）`}
            </span>
          </div>
          <div className="flex items-end justify-between gap-3 mt-2">
            <div>
              <div className="text-[32px] font-semibold font-mono-tabular text-[#F8FAFC] leading-none">
                {latestOta}
                <span className="text-[13px] text-[#7890AA] ml-1.5">/ 5.0</span>
              </div>
              <div className="inline-flex items-center gap-1 text-[12px] font-mono-tabular text-sky-300 mt-2">
                <TrendingUp className="w-3.5 h-3.5" />
                较上周 {otaDelta >= 0 ? `+${otaDelta}` : otaDelta}
              </div>
            </div>
            <div className="w-28 h-12 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={judgments}>
                  <defs>
                    <linearGradient id="sparkSky" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.48} />
                      <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="otaAvgScore"
                    stroke="#38BDF8"
                    strokeWidth={2}
                    fill="url(#sparkSky)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="text-[11px] text-[#7890AA] mt-3 pt-2.5 border-t border-[#162C44]">
            连续 4 周稳步上扬（3.85 → {latestOta}），验证整改方向有效
          </div>
        </div>
      </div>

      {/* 3. Karst Zone Map + Multi-Week Judgment Trend Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-7">
          <KarstZoneMap />
        </div>

        <div className="xl:col-span-5 karst-panel rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-[15px] font-semibold text-[#F1F5F9]">
              判断层三信号周度趋势（W47 – W51）
            </h3>
            <p className="text-[12px] text-[#7890AA] mt-0.5">
              直观展示每次派单整改后，负评占比与 OTA 评分的联动变化
            </p>
          </div>

          <div className="h-[214px] w-full mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={judgments} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="negAreaGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2DD4BF" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#2DD4BF" stopOpacity={0.02} />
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
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="safetyGuideNegRate"
                  name="安全导览负评%"
                  stroke="#2DD4BF"
                  strokeWidth={2.2}
                  fill="url(#negAreaGlow)"
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="queueAlertCount"
                  name="排队异常数"
                  stroke="#FBBF24"
                  strokeWidth={2.2}
                  dot={{ r: 3.5, fill: '#FBBF24' }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="otaAvgScore"
                  name="OTA均分"
                  stroke="#38BDF8"
                  strokeWidth={2.2}
                  dot={{ r: 3.5, fill: '#38BDF8' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4. Actionable Task Queue */}
      <div className="karst-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[#F1F5F9]">
              本周待推进整改任务（点击证据ID可即时溯源）
            </h3>
            <p className="text-[12px] text-[#7890AA] mt-0.5">
              每项判断直接落地到部门、责任人、截止日与原始游客反馈依据
            </p>
          </div>
          <button
            onClick={() => setActiveTab('flow')}
            className="text-[12px] text-teal-300 hover:text-teal-200 font-medium"
          >
            进入流程层完整台账 →
          </button>
        </div>

        <div className="space-y-3">
          {tasks.slice(0, 3).map((task) => (
            <div
              key={task.id}
              className="karst-subpanel hover:border-[#274B70] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="font-mono-tabular text-teal-300 font-semibold">{task.id}</span>
                  <span className="text-[#4F6882]">·</span>
                  <span
                    className={
                      task.status === '已复盘'
                        ? 'text-emerald-300 font-medium'
                        : task.status === '待审核'
                        ? 'text-amber-300 font-medium'
                        : 'text-sky-300 font-medium'
                    }
                  >
                    {task.status}
                  </span>
                  <span className="text-[#4F6882]">·</span>
                  <span className="text-[#9BB2CA]">
                    {task.department}（{task.owner}）
                  </span>
                  <span className="text-[#4F6882]">·</span>
                  <span className="font-mono-tabular text-[#7890AA]">截止 {task.dueDate}</span>
                </div>

                <div className="text-[14px] font-semibold text-[#F1F5F9]">{task.title}</div>
                <p className="text-[12px] text-[#8FA5BE]">{task.progressNote}</p>

                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                  <span className="text-[#7890AA]">引用证据：</span>
                  {task.evidenceIds.map((eid) => (
                    <button
                      key={eid}
                      onClick={() => setInspectedEvidenceId(eid)}
                      className="px-2 py-0.5 rounded bg-[#0D233B] hover:bg-[#153659] border border-[#244B73] font-mono-tabular text-sky-300 transition-colors"
                    >
                      {eid}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {task.status === '待审核' && (
                  <button
                    onClick={() => updateTask(task.id, { status: '执行中' })}
                    className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-teal-400 to-cyan-300 hover:brightness-110 text-slate-950 font-semibold text-[12px] whitespace-nowrap"
                  >
                    审核通过并派单
                  </button>
                )}
                {task.status === '执行中' && (
                  <button
                    onClick={() => setActiveTab('flow')}
                    className="px-3.5 py-2 rounded-lg bg-[#0F2740] hover:bg-[#163759] border border-[#28507A] text-[12px] text-teal-300 whitespace-nowrap"
                  >
                    更新执行进度
                  </button>
                )}
                {task.status === '已完成' && (
                  <button
                    onClick={() => setActiveTab('judgment')}
                    className="px-3.5 py-2 rounded-lg bg-[#0F2740] hover:bg-[#163759] border border-emerald-500/40 text-[12px] text-emerald-300 whitespace-nowrap"
                  >
                    前往判断层核验闭环
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
