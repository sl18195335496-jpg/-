import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Database,
  FileBarChart2,
  Filter,
  Info,
  Lightbulb,
  X,
} from 'lucide-react';
import { getOperationsSnapshot, OPS_TIME_RANGES } from '../data/operationsMock';
import type { ChapterId } from '../types/game';
import type { OpsTimeRange } from '../types/operations';

interface OperationsDashboardProps {
  onPreviewChapter?: (id: ChapterId) => void;
  onBackToVisitorHome?: () => void;
}

interface DetailDrawerState {
  category: string;
  title: string;
  metrics: Array<{ label: string; value: string }>;
  description: string;
  insight: string;
  action: string;
  samples?: string[];
  chapterId?: ChapterId;
}

const TOOLTIP_STYLE = {
  backgroundColor: '#0A1821',
  border: '1px solid rgba(200, 161, 90, 0.38)',
  borderRadius: '4px',
  color: '#F6EFE2',
  fontSize: '12px',
};

const AUDIENCE_COLORS = ['#C8A15A', '#58A8A0'];
const INTERACTION_COLORS = ['#58A8A0', '#C8A15A', '#5B8FA8', '#C2564B'];

const ALL_CHAPTER_IDS: ChapterId[] = [1, 2, 3, 4, 5];

function formatNumber(n: number): string {
  return n.toLocaleString('zh-CN');
}

export const OperationsDashboard: React.FC<OperationsDashboardProps> = ({
  onPreviewChapter,
  onBackToVisitorHome,
}) => {
  const [range, setRange] = useState<OpsTimeRange>('7d');
  const [selectedChapterIds, setSelectedChapterIds] = useState<ChapterId[]>(ALL_CHAPTER_IDS);
  const [chapterBarMode, setChapterBarMode] = useState<'rate' | 'volume'>('rate');
  const [detail, setDetail] = useState<DetailDrawerState | null>(null);
  const [showSchemaNote, setShowSchemaNote] = useState(false);

  const snapshot = useMemo(() => getOperationsSnapshot(range), [range]);

  const filteredChapters = useMemo(() => {
    const list = snapshot.chapters.filter((ch) => selectedChapterIds.includes(ch.chapterId));
    return list.length > 0 ? list : snapshot.chapters;
  }, [snapshot.chapters, selectedChapterIds]);

  const toggleChapterFilter = (id: ChapterId) => {
    setSelectedChapterIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== id);
      }
      return [...prev, id].sort() as ChapterId[];
    });
  };

  const openChapterDetail = (chapterId: ChapterId) => {
    const ch = snapshot.chapters.find((c) => c.chapterId === chapterId);
    if (!ch) return;
    setDetail({
      category: `章节诊断 · 第 ${ch.chapterId} 章`,
      title: `${ch.title}（${ch.sealName}）`,
      metrics: [
        { label: '访问人数', value: `${formatNumber(ch.visits)} 人` },
        { label: '完成人次', value: `${formatNumber(ch.completions)} 人次` },
        { label: '章节完成率', value: `${ch.completionRatePct}%` },
        { label: '中途退出率', value: `${ch.exitRatePct}%` },
        { label: '平均得分 / 满分', value: `${ch.avgScore} / ${ch.maxScore} 分` },
        { label: '平均停留时长', value: `${ch.avgDurationMin} 分钟` },
      ],
      description: `核心学到内容：${ch.learnedTakeaway}。主要流失节点：${ch.topDropPoint}。`,
      insight: `游客高频关注词：${ch.interestKeywords.join('、')}。`,
      action: ch.improvementSuggestion,
      chapterId: ch.chapterId,
    });
  };

  const maxFunnelUsers = snapshot.journeyFunnel[0]?.users || 1;

  return (
    <div className="bg-[#071117] text-[#F3EDE2] min-h-[calc(100vh-56px)] py-8 sm:py-12 pb-24 md:pb-16 animate-chapter">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Header & Prominent Demo Data Banner */}
        <header className="space-y-5 pb-6 border-b border-[#C8A15A]/20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
                <span className="text-[11px] tracking-[0.2em] text-[#C8A15A] font-medium">
                  OPERATIONS COCKPIT · 景区管理端
                </span>
                <span className="px-2 py-0.5 text-[11px] font-semibold border border-[#C2564B]/65 bg-[#C2564B]/18 text-[#F4B4AC]">
                  演示数据 · 未接真实数据库
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#FBF6EA]">
                梅山龙宫·寻龙纪 景区运营驾驶舱
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-[#B7BFC2] max-w-3xl leading-relaxed">
                面向景区管理人员，聚焦回答核心问题：<strong className="text-[#F6EFE2]">游客玩了什么、学到了什么、对什么感兴趣，以及景区可以据此改进什么。</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onBackToVisitorHome && (
                <button
                  type="button"
                  onClick={onBackToVisitorHome}
                  className="px-3.5 py-2 min-h-[38px] border border-white/18 text-xs text-[#D7CFC0] hover:text-[#FBF6EA] hover:border-[#C8A15A]/50 cursor-pointer"
                >
                  返回游客端首页
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowSchemaNote((v) => !v)}
                className="px-3.5 py-2 min-h-[38px] border border-[#58A8A0]/45 text-xs text-[#A8DFD9] hover:bg-[#58A8A0]/12 cursor-pointer inline-flex items-center gap-1.5"
              >
                <Database className="w-3.5 h-3.5" />
                <span>后端接入规范</span>
                {showSchemaNote ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Explicit Demo Disclaimer Notice */}
          <div className="flex items-start gap-3 px-4 py-3 border border-[#C2564B]/40 bg-[#C2564B]/[0.09] text-xs text-[#F2D5D1] leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-[#E07C72] shrink-0 mt-0.5" />
            <p>
              <strong>数据声明：</strong>
              {snapshot.disclaimer} 统计口径周期：{snapshot.rangeLabel}（快照时间 {snapshot.generatedAt}）。
            </p>
          </div>

          {/* Optional Backend Schema Readiness Accordion */}
          {showSchemaNote && (
            <div className="border border-[#58A8A0]/30 bg-[#0B1A22] p-4 sm:p-5 text-xs space-y-2.5 text-[#C7D3D6]">
              <p className="font-semibold text-[#58A8A0]">
                数据结构已按真实后端 API 契约预留（schemaVersion: {snapshot.schemaVersion}）
              </p>
              <p className="leading-relaxed">
                当前数据来源于前端演示适配器 <code className="text-[#E6C782]">getOperationsSnapshot(range)</code>，所有指标严格遵循 <code className="text-[#E6C782]">OpsDashboardPayload</code> 接口定义（位于 <code className="text-[#E6C782]">src/types/operations.ts</code>）。后续景区接入真实游客埋点数据库后，只需将数据源切换为服务端 <code className="text-[#E6C782]">GET /api/operations/overview?range=7d|30d|90d|holiday</code> 并返回 <code className="text-[#E6C782]">dataSource: &apos;api&apos;</code>，全部图表即可无缝切换为真实数据。
              </p>
              <p className="text-[11px] text-[#94A4A8]">
                建议埋点字段：游客匿名会话 ID、访问时间、章节进入/完成/退出事件、选择版本（儿童/青年）、交互类型、AI 提问脱敏主题标签、任务卡与海报导出事件。
              </p>
            </div>
          )}

          {/* Filter Bar: Time Range + Chapter Comparison Filter */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#9AA8AC] inline-flex items-center gap-1 mr-1">
                <Filter className="w-3.5 h-3.5" />
                时间筛选：
              </span>
              {OPS_TIME_RANGES.map((item) => {
                const active = range === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRange(item.id)}
                    title={item.note}
                    className={`px-3.5 py-2 min-h-[36px] text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#C8A15A] text-[#071117] border-[#C8A15A] font-semibold'
                        : 'border-white/15 bg-[#0B1A22] text-[#D7CFC0] hover:border-[#C8A15A]/50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#9AA8AC] mr-1">章节对比：</span>
              {ALL_CHAPTER_IDS.map((id) => {
                const active = selectedChapterIds.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleChapterFilter(id)}
                    className={`px-2.5 py-1.5 text-[11px] border cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#58A8A0]/20 border-[#58A8A0] text-[#D6F6F3] font-medium'
                        : 'border-white/12 bg-transparent text-[#8F9DA1] hover:text-[#D7CFC0]'
                    }`}
                  >
                    第{id}章
                  </button>
                );
              })}
              {selectedChapterIds.length < 5 && (
                <button
                  type="button"
                  onClick={() => setSelectedChapterIds(ALL_CHAPTER_IDS)}
                  className="px-2 py-1.5 text-[11px] text-[#C8A15A] hover:underline cursor-pointer"
                >
                  全选
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Core Answer Executive Strip */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              title: '游客玩了什么',
              text: snapshot.executiveSummary.playedSummary,
              accent: 'border-l-[#58A8A0]',
            },
            {
              title: '游客学到了什么',
              text: snapshot.executiveSummary.learnedSummary,
              accent: 'border-l-[#C8A15A]',
            },
            {
              title: '对什么最感兴趣',
              text: snapshot.executiveSummary.interestSummary,
              accent: 'border-l-[#5B8FA8]',
            },
            {
              title: '优先改进建议',
              text: snapshot.executiveSummary.priorityAction,
              accent: 'border-l-[#C2564B]',
            },
          ].map((card) => (
            <div
              key={card.title}
              className={`bg-[#0B1A22] border border-white/10 border-l-2 ${card.accent} p-4 space-y-1.5`}
            >
              <p className="text-[11px] tracking-wider text-[#C8A15A] font-medium inline-flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" />
                <span>{card.title}</span>
              </p>
              <p className="text-xs text-[#E4DFD4] leading-relaxed">{card.text}</p>
            </div>
          ))}
        </section>

        {/* 4 Core KPI Summary Cards (Clickable for Details) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              id: 'visits',
              label: '游客访问总量',
              value: formatNumber(snapshot.kpis.totalVisits),
              unit: '人次',
              delta: `+${snapshot.kpis.visitsDeltaPct}%`,
              sub: '扫码及页面访问（演示数据）',
              onClick: () =>
                setDetail({
                  category: '核心指标 · 流量规模',
                  title: '游客访问总量',
                  metrics: [
                    { label: '当前周期访问总量', value: `${formatNumber(snapshot.kpis.totalVisits)} 人次` },
                    { label: '较上周期变化（模拟）', value: `+${snapshot.kpis.visitsDeltaPct}%` },
                    { label: '互动启动率', value: `${snapshot.kpis.participationRatePct}%` },
                  ],
                  description: '统计购票页、景区海报及社交分享二维码进入《梅山龙宫·寻龙纪》的总访问人次。',
                  insight: '购票后触达与节假日排队期往往构成最高质量的访问波峰。',
                  action: '建议在官方购票回执与检票口等候区布置清晰扫码导视，扩大游前预热覆盖面。',
                }),
            },
            {
              id: 'players',
              label: '游戏参与人数',
              value: formatNumber(snapshot.kpis.activePlayers),
              unit: '人',
              delta: `+${snapshot.kpis.playersDeltaPct}%`,
              sub: `参与率 ${snapshot.kpis.participationRatePct}%`,
              onClick: () =>
                setDetail({
                  category: '核心指标 · 参与深度',
                  title: '游戏参与人数',
                  metrics: [
                    { label: '进入互动玩家数', value: `${formatNumber(snapshot.kpis.activePlayers)} 人` },
                    { label: '较上周期变化（模拟）', value: `+${snapshot.kpis.playersDeltaPct}%` },
                    { label: '人均完成章数', value: `${snapshot.kpis.avgChaptersPerPlayer} 章` },
                  ],
                  description: '至少启动一个章节玩法（答题、排序、寻路、图内热点或 AI 问答）的去重访客数。',
                  insight: '超过七成访客愿意进入探索互动，亲子与青年两大模式分工明确。',
                  action: '持续优化弱网加载速度，并在首页突出“1分钟开启第一章”轻量入口。',
                }),
            },
            {
              id: 'task-cards',
              label: '任务卡生成量',
              value: formatNumber(snapshot.kpis.taskCardsGenerated),
              unit: '张',
              delta: `+${snapshot.kpis.taskCardsDeltaPct}%`,
              sub: '游前探索任务卡 PNG',
              onClick: () =>
                setDetail({
                  category: '核心指标 · 游前转化',
                  title: '游前任务卡生成量',
                  metrics: [
                    { label: '任务卡生成/下载数', value: `${formatNumber(snapshot.kpis.taskCardsGenerated)} 张` },
                    { label: '占参与人数比例', value: `${((snapshot.kpis.taskCardsGenerated / snapshot.kpis.activePlayers) * 100).toFixed(1)}%` },
                    { label: '较上周期变化（模拟）', value: `+${snapshot.kpis.taskCardsDeltaPct}%` },
                  ],
                  description: '统计游客主动生成并查看/下载“游前探索任务卡”PNG 清单的次数，是连接游前与游中的关键桥梁。',
                  insight: '家庭出游家长更愿意保存带安全提示和观察清单的图片卡片。',
                  action: '可在第一章通关页和游客中心大屏补充快捷生成入口，强化入洞前安全认知。',
                }),
            },
            {
              id: 'completions',
              label: '章节完成总量',
              value: formatNumber(snapshot.kpis.totalChapterCompletions),
              unit: '章次',
              delta: `+${snapshot.kpis.completionsDeltaPct}%`,
              sub: `人均 ${snapshot.kpis.avgChaptersPerPlayer} 章`,
              onClick: () =>
                setDetail({
                  category: '核心指标 · 内容完播',
                  title: '章节完成总量',
                  metrics: [
                    { label: '章节累计完成', value: `${formatNumber(snapshot.kpis.totalChapterCompletions)} 章次` },
                    { label: '人均完成章数', value: `${snapshot.kpis.avgChaptersPerPlayer} 章` },
                    { label: '较上周期变化（模拟）', value: `+${snapshot.kpis.completionsDeltaPct}%` },
                  ],
                  description: '统计五大章节中完成核心任务并领取对应数字印记的累计章次数。',
                  insight: '第四章“石林奇观”完成率最高，第三章“地下河”受限于全景素材与操作难度仍有提升空间。',
                  action: '优先补充实拍 360° 全景图与非遗实录音频，拉升中后段章节完播率。',
                }),
            },
          ].map((kpi) => (
            <button
              key={kpi.id}
              type="button"
              onClick={kpi.onClick}
              className="text-left bg-[#0B1A22] border border-[#C8A15A]/18 hover:border-[#C8A15A]/55 p-4 sm:p-5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#9AA8AC]">{kpi.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A15A]/50 group-hover:text-[#C8A15A] transition-colors" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-1.5">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#FBF6EA]">
                  {kpi.value}
                </span>
                <span className="text-[11px] text-[#9AA8AC]">{kpi.unit}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono-tabular text-[#58A8A0]">{kpi.delta} 环比</span>
                <span className="text-[#88969A] truncate">{kpi.sub}</span>
              </div>
            </button>
          ))}
        </section>

        {/* Row 1: Line Chart (Trend) + Funnel Chart (Pre/In/Post Tour) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Trend Line Chart */}
          <div className="lg:col-span-7 bg-[#0B1A22] border border-white/10 p-5 flex flex-col">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#FBF6EA]">
                  访问、参与与章节完成趋势
                </h2>
                <p className="text-[11px] text-[#9AA8AC] mt-1">
                  单位：人次 / 章次 · 说明：展示{snapshot.rangeLabel}核心活跃指标变化曲线（演示数据）
                </p>
              </div>
              <span className="text-[10px] px-2 py-0.5 border border-white/15 text-[#B7BFC2]">
                折线图
              </span>
            </div>

            <div className="w-full h-[270px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={snapshot.dailyTrend} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="date" stroke="#8F9DA1" fontSize={11} tickLine={false} />
                  <YAxis stroke="#8F9DA1" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Line
                    type="monotone"
                    dataKey="visits"
                    name="游客访问"
                    stroke="#5B8FA8"
                    strokeWidth={2.2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="players"
                    name="游戏参与"
                    stroke="#C8A15A"
                    strokeWidth={2.2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="completions"
                    name="章节完成"
                    stroke="#58A8A0"
                    strokeWidth={2.2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Journey Funnel Chart (Pre / In / Post Tour) */}
          <div className="lg:col-span-5 bg-[#0B1A22] border border-white/10 p-5 flex flex-col">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#FBF6EA]">
                  游前—游中—游后参与转化漏斗
                </h2>
                <p className="text-[11px] text-[#9AA8AC] mt-1">
                  单位：人 / 转化率 % · 点击任一阶段查看改进建议（演示数据）
                </p>
              </div>
              <span className="text-[10px] px-2 py-0.5 border border-white/15 text-[#B7BFC2]">
                漏斗图
              </span>
            </div>

            <div className="flex-1 flex flex-col justify-center space-y-2.5">
              {snapshot.journeyFunnel.map((stage, idx) => {
                const widthPct = Math.max(24, Math.round((stage.users / maxFunnelUsers) * 100));
                const barColor =
                  stage.phase === '游前'
                    ? '#5B8FA8'
                    : stage.phase === '游中'
                    ? '#58A8A0'
                    : '#C8A15A';
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() =>
                      setDetail({
                        category: `全链路漏斗 · ${stage.phase}`,
                        title: stage.label,
                        metrics: [
                          { label: '阶段人数', value: `${formatNumber(stage.users)} 人` },
                          { label: '较上一环转化率', value: `${stage.conversionFromPrevPct}%` },
                          { label: '较首环留存率', value: `${stage.conversionFromTopPct}%` },
                        ],
                        description: stage.description,
                        insight: stage.insight,
                        action: stage.improvementAction,
                      })
                    }
                    className="w-full text-left group cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-[#E6E0D6] inline-flex items-center gap-1.5">
                        <span
                          className="px-1.5 py-0.5 text-[10px] font-medium"
                          style={{ backgroundColor: `${barColor}28`, color: barColor }}
                        >
                          {stage.phase}
                        </span>
                        <span className="group-hover:text-[#C8A15A] transition-colors">
                          {stage.label}
                        </span>
                      </span>
                      <span className="font-mono-tabular text-[#D7CFC0]">
                        {formatNumber(stage.users)} 人
                        {idx > 0 && (
                          <span className="text-[#8FA0A5] ml-1.5">
                            ({stage.conversionFromPrevPct}%)
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="w-full h-7 bg-white/[0.04] flex justify-center overflow-hidden">
                      <div
                        className="h-full transition-all duration-300 flex items-center justify-center font-mono-tabular text-[10px] font-semibold text-[#071117]"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: barColor,
                        }}
                      >
                        {stage.conversionFromTopPct}%
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Row 2: Chapter Comparison Bar Chart + Average Score Bar Chart */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Chapter Visits / Completion / Exit Rate Comparison */}
          <div className="lg:col-span-7 bg-[#0B1A22] border border-white/10 p-5 flex flex-col">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#FBF6EA]">
                  五章访问、完成率与退出率对比
                </h2>
                <p className="text-[11px] text-[#9AA8AC] mt-1">
                  单位：{chapterBarMode === 'rate' ? '百分比（%）' : '人次'} · 点击柱体查看单章流失诊断（演示数据）
                </p>
              </div>
              <div className="inline-flex border border-white/15 text-[11px]">
                <button
                  type="button"
                  onClick={() => setChapterBarMode('rate')}
                  className={`px-2.5 py-1 cursor-pointer ${
                    chapterBarMode === 'rate'
                      ? 'bg-[#C8A15A] text-[#071117] font-semibold'
                      : 'text-[#B7BFC2]'
                  }`}
                >
                  完成/退出率
                </button>
                <button
                  type="button"
                  onClick={() => setChapterBarMode('volume')}
                  className={`px-2.5 py-1 cursor-pointer ${
                    chapterBarMode === 'volume'
                      ? 'bg-[#C8A15A] text-[#071117] font-semibold'
                      : 'text-[#B7BFC2]'
                  }`}
                >
                  访问/完成量
                </button>
              </div>
            </div>

            <div className="w-full h-[270px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={filteredChapters}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  onClick={(state) => {
                    if (state && typeof state.activeTooltipIndex === 'number') {
                      const ch = filteredChapters[state.activeTooltipIndex];
                      if (ch) openChapterDetail(ch.chapterId);
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="shortName" stroke="#8F9DA1" fontSize={11} tickLine={false} />
                  <YAxis
                    stroke="#8F9DA1"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    domain={chapterBarMode === 'rate' ? [0, 100] : ['auto', 'auto']}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  {chapterBarMode === 'rate' ? (
                    <>
                      <Bar
                        dataKey="completionRatePct"
                        name="完成率 (%)"
                        fill="#58A8A0"
                        radius={[2, 2, 0, 0]}
                        className="cursor-pointer"
                      />
                      <Bar
                        dataKey="exitRatePct"
                        name="退出率 (%)"
                        fill="#C2564B"
                        radius={[2, 2, 0, 0]}
                        className="cursor-pointer"
                      />
                    </>
                  ) : (
                    <>
                      <Bar
                        dataKey="visits"
                        name="访问人数"
                        fill="#5B8FA8"
                        radius={[2, 2, 0, 0]}
                        className="cursor-pointer"
                      />
                      <Bar
                        dataKey="completions"
                        name="完成人次"
                        fill="#C8A15A"
                        radius={[2, 2, 0, 0]}
                        className="cursor-pointer"
                      />
                    </>
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Average Score per Chapter Bar Chart */}
          <div className="lg:col-span-5 bg-[#0B1A22] border border-white/10 p-5 flex flex-col">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#FBF6EA]">
                  各章节游客平均得分
                </h2>
                <p className="text-[11px] text-[#9AA8AC] mt-1">
                  单位：分 · 对比各章满分参考值，反映题目难度与掌握度（演示数据）
                </p>
              </div>
              <span className="text-[10px] px-2 py-0.5 border border-white/15 text-[#B7BFC2]">
                柱状图
              </span>
            </div>

            <div className="w-full h-[270px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={filteredChapters}
                  margin={{ top: 8, right: 12, left: -14, bottom: 0 }}
                  onClick={(state) => {
                    if (state && typeof state.activeTooltipIndex === 'number') {
                      const ch = filteredChapters[state.activeTooltipIndex];
                      if (ch) openChapterDetail(ch.chapterId);
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="shortName" stroke="#8F9DA1" fontSize={10} tickLine={false} />
                  <YAxis stroke="#8F9DA1" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar
                    dataKey="avgScore"
                    name="平均得分"
                    fill="#C8A15A"
                    radius={[2, 2, 0, 0]}
                    className="cursor-pointer"
                  />
                  <Bar
                    dataKey="maxScore"
                    name="满分参考"
                    fill="rgba(255,255,255,0.14)"
                    radius={[2, 2, 0, 0]}
                    className="cursor-pointer"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Row 3: Two Donut Charts (Audience + Interaction) + AI Topics Horizontal Bar */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Audience Donut */}
          <div className="lg:col-span-4 bg-[#0B1A22] border border-white/10 p-5 flex flex-col">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#FBF6EA]">
                  讲解模式使用比例
                </h2>
                <p className="text-[11px] text-[#9AA8AC] mt-1">
                  单位：人 / % · 亲子儿童版 vs 青年探索版（演示数据）
                </p>
              </div>
              <span className="text-[10px] px-2 py-0.5 border border-white/15 text-[#B7BFC2]">
                环形图
              </span>
            </div>

            <div className="w-full h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={snapshot.audienceSplit}
                    dataKey="count"
                    nameKey="label"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={3}
                    onClick={(entry) => {
                      const found = snapshot.audienceSplit.find((a) => a.label === entry.name);
                      if (!found) return;
                      setDetail({
                        category: '客群偏好 · 讲解模式',
                        title: found.label,
                        metrics: [
                          { label: '使用人数', value: `${formatNumber(found.count)} 人` },
                          { label: '占比', value: `${found.percentage}%` },
                          { label: '平均停留时长', value: `${found.avgDurationMin} 分钟` },
                          { label: '偏好交互', value: found.preferredInteraction },
                        ],
                        description: found.insight,
                        insight: `在${snapshot.rangeLabel}中，该模式是景区精准配置讲解口径的重要依据。`,
                        action: found.suggestion,
                      });
                    }}
                  >
                    {snapshot.audienceSplit.map((entry, idx) => (
                      <Cell
                        key={entry.mode}
                        fill={AUDIENCE_COLORS[idx % AUDIENCE_COLORS.length]}
                        className="cursor-pointer outline-none"
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-2 space-y-2">
              {snapshot.audienceSplit.map((a, idx) => (
                <button
                  key={a.mode}
                  type="button"
                  onClick={() =>
                    setDetail({
                      category: '客群偏好 · 讲解模式',
                      title: a.label,
                      metrics: [
                        { label: '使用人数', value: `${formatNumber(a.count)} 人` },
                        { label: '占比', value: `${a.percentage}%` },
                        { label: '平均停留时长', value: `${a.avgDurationMin} 分钟` },
                        { label: '偏好交互', value: a.preferredInteraction },
                      ],
                      description: a.insight,
                      insight: `偏好玩法集中于：${a.preferredInteraction}。`,
                      action: a.suggestion,
                    })
                  }
                  className="w-full flex items-center justify-between text-xs px-2.5 py-2 bg-white/[0.03] hover:bg-white/[0.06] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 inline-block"
                      style={{ backgroundColor: AUDIENCE_COLORS[idx] }}
                    />
                    <span>{a.label}</span>
                  </span>
                  <span className="font-mono-tabular text-[#E6E0D6]">
                    {a.percentage}% ({formatNumber(a.count)} 人)
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Interaction Preferences Donut */}
          <div className="lg:col-span-4 bg-[#0B1A22] border border-white/10 p-5 flex flex-col">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#FBF6EA]">
                  游客互动类型偏好
                </h2>
                <p className="text-[11px] text-[#9AA8AC] mt-1">
                  单位：次 / % · 答题、拼图、隐藏任务与 AI 问答（演示数据）
                </p>
              </div>
              <span className="text-[10px] px-2 py-0.5 border border-white/15 text-[#B7BFC2]">
                环形图
              </span>
            </div>

            <div className="w-full h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={snapshot.interactionPreferences}
                    dataKey="sessions"
                    nameKey="label"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={2}
                    onClick={(entry) => {
                      const found = snapshot.interactionPreferences.find(
                        (i) => i.label === entry.name
                      );
                      if (!found) return;
                      setDetail({
                        category: '玩法偏好 · 交互类型',
                        title: found.label,
                        metrics: [
                          { label: '互动总次数', value: `${formatNumber(found.sessions)} 次` },
                          { label: '占比', value: `${found.percentage}%` },
                          { label: '完成率', value: `${found.completionRatePct}%` },
                        ],
                        description: found.insight,
                        insight: `完成率 ${found.completionRatePct}%，直接反映游客对该机制的操作流畅度与兴趣持续性。`,
                        action: found.suggestion,
                      });
                    }}
                  >
                    {snapshot.interactionPreferences.map((entry, idx) => (
                      <Cell
                        key={entry.id}
                        fill={INTERACTION_COLORS[idx % INTERACTION_COLORS.length]}
                        className="cursor-pointer outline-none"
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2">
              {snapshot.interactionPreferences.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setDetail({
                      category: '玩法偏好 · 交互类型',
                      title: item.label,
                      metrics: [
                        { label: '互动总次数', value: `${formatNumber(item.sessions)} 次` },
                        { label: '占比', value: `${item.percentage}%` },
                        { label: '完成率', value: `${item.completionRatePct}%` },
                      ],
                      description: item.insight,
                      insight: `完成率 ${item.completionRatePct}%。`,
                      action: item.suggestion,
                    })
                  }
                  className="text-left text-[11px] px-2.5 py-2 bg-white/[0.03] hover:bg-white/[0.06] cursor-pointer space-y-0.5"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 inline-block shrink-0"
                      style={{ backgroundColor: INTERACTION_COLORS[idx] }}
                    />
                    <span className="text-[#E6E0D6] truncate">{item.label}</span>
                  </div>
                  <p className="font-mono-tabular text-[#C8A15A] pl-3.5">{item.percentage}%</p>
                </button>
              ))}
            </div>
          </div>

          {/* AI Dragon Spirit Top Topics Horizontal Bar Chart */}
          <div className="lg:col-span-4 bg-[#0B1A22] border border-white/10 p-5 flex flex-col">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#FBF6EA]">
                  AI 龙灵高频提问主题
                </h2>
                <p className="text-[11px] text-[#9AA8AC] mt-1">
                  单位：提问次数 · 点击主题查看典型提问（演示数据）
                </p>
              </div>
              <span className="text-[10px] px-2 py-0.5 border border-white/15 text-[#B7BFC2]">
                柱状图
              </span>
            </div>

            <div className="w-full h-[270px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={snapshot.aiTopics}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                  onClick={(state) => {
                    if (state && typeof state.activeTooltipIndex === 'number') {
                      const t = snapshot.aiTopics[state.activeTooltipIndex];
                      if (!t) return;
                      setDetail({
                        category: `AI 龙灵高频主题 · ${t.category}`,
                        title: t.topic,
                        metrics: [
                          { label: '提问次数', value: `${formatNumber(t.count)} 次` },
                          { label: '主题占比', value: `${t.percentage}%` },
                          { label: '热度变化（模拟）', value: `+${t.trendDeltaPct}%` },
                        ],
                        description: '以下为该主题下游客最常提问的示例问题，反映景区科普与服务盲区。',
                        insight: `归属分类：${t.category}。`,
                        action: t.recommendedAction,
                        samples: t.sampleQuestions,
                      });
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                  <XAxis type="number" stroke="#8F9DA1" fontSize={10} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="topic"
                    stroke="#C7D3D6"
                    fontSize={10}
                    width={108}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="count"
                    name="提问次数"
                    fill="#5B8FA8"
                    radius={[0, 2, 2, 0]}
                    className="cursor-pointer"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Detailed Chapter Comparison Table */}
        <section className="bg-[#0B1A22] border border-white/10 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#FBF6EA] inline-flex items-center gap-2">
                <FileBarChart2 className="w-4 h-4 text-[#C8A15A]" />
                <span>五章运营与学习成效对比明细</span>
              </h2>
              <p className="text-[11px] text-[#9AA8AC] mt-1">
                点击任意章节行可展开单章流失诊断与内容改进建议（演示数据）
              </p>
            </div>
            <span className="text-[11px] text-[#9AA8AC] inline-flex items-center gap-1">
              <Info className="w-3.5 h-3.5" />
              当前对比：{filteredChapters.length} / 5 章
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-white/14 text-[11px] text-[#9AA8AC]">
                  <th className="py-3 pr-3 font-medium">章节名称</th>
                  <th className="py-3 px-3 font-medium text-right">访问人数</th>
                  <th className="py-3 px-3 font-medium text-right">完成率</th>
                  <th className="py-3 px-3 font-medium text-right">退出率</th>
                  <th className="py-3 px-3 font-medium text-right">平均得分</th>
                  <th className="py-3 px-3 font-medium text-right">停留时长</th>
                  <th className="py-3 px-3 font-medium">主要流失节点</th>
                  <th className="py-3 pl-3 font-medium">改进重点</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-xs">
                {filteredChapters.map((ch) => (
                  <tr
                    key={ch.chapterId}
                    onClick={() => openChapterDetail(ch.chapterId)}
                    className="hover:bg-white/[0.04] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 pr-3 font-medium text-[#FBF6EA] whitespace-nowrap">
                      {ch.shortName}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-tabular text-[#D7CFC0]">
                      {formatNumber(ch.visits)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-tabular text-[#58A8A0]">
                      {ch.completionRatePct}%
                    </td>
                    <td
                      className={`py-3.5 px-3 text-right font-mono-tabular ${
                        ch.exitRatePct >= 20 ? 'text-[#E07C72] font-semibold' : 'text-[#D7CFC0]'
                      }`}
                    >
                      {ch.exitRatePct}%
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-tabular text-[#C8A15A]">
                      {ch.avgScore} / {ch.maxScore}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-tabular text-[#D7CFC0]">
                      {ch.avgDurationMin} 分钟
                    </td>
                    <td className="py-3.5 px-3 text-[#B7BFC2] max-w-[180px] truncate">
                      {ch.topDropPoint}
                    </td>
                    <td className="py-3.5 pl-3 text-[#D7CFC0]/85 max-w-[240px]">
                      {ch.improvementSuggestion}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Right Slide-Over Detail Diagnostic Drawer */}
      {detail && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="指标详情分析"
        >
          <div className="w-full max-w-md h-full bg-[#091821] border-l border-[#C8A15A]/30 text-[#F3EDE2] flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-white/12 flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] text-[#C8A15A] tracking-wider">{detail.category}</p>
                <h3 className="font-display text-xl font-bold text-[#FBF6EA] mt-1">
                  {detail.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                aria-label="关闭详情"
                className="w-9 h-9 flex items-center justify-center hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              <span className="inline-block px-2 py-0.5 text-[10px] border border-[#C2564B]/60 bg-[#C2564B]/15 text-[#F4B4AC]">
                演示数据 · 仅作分析维度示范
              </span>

              <div className="grid grid-cols-2 gap-3">
                {detail.metrics.map((m) => (
                  <div key={m.label} className="bg-white/[0.04] border border-white/10 p-3">
                    <p className="text-[11px] text-[#9AA8AC]">{m.label}</p>
                    <p className="font-mono-tabular text-base font-semibold text-[#FBF6EA] mt-1">
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#58A8A0]">指标说明与现象</p>
                <p className="text-sm text-[#DCE3E5] leading-relaxed">{detail.description}</p>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#C8A15A]">核心洞察</p>
                <p className="text-sm text-[#DCE3E5] leading-relaxed">{detail.insight}</p>
              </div>

              {detail.samples && detail.samples.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#5B8FA8]">高频示例提问（脱敏模拟）</p>
                  <ul className="space-y-1.5">
                    {detail.samples.map((q) => (
                      <li
                        key={q}
                        className="text-xs text-[#E6E0D6] bg-white/[0.04] border-l-2 border-[#5B8FA8] px-3 py-2"
                      >
                        “{q}”
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border border-[#C8A15A]/30 bg-[#C8A15A]/[0.07] p-4 space-y-1.5">
                <p className="text-xs font-semibold text-[#E6C782]">景区可落地的改进建议</p>
                <p className="text-sm text-[#F6EFE2] leading-relaxed">{detail.action}</p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-white/12 bg-[#071117] flex items-center justify-between gap-3">
              {detail.chapterId && onPreviewChapter ? (
                <button
                  type="button"
                  onClick={() => {
                    const id = detail.chapterId!;
                    setDetail(null);
                    onPreviewChapter(id);
                  }}
                  className="flex-1 py-2.5 bg-[#C8A15A] text-[#071117] text-xs font-semibold hover:bg-[#D8B672] cursor-pointer"
                >
                  前往游客端查看该章
                </button>
              ) : (
                <span className="text-[11px] text-[#88969A]">口径：第一阶段演示数据集</span>
              )}
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="px-4 py-2.5 border border-white/20 text-xs text-[#E6E0D6] hover:bg-white/10 cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
