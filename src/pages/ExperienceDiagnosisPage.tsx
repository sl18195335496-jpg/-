import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookmarkCheck,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Filter,
  Flame,
  History,
  MessageSquareText,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Star,
  ThumbsUp,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SourceLabel } from '../components/SourceLabel';
import { useWorkbench } from '../context/WorkbenchContext';
import type {
  ExperienceDiagnosisReport,
  PriorityWeightConfig,
} from '../types/workbench';
import {
  buildPainPointLeaderboard,
  buildPositiveHighlights,
  buildReviewAnalytics,
  buildSentimentTrend,
  buildTopicBreakdown,
  DEFAULT_PRIORITY_WEIGHTS,
  EXPERIENCE_TOPICS,
  filterExperienceSources,
  type UnifiedExperienceItem,
} from '../utils/experienceAnalytics';

interface DrilldownDetail {
  title: string;
  subtitle: string;
  records: UnifiedExperienceItem[];
}

export const ExperienceDiagnosisPage: React.FC = () => {
  const {
    db,
    timeRange,
    setTimeRange,
    excludeSimulated,
    setExcludeSimulated,
    experienceAiLoading,
    runExperienceAiDiagnosis,
    saveExperienceWeights,
    saveExperienceReport,
    deleteExperienceReport,
    createTask,
    notify,
  } = useWorkbench();

  // Interactive Filters
  const [platformFilter, setPlatformFilter] = useState<string>('全部平台');
  const [topicFilter, setTopicFilter] = useState<string>('全部话题');
  const [sentimentFilter, setSentimentFilter] = useState<string>('全部情感');
  const [trendGranularity, setTrendGranularity] = useState<'day' | 'week' | 'month'>('week');

  // Configurable Priority Weights
  const [weights, setWeights] = useState<PriorityWeightConfig>(
    db?.priority_weights || DEFAULT_PRIORITY_WEIGHTS
  );
  const [showWeightEditor, setShowWeightEditor] = useState(false);

  useEffect(() => {
    if (db?.priority_weights) {
      setWeights(db.priority_weights);
    }
  }, [db?.priority_weights]);

  // Drilldown Drawer & AI Report State
  const [drilldown, setDrilldown] = useState<DrilldownDetail | null>(null);
  const [activeReport, setActiveReport] = useState<ExperienceDiagnosisReport | null>(null);

  const opinions = useMemo(() => db?.public_opinion || [], [db?.public_opinion]);
  const reviews = useMemo(() => db?.visitor_reviews || [], [db?.visitor_reviews]);
  const savedReports = useMemo(
    () => db?.experience_diagnosis_reports || [],
    [db?.experience_diagnosis_reports]
  );

  // Dynamic platform dropdown options from both unified sources
  const platformOptions = useMemo(() => {
    const set = new Set<string>();
    opinions.forEach((o) => o.platform && set.add(o.platform));
    reviews.forEach((r) => r.platform && set.add(r.platform));
    return Array.from(set);
  }, [opinions, reviews]);

  // Deterministic filtered slices
  const { filteredOpinions, filteredReviews, allItems } = useMemo(
    () =>
      filterExperienceSources(opinions, reviews, {
        timeRange,
        platform: platformFilter,
        topicCategory: topicFilter,
        sentiment: sentimentFilter,
        excludeSimulated,
      }),
    [opinions, reviews, timeRange, platformFilter, topicFilter, sentimentFilter, excludeSimulated]
  );

  // 1. Opinion overview KPIs
  const opinionOverview = useMemo(() => {
    const total = filteredOpinions.length;
    const positive = filteredOpinions.filter((i) => i.sentiment === '正面').length;
    const neutral = filteredOpinions.filter((i) => i.sentiment === '中性').length;
    const negative = filteredOpinions.filter((i) => i.sentiment === '负面').length;
    const simulatedCount = filteredOpinions.filter((i) => i.dataType === '模拟数据').length;

    // Recent 7d vs prior discussion count among filtered opinions
    const recent7d = filteredOpinions.filter((i) => i.date >= '2026-12-10').length;
    return { total, positive, neutral, negative, simulatedCount, recent7d };
  }, [filteredOpinions]);

  // 2. Sentiment trend data (computed over filteredOpinions)
  const trendData = useMemo(
    () => buildSentimentTrend(filteredOpinions, trendGranularity),
    [filteredOpinions, trendGranularity]
  );

  // 3. 6-Topic breakdown (combined opinion + review)
  const topicData = useMemo(() => buildTopicBreakdown(allItems), [allItems]);

  // 4. Visitor review analytics
  const reviewStats = useMemo(
    () => buildReviewAnalytics(filteredReviews),
    [filteredReviews]
  );

  // 5. Pain-point leaderboard with live priority weights
  const painLeaderboard = useMemo(
    () => buildPainPointLeaderboard(allItems, weights),
    [allItems, weights]
  );

  // 6. Positive highlights
  const positiveHighlights = useMemo(
    () => buildPositiveHighlights(allItems),
    [allItems]
  );

  // Authenticity & sufficiency check
  const totalSimulatedCount = allItems.filter((i) => i.dataType === '模拟数据').length;
  const totalNegativeCount = allItems.filter((i) => i.sentiment === '负面').length;
  const isInsufficientEvidence = allItems.length < 4 || totalNegativeCount === 0;

  const totalWeightSum =
    weights.frequency + weights.negativeRate + weights.spreadHeat + weights.urgency;

  const handleResetFilters = () => {
    setTimeRange('all');
    setPlatformFilter('全部平台');
    setTopicFilter('全部话题');
    setSentimentFilter('全部情感');
  };

  const handleSaveWeights = async () => {
    if (totalWeightSum <= 0) {
      notify('四项指标权重之和不能为 0');
      return;
    }
    await saveExperienceWeights(weights);
  };

  const handleRunAi = async (focusMode: 'diagnosis' | 'rectification') => {
    const report = await runExperienceAiDiagnosis({
      timeRange,
      platform: platformFilter,
      topicCategory: topicFilter,
      sentiment: sentimentFilter,
      excludeSimulated,
      weights,
      focusMode,
    });
    if (report) {
      setActiveReport(report);
    }
  };

  const handleSaveReport = async () => {
    if (!activeReport) return;
    const saved = await saveExperienceReport(activeReport);
    if (saved) {
      setActiveReport(saved);
    }
  };

  const handleDispatchIssueToFlow = async (issue: ExperienceDiagnosisReport['topIssues'][number]) => {
    const ok = await createTask({
      title: issue.issueTitle,
      department: issue.responsibleDepartment,
      owner: `${issue.responsibleDepartment}负责人`,
      dueDate: '2026-12-30',
      status: '待审核',
      evidenceIds: issue.evidenceCitations.map((c) => c.recordId),
      progressNote: `【来自体验诊断中心】措施：${issue.rectificationMeasures}｜核查：${issue.verificationMethods}`,
    });
    if (ok) {
      notify(`已将诊断问题「${issue.issueTitle}」转入 02 流程层待审核任务`);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + AI Action Bar */}
      <div className="p-5 rounded-xl karst-panel-glow flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-teal-300 text-[12px] font-medium">
            <TrendingUp className="w-4 h-4" />
            <span>第三阶段 · 游客体验诊断中心（直连 public_opinion &amp; visitor_reviews）</span>
          </div>
          <h2 className="text-[20px] font-semibold text-[#F8FAFC] tracking-tight">
            梅山龙宫游客体验问题诊断与整改决策台
          </h2>
          <p className="text-[13px] text-[#8FA8C2]">
            所有量化指标均由程序实时统计统一数据管理中心记录；Gemini 仅对筛选样本做归因解释与整改方案生成。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={experienceAiLoading || allItems.length === 0}
            onClick={() => handleRunAi('diagnosis')}
            className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-400 hover:from-teal-400 hover:to-cyan-300 disabled:opacity-50 text-[#04101A] font-semibold text-[13px] flex items-center gap-1.5 shadow-[0_0_20px_rgba(20,184,166,0.28)]"
          >
            <Sparkles className="w-4 h-4" />
            <span>{experienceAiLoading ? 'Gemini 诊断中...' : 'AI 体验诊断'}</span>
          </button>

          <button
            type="button"
            disabled={experienceAiLoading || allItems.length === 0}
            onClick={() => handleRunAi('rectification')}
            className="px-4 py-2.5 rounded-lg bg-[#0E263D] hover:bg-[#153553] disabled:opacity-50 border border-teal-400/45 text-[#CCFBF1] font-medium text-[13px] flex items-center gap-1.5"
          >
            <ClipboardList className="w-4 h-4 text-teal-300" />
            <span>生成整改建议方案</span>
          </button>
        </div>
      </div>

      {/* Interactive Filter Strip + Authenticity Disclosures */}
      <div className="p-4 rounded-xl karst-panel space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-teal-300">
            <Filter className="w-3.5 h-3.5" />
            <span>联动筛选：</span>
          </div>

          <select
            aria-label="时间范围筛选"
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as typeof timeRange)}
            className="px-3 py-1.5 rounded-lg bg-[#050E1B] border border-[#213F5E] text-[12.5px] text-[#DCEAF7]"
          >
            <option value="7d">近7天</option>
            <option value="30d">近30天</option>
            <option value="90d">近90天</option>
            <option value="all">全部时间</option>
          </select>

          <select
            aria-label="平台筛选"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#050E1B] border border-[#213F5E] text-[12.5px] text-[#DCEAF7]"
          >
            <option value="全部平台">全部平台</option>
            {platformOptions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="话题筛选"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#050E1B] border border-[#213F5E] text-[12.5px] text-[#DCEAF7]"
          >
            <option value="全部话题">全部六大话题</option>
            {EXPERIENCE_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="情感筛选"
            value={sentimentFilter}
            onChange={(e) => setSentimentFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#050E1B] border border-[#213F5E] text-[12.5px] text-[#DCEAF7]"
          >
            <option value="全部情感">全部情感倾向</option>
            <option value="负面">负面反馈</option>
            <option value="中性">中性建议</option>
            <option value="正面">正面认可</option>
          </select>

          <button
            type="button"
            onClick={() => setExcludeSimulated(!excludeSimulated)}
            className={`px-3 py-1.5 rounded-lg text-[12px] border transition-colors ${
              excludeSimulated
                ? 'bg-[#112A3E] border-teal-400/50 text-teal-200'
                : 'bg-[#091626] border-amber-500/35 text-amber-300'
            }`}
          >
            {excludeSimulated ? '已排除模拟数据' : '含模拟数据（演示）'}
          </button>

          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3 py-1.5 rounded-lg bg-[#081526] hover:bg-[#10253D] border border-[#1E3B59] text-[12px] text-[#9EB6CE] flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重置
          </button>

          <span className="ml-auto text-[12px] text-[#8FA8C2] font-mono-tabular">
            当前命中：舆情 {filteredOpinions.length} 条 + 评价 {filteredReviews.length} 条 ={' '}
            <strong className="text-teal-300">{allItems.length}</strong> 条
          </span>
        </div>

        {/* Truthfulness & Sample Sufficiency Disclosures */}
        {(totalSimulatedCount > 0 || isInsufficientEvidence) && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#172F47] text-[12px]">
            {totalSimulatedCount > 0 && (
              <div className="px-3 py-1.5 rounded-md bg-amber-950/35 border border-amber-500/35 text-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  模拟数据标识：当前样本含 <strong>{totalSimulatedCount}</strong> 条演示模拟数据（均已在明细中标明），仅用于功能演示。
                </span>
              </div>
            )}
            {isInsufficientEvidence && (
              <div className="px-3 py-1.5 rounded-md bg-rose-950/35 border border-rose-500/35 text-rose-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>
                  证据不足提示：当前有效样本 {allItems.length} 条（负面 {totalNegativeCount} 条），建议扩大时间范围或先在「四类数据管理中心」补充真实数据。
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 1. 舆情总体概况 */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-xl karst-panel">
          <div className="text-[12px] text-[#7D95AE]">舆情记录总数</div>
          <div className="text-[24px] font-semibold text-[#F8FAFC] font-mono-tabular mt-1">
            {opinionOverview.total} <span className="text-[12px] font-normal text-[#7890AA]">条</span>
          </div>
          <div className="text-[11px] text-[#6D859F] mt-1">
            {opinionOverview.simulatedCount > 0
              ? `含模拟演示 ${opinionOverview.simulatedCount} 条`
              : '纯真实/报告数据'}
          </div>
        </div>

        <div className="p-4 rounded-xl karst-panel">
          <div className="text-[12px] text-[#7D95AE]">正面舆情数</div>
          <div className="text-[24px] font-semibold text-emerald-300 font-mono-tabular mt-1">
            {opinionOverview.positive}
          </div>
          <div className="text-[11px] text-[#6D859F] font-mono-tabular mt-1">
            占比{' '}
            {opinionOverview.total > 0
              ? Math.round((opinionOverview.positive / opinionOverview.total) * 100)
              : 0}
            %
          </div>
        </div>

        <div className="p-4 rounded-xl karst-panel">
          <div className="text-[12px] text-[#7D95AE]">中性舆情数</div>
          <div className="text-[24px] font-semibold text-sky-300 font-mono-tabular mt-1">
            {opinionOverview.neutral}
          </div>
          <div className="text-[11px] text-[#6D859F] font-mono-tabular mt-1">
            占比{' '}
            {opinionOverview.total > 0
              ? Math.round((opinionOverview.neutral / opinionOverview.total) * 100)
              : 0}
            %
          </div>
        </div>

        <div className="p-4 rounded-xl karst-panel">
          <div className="text-[12px] text-[#7D95AE]">负面舆情数</div>
          <div className="text-[24px] font-semibold text-rose-300 font-mono-tabular mt-1">
            {opinionOverview.negative}
          </div>
          <div className="text-[11px] text-rose-200/75 font-mono-tabular mt-1">
            负向占比{' '}
            {opinionOverview.total > 0
              ? Math.round((opinionOverview.negative / opinionOverview.total) * 100)
              : 0}
            %
          </div>
        </div>

        <div className="p-4 rounded-xl karst-panel col-span-2 lg:col-span-1">
          <div className="text-[12px] text-[#7D95AE]">近期讨论活跃（12/10后）</div>
          <div className="text-[24px] font-semibold text-teal-300 font-mono-tabular mt-1">
            {opinionOverview.recent7d} <span className="text-[12px] font-normal text-[#7890AA]">条</span>
          </div>
          <div className="text-[11px] text-[#6D859F] mt-1">
            OTA 同期综合评分 {reviewStats.avgRating || '-'} / 5.0
          </div>
        </div>
      </div>

      {/* 2. 舆情趋势分析 + 3. 舆情话题分析 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Trend Analysis */}
        <div className="p-5 rounded-xl karst-panel space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                2. 舆情情感趋势分析
              </h3>
              <p className="text-[12px] text-[#7D95AE]">
                按日 / 周 / 月统计 public_opinion 各情感倾向波动
              </p>
            </div>
            <div className="flex items-center bg-[#040B15] border border-[#1B3450] rounded-lg p-0.5 text-[12px]">
              {(
                [
                  { id: 'day', label: '按日' },
                  { id: 'week', label: '按周' },
                  { id: 'month', label: '按月' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setTrendGranularity(g.id)}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    trendGranularity === g.id
                      ? 'bg-[#123047] text-teal-300 font-medium'
                      : 'text-[#7B92AA] hover:text-white'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64">
            {trendData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[13px] text-[#6D859F]">
                当前筛选下暂无舆情趋势数据
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#162B42" />
                  <XAxis dataKey="period" tick={{ fill: '#8FA8C2', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#8FA8C2', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#071424',
                      borderColor: '#234568',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="正面" stackId="s" fill="#10B981" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="中性" stackId="s" fill="#38BDF8" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="负面" stackId="s" fill="#F43F5E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* 6-Topic Analysis */}
        <div className="p-5 rounded-xl karst-panel space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                3. 六大体验话题分布分析
              </h3>
              <p className="text-[12px] text-[#7D95AE]">
                自动归类游览指引、交通接驳、服务质量、设施环境、文化讲解、景观体验
              </p>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topicData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#162B42" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: '#8FA8C2', fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="topic"
                  width={76}
                  tick={{ fill: '#D6E4F0', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#071424',
                    borderColor: '#234568',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="正面" stackId="t" fill="#14B8A6" />
                <Bar dataKey="中性" stackId="t" fill="#64748B" />
                <Bar dataKey="负面" stackId="t" fill="#FB7185" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4. 游客评价分析 */}
      <div className="p-5 rounded-xl karst-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              4. 游客评价分析（visitor_reviews）
            </h3>
            <p className="text-[12px] text-[#7D95AE]">
              统计 OTA 综合评分、星级结构分布及不同游览体验维度的评分表现
            </p>
          </div>
          <div className="flex items-center gap-3 px-4 py-2 rounded-lg karst-subpanel">
            <Star className="w-5 h-5 text-amber-300 fill-amber-300" />
            <div>
              <div className="text-[11px] text-[#7890AA]">筛选样本综合评分</div>
              <div className="text-[20px] font-semibold text-[#F8FAFC] font-mono-tabular">
                {reviewStats.totalReviews > 0 ? reviewStats.avgRating.toFixed(2) : '--'}{' '}
                <span className="text-[12px] text-[#7890AA]">/ 5.00 ({reviewStats.totalReviews} 条)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Rating Distribution */}
          <div className="lg:col-span-5 p-4 rounded-lg karst-subpanel space-y-2">
            <div className="text-[13px] font-medium text-[#E2E8F0]">评分星级分布</div>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={reviewStats.ratingDistribution}
                  margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#162B42" />
                  <XAxis dataKey="starLabel" tick={{ fill: '#8FA8C2', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#8FA8C2', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#071424',
                      borderColor: '#234568',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="评价条数" radius={[4, 4, 0, 0]}>
                    {reviewStats.ratingDistribution.map((entry) => (
                      <Cell
                        key={entry.starValue}
                        fill={
                          entry.starValue >= 4
                            ? '#14B8A6'
                            : entry.starValue === 3
                            ? '#F59E0B'
                            : '#F43F5E'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Experience Dimension Breakdown */}
          <div className="lg:col-span-7 overflow-x-auto rounded-lg border border-[#19324D]">
            <table className="w-full text-left text-[12.5px]">
              <thead className="bg-[#081728] text-[#8FA8C2] border-b border-[#19324D]">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">体验维度 / 景点环节</th>
                  <th className="px-3.5 py-2.5 font-medium">样本量</th>
                  <th className="px-3.5 py-2.5 font-medium">平均评分</th>
                  <th className="px-3.5 py-2.5 font-medium">负向/低分占比</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#132840]">
                {reviewStats.dimensionStats.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[#6D859F]">
                      当前筛选下暂无游客评价维度数据
                    </td>
                  </tr>
                ) : (
                  reviewStats.dimensionStats.map((dim) => (
                    <tr key={dim.dimension} className="hover:bg-white/[0.02]">
                      <td className="px-3.5 py-2.5 font-medium text-[#E2E8F0]">
                        {dim.dimension}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono-tabular text-[#CBD5E1]">
                        {dim.count} 条
                      </td>
                      <td className="px-3.5 py-2.5 font-mono-tabular">
                        <span
                          className={
                            dim.avgRating >= 4.3
                              ? 'text-teal-300'
                              : dim.avgRating >= 3.5
                              ? 'text-amber-300'
                              : 'text-rose-300'
                          }
                        >
                          {dim.avgRating.toFixed(2)} ★
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono-tabular">
                        <span
                          className={
                            dim.negativeRate >= 50 ? 'text-rose-300' : 'text-[#9EB6CE]'
                          }
                        >
                          {dim.negativeRate}% ({dim.negativeCount}/{dim.count})
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 5. 游客痛点排行榜 + 问题优先级配置模型 */}
      <div className="p-5 rounded-xl karst-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-rose-400" />
              <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                5. 游客痛点排行榜与优先级排序模型
              </h3>
            </div>
            <p className="text-[12px] text-[#7D95AE] mt-0.5">
              点击任意问题行可追溯原始评论与来源链接；传播热度独立加权，严禁将点赞数直接等同于问题严重程度。
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWeightEditor((prev) => !prev)}
            className="px-3.5 py-1.5 rounded-lg bg-[#0B1E32] hover:bg-[#132E4B] border border-[#234568] text-[12px] text-teal-200 flex items-center gap-1.5"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{showWeightEditor ? '收起排序权重配置' : '配置优先级权重模型'}</span>
          </button>
        </div>

        {/* Configurable Priority Weight Panel */}
        {showWeightEditor && (
          <div className="p-4 rounded-lg karst-subpanel space-y-3 border border-teal-500/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium text-teal-200">
                优先级排序权重参数（当前初始权重仅作为演示参数，支持实时调优与保存）
              </span>
              <span className="text-[11.5px] text-[#8FA8C2] font-mono-tabular">
                当前总权重和：{totalWeightSum}（计算时自动归一化）
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { key: 'frequency' as const, label: '问题出现频率权重' },
                { key: 'negativeRate' as const, label: '负面反馈比例权重' },
                { key: 'spreadHeat' as const, label: '传播热度权重(封顶防刷)' },
                { key: 'urgency' as const, label: '安全/排队处理紧迫性' },
              ].map((item) => (
                <div key={item.key} className="p-3 rounded-lg bg-[#06111F] border border-[#19324D] space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#CBD5E1]">{item.label}</span>
                    <span className="font-mono-tabular text-teal-300 font-semibold">
                      {weights[item.key]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={weights[item.key]}
                    onChange={(e) =>
                      setWeights((prev) => ({
                        ...prev,
                        [item.key]: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-teal-400"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setWeights(DEFAULT_PRIORITY_WEIGHTS)}
                className="px-3 py-1.5 rounded bg-[#0C1D31] text-[12px] text-[#9EB6CE]"
              >
                恢复演示初始权重
              </button>
              <button
                type="button"
                onClick={handleSaveWeights}
                className="px-3.5 py-1.5 rounded bg-teal-500 hover:bg-teal-400 text-[#04101A] font-semibold text-[12px] flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" />
                保存权重配置
              </button>
            </div>
          </div>
        )}

        {/* Leaderboard Table */}
        <div className="overflow-x-auto rounded-lg border border-[#1A334D]">
          <table className="w-full text-left text-[12.5px]">
            <thead className="bg-[#081728] text-[#8FA8C2] border-b border-[#1A334D]">
              <tr>
                <th className="px-3.5 py-2.5 font-medium w-16">排名</th>
                <th className="px-3.5 py-2.5 font-medium">核心体验问题</th>
                <th className="px-3.5 py-2.5 font-medium">所属话题</th>
                <th className="px-3.5 py-2.5 font-medium">出现次数</th>
                <th className="px-3.5 py-2.5 font-medium">涉及平台</th>
                <th className="px-3.5 py-2.5 font-medium">负面比例</th>
                <th className="px-3.5 py-2.5 font-medium">优先级得分</th>
                <th className="px-3.5 py-2.5 font-medium text-right">原始评论溯源</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132840]">
              {painLeaderboard.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-[#6D859F]">
                    当前筛选范围内未发现负面或痛点问题记录。
                  </td>
                </tr>
              ) : (
                painLeaderboard.map((row, idx) => (
                  <tr
                    key={row.issueKey}
                    onClick={() =>
                      setDrilldown({
                        title: row.issueName,
                        subtitle: `所属话题：${row.topicCategory} · 共 ${row.occurrenceCount} 条原始记录 · 负面占比 ${row.negativeRate}%`,
                        records: row.records,
                      })
                    }
                    className="hover:bg-[#0E243B]/70 cursor-pointer transition-colors"
                  >
                    <td className="px-3.5 py-3 font-mono-tabular font-semibold text-teal-300">
                      #{idx + 1}
                    </td>
                    <td className="px-3.5 py-3 font-medium text-[#F1F5F9]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{row.issueName}</span>
                        {row.hasSimulated && (
                          <span className="text-[11px] text-amber-300">
                            [含模拟数据]
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3.5 py-3 text-[#9EB6CE] whitespace-nowrap">
                      {row.topicCategory}
                    </td>
                    <td className="px-3.5 py-3 font-mono-tabular text-[#E2E8F0]">
                      {row.occurrenceCount} 次
                    </td>
                    <td className="px-3.5 py-3 text-[#CBD5E1]">
                      {row.platforms.join('、')}
                    </td>
                    <td className="px-3.5 py-3 font-mono-tabular text-rose-300">
                      {row.negativeRate}% ({row.negativeCount}/{row.occurrenceCount})
                    </td>
                    <td className="px-3.5 py-3 font-mono-tabular whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          row.priorityLevel === '高'
                            ? 'text-rose-300'
                            : row.priorityLevel === '中'
                            ? 'text-amber-300'
                            : 'text-teal-300'
                        }`}
                      >
                        {row.priorityScore}分 · {row.priorityLevel}优先级
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-teal-300 text-[12px] hover:underline">
                        查看 {row.records.length} 条原文 →
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. 游客好评分析 */}
      <div className="p-5 rounded-xl karst-panel space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <ThumbsUp className="w-4 h-4 text-emerald-400" />
              <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                6. 游客好评资源与服务认可分析
              </h3>
            </div>
            <p className="text-[12px] text-[#7D95AE] mt-0.5">
              识别游客最认可的梅山龙宫资源亮点，点击卡片可溯源好评原声
            </p>
          </div>
        </div>

        {positiveHighlights.length === 0 ? (
          <div className="p-6 rounded-lg karst-subpanel text-center text-[13px] text-[#6D859F]">
            当前筛选条件下暂无正面好评记录。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {positiveHighlights.map((hl) => (
              <button
                key={hl.highlightKey}
                type="button"
                onClick={() =>
                  setDrilldown({
                    title: `好评亮点 · ${hl.label}`,
                    subtitle: `共 ${hl.count} 条认可记录 · 涉及平台：${hl.platforms.join('、')}`,
                    records: hl.records,
                  })
                }
                className="p-4 rounded-xl karst-subpanel hover:border-teal-400/45 text-left transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-emerald-300 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" />
                      口碑亮点
                    </span>
                    <span className="font-mono-tabular text-[13px] font-semibold text-[#F8FAFC]">
                      {hl.count} 条
                    </span>
                  </div>
                  <div className="text-[14px] font-semibold text-[#F1F5F9]">
                    {hl.label}
                  </div>
                  {hl.hasSimulated && (
                    <div className="text-[11px] text-amber-300">[含模拟数据]</div>
                  )}
                </div>
                <div className="pt-2 border-t border-[#183049] flex items-center justify-between text-[11.5px] text-[#7D95AE]">
                  <span className="truncate">{hl.platforms.join(' / ')}</span>
                  <span className="text-teal-300 shrink-0">查看原声 →</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 7. AI 诊断结果与结构化整改方案 */}
      {activeReport && (
        <div className="p-5 rounded-xl karst-panel-glow space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1A334D] pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-teal-300 text-[12px] font-medium">
                <Sparkles className="w-4 h-4" />
                <span>Gemini 体验诊断结构化报告 · {activeReport.id}</span>
                {activeReport.saved && (
                  <span className="text-emerald-300 flex items-center gap-1">
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    已存档
                  </span>
                )}
              </div>
              <h3 className="text-[17px] font-semibold text-[#F8FAFC]">{activeReport.title}</h3>
              <p className="text-[12px] text-[#8FA8C2] font-mono-tabular">
                生成时间：{activeReport.createdAt} ｜ 样本依据：舆情 {activeReport.sampleStats.opinionCount} 条 + 评价 {activeReport.sampleStats.reviewCount} 条（负向 {activeReport.sampleStats.negativeCount} 条）
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSaveReport}
                className="px-3.5 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#04101A] font-semibold text-[12.5px] flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{activeReport.saved ? '更新已存报告' : '保存 AI 诊断报告'}</span>
              </button>
            </div>
          </div>

          {activeReport.sampleStats.insufficientEvidence && (
            <div className="px-3.5 py-2.5 rounded-lg bg-amber-950/40 border border-amber-500/40 text-amber-200 text-[12.5px] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>样本证据不足提示：本次筛选范围内样本较少，以下 AI 归因仅作有限证据参考。</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg karst-subpanel space-y-1.5">
              <div className="text-[12px] font-semibold text-teal-300">诊断总述与样本口径</div>
              <p className="text-[13px] text-[#E2E8F0] leading-relaxed">
                {activeReport.executiveSummary}
              </p>
            </div>
            <div className="p-4 rounded-lg karst-subpanel space-y-1.5">
              <div className="text-[12px] font-semibold text-sky-300">协同整改总方案</div>
              <p className="text-[13px] text-[#E2E8F0] leading-relaxed">
                {activeReport.rectificationPlanSummary}
              </p>
            </div>
          </div>

          {/* Top 3 Diagnosed Issues with all 9 required attributes */}
          <div className="space-y-4">
            <div className="text-[14px] font-semibold text-[#F8FAFC]">
              当前最突出核心问题明细（共 {activeReport.topIssues.length} 项）
            </div>

            {activeReport.topIssues.map((issue) => (
              <div
                key={issue.rank}
                className="p-4 rounded-xl karst-subpanel space-y-3 border border-[#1E3B59]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono-tabular text-[14px] font-semibold text-teal-300">
                      TOP {issue.rank}
                    </span>
                    <h4 className="text-[15px] font-semibold text-[#F8FAFC]">
                      {issue.issueTitle}
                    </h4>
                    <span className="text-[12px] font-mono-tabular text-[#9EB6CE]">
                      样本量：{issue.sampleCount} 条
                    </span>
                    <span
                      className={`text-[12px] font-semibold ${
                        issue.priority === '高'
                          ? 'text-rose-300'
                          : issue.priority === '中'
                          ? 'text-amber-300'
                          : 'text-teal-300'
                      }`}
                    >
                      优先级：{issue.priority}
                    </span>
                    <span className="text-[12px] text-sky-300">
                      责任部门：{issue.responsibleDepartment}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDispatchIssueToFlow(issue)}
                    className="px-3 py-1.5 rounded-lg bg-[#0D2539] hover:bg-[#143552] border border-teal-400/40 text-teal-200 text-[12px] flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    转为流程层整改任务
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12.5px]">
                  <div className="p-3 rounded-lg bg-[#050E1B] border border-[#183049] space-y-1">
                    <div className="text-[#7D95AE] font-medium">可能形成原因</div>
                    <p className="text-[#E2E8F0] leading-relaxed">{issue.possibleCauses}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#050E1B] border border-[#183049] space-y-1">
                    <div className="text-[#7D95AE] font-medium">受影响的游客体验维度</div>
                    <p className="text-[#E2E8F0] leading-relaxed">
                      {issue.affectedDimensions.join('、') || '综合游览体验'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#050E1B] border border-[#183049] space-y-1">
                    <div className="text-[#7D95AE] font-medium">建议核查方式</div>
                    <p className="text-[#E2E8F0] leading-relaxed">{issue.verificationMethods}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#050E1B] border border-[#183049] space-y-1">
                    <div className="text-[#7D95AE] font-medium">建议整改措施</div>
                    <p className="text-teal-100 leading-relaxed">{issue.rectificationMeasures}</p>
                  </div>
                </div>

                {/* Cited Evidence List */}
                <div className="space-y-1.5">
                  <div className="text-[12px] font-medium text-[#8FA8C2]">
                    真实评价与舆情依据（{issue.evidenceCitations.length} 条）：
                  </div>
                  <div className="space-y-1.5">
                    {issue.evidenceCitations.map((c) => (
                      <div
                        key={c.recordId}
                        className="px-3 py-2 rounded-lg bg-[#040B15] border border-[#162C44] flex flex-wrap items-center justify-between gap-2 text-[12px]"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="font-mono-tabular text-teal-300 shrink-0">
                            {c.recordId}
                          </span>
                          <span className="text-[#8FA8C2] shrink-0">
                            [{c.platform} · {c.publishTime}]
                          </span>
                          <span className="text-[#E2E8F0] truncate" title={c.snippet}>
                            {c.snippet}
                          </span>
                        </div>
                        <SourceLabel source={c.dataType} className="text-[11px] shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saved AI Diagnosis Reports History */}
      <div className="p-5 rounded-xl karst-panel space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#F8FAFC]">
            <History className="w-4 h-4 text-sky-300" />
            <span>已保存的 AI 诊断报告档案（{savedReports.length} 份）</span>
          </div>
        </div>

        {savedReports.length === 0 ? (
          <div className="p-4 rounded-lg karst-subpanel text-[12.5px] text-[#6D859F]">
            暂无已保存报告；点击右上角「AI 体验诊断」生成结论后，点击「保存 AI 诊断报告」即可归档留存。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savedReports.map((rep) => (
              <div
                key={rep.id}
                className="p-3.5 rounded-lg karst-subpanel flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => setActiveReport(rep)}
                  className="text-left min-w-0 flex-1"
                >
                  <div className="flex items-center gap-2 text-[11.5px] font-mono-tabular text-teal-300">
                    <span>{rep.id}</span>
                    <span className="text-[#6D859F]">· {rep.createdAt}</span>
                  </div>
                  <div className="text-[13.5px] font-medium text-[#F1F5F9] truncate mt-0.5 hover:text-teal-200">
                    {rep.title}
                  </div>
                  <div className="text-[11.5px] text-[#7D95AE] mt-0.5">
                    样本 {rep.sampleStats.totalSamples} 条 · {rep.filtersSnapshot.platform} ·{' '}
                    {rep.filtersSnapshot.topicCategory}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteExperienceReport(rep.id);
                    if (activeReport?.id === rep.id) setActiveReport(null);
                  }}
                  className="p-1.5 rounded bg-[#0C2136] hover:bg-rose-950/60 text-rose-300 shrink-0"
                  title="删除报告"
                  aria-label={`删除报告 ${rep.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 7. Issue / Highlight Raw Comment Traceability Slide-Over Drawer */}
      {drilldown && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-2xl h-full bg-[#061220] border-l border-[#1E3B59] flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-[#1A334D] flex items-start justify-between gap-3 bg-[#071525]">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-teal-300 text-[12px] font-medium">
                  <MessageSquareText className="w-4 h-4" />
                  <span>问题详情与原始评论溯源</span>
                </div>
                <h3 className="text-[16px] font-semibold text-[#F8FAFC]">{drilldown.title}</h3>
                <p className="text-[12px] text-[#8FA8C2]">{drilldown.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrilldown(null)}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5"
                aria-label="关闭溯源抽屉"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {drilldown.records.map((rec) => (
                <div
                  key={`${rec.sourceTable}-${rec.id}`}
                  className="p-4 rounded-xl karst-subpanel space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-teal-300 font-semibold">
                        {rec.id}
                      </span>
                      <span className="text-[#CBD5E1] font-medium">{rec.platform}</span>
                      <span className="text-[#6D859F] font-mono-tabular">{rec.date}</span>
                      <span className="text-[11px] text-[#7D95AE]">
                        ({rec.sourceTable === 'public_opinion' ? '舆情库' : '游客评价库'})
                      </span>
                    </div>
                    <SourceLabel source={rec.dataType} className="text-[11.5px]" />
                  </div>

                  <p className="text-[13.5px] text-[#F1F5F9] leading-relaxed">{rec.content}</p>

                  <div className="pt-2 border-t border-[#172F47] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <div className="flex flex-wrap items-center gap-3 text-[#8FA8C2]">
                      <span>
                        情感：
                        <strong
                          className={
                            rec.sentiment === '负面'
                              ? 'text-rose-300'
                              : rec.sentiment === '正面'
                              ? 'text-emerald-300'
                              : 'text-sky-300'
                          }
                        >
                          {rec.sentiment}
                        </strong>
                      </span>
                      {rec.rating !== undefined && (
                        <span className="font-mono-tabular text-amber-300">
                          评分：{rec.rating} ★
                        </span>
                      )}
                      {rec.sourceTable === 'public_opinion' && (
                        <span className="font-mono-tabular">
                          赞 {rec.likes} / 评 {rec.comments} / 转 {rec.shares}
                        </span>
                      )}
                    </div>

                    {rec.sourceUrl ? (
                      <a
                        href={rec.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 underline decoration-sky-500/40"
                      >
                        <span>来源原文链接</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[#566E87]">无外部来源链接</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
