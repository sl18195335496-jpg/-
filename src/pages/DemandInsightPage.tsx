import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart2,
  BookmarkCheck,
  Compass,
  Eye,
  Filter,
  History,
  Layers,
  Lightbulb,
  PieChart as PieChartIcon,
  RotateCcw,
  Save,
  Sparkles,
  Target,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SourceLabel } from '../components/SourceLabel';
import { useWorkbench } from '../context/WorkbenchContext';
import type {
  DemandInsightReport,
  VisitorReviewRecord,
  VisitorSegmentName,
} from '../types/workbench';
import {
  buildDemandOpportunities,
  buildFieldDistribution,
  buildInterestPreferenceStats,
  buildProductResourceMatching,
  buildSegmentSatisfactionComparison,
  filterDemandSources,
  matchReviewsForSegment,
  SCENIC_RESOURCE_PRODUCTS,
  VISITOR_SEGMENTS,
  type ClassifiedVisitorProfile,
  type SegmentationMode,
} from '../utils/demandAnalytics';

type DimensionTabId =
  | 'age_group'
  | 'origin_city'
  | 'travel_type'
  | 'travel_companion'
  | 'travel_purpose'
  | 'interest_tags'
  | 'information_channel';

const DIMENSION_TABS: Array<{ id: DimensionTabId; label: string }> = [
  { id: 'age_group', label: '1. 年龄结构' },
  { id: 'origin_city', label: '2. 客源地' },
  { id: 'travel_type', label: '3. 出游方式' },
  { id: 'travel_companion', label: '4. 同行群体' },
  { id: 'travel_purpose', label: '5. 旅游目的' },
  { id: 'interest_tags', label: '6. 兴趣偏好' },
  { id: 'information_channel', label: '7. 信息获取渠道' },
];

const PIE_COLORS = ['#14B8A6', '#38BDF8', '#A78BFA', '#F59E0B', '#10B981', '#FB7185'];

export const DemandInsightPage: React.FC = () => {
  const {
    db,
    timeRange,
    setTimeRange,
    excludeSimulated,
    setExcludeSimulated,
    demandAiLoading,
    runDemandAiInsight,
    saveDemandSegmentOverride,
    saveDemandInsight,
    deleteDemandInsight,
  } = useWorkbench();

  const [segmentFilter, setSegmentFilter] = useState<string>('全部客群');
  const [channelFilter, setChannelFilter] = useState<string>('全部渠道');
  const [segmentationMode, setSegmentationMode] = useState<SegmentationMode>('balanced');
  const [activeDimTab, setActiveDimTab] = useState<DimensionTabId>('age_group');
  const [chartType, setChartType] = useState<'bar' | 'pie'>('bar');

  const [inspectedProfile, setInspectedProfile] = useState<ClassifiedVisitorProfile | null>(null);
  const [inspectedSegment, setInspectedSegment] = useState<VisitorSegmentName | null>(null);
  const [activeReport, setActiveReport] = useState<DemandInsightReport | null>(null);

  const profiles = useMemo(() => db?.visitor_profiles || [], [db?.visitor_profiles]);
  const reviews = useMemo(() => db?.visitor_reviews || [], [db?.visitor_reviews]);
  const overrides = useMemo(
    () => db?.profile_segment_overrides || {},
    [db?.profile_segment_overrides]
  );
  const savedReports = useMemo(
    () => db?.demand_insight_reports || [],
    [db?.demand_insight_reports]
  );

  const channelOptions = useMemo(() => {
    const set = new Set<string>();
    profiles.forEach((p) => p.information_channel && set.add(p.information_channel));
    return Array.from(set);
  }, [profiles]);

  const { classifiedAllProfiles, filteredProfiles, filteredReviews } = useMemo(
    () =>
      filterDemandSources(profiles, reviews, {
        timeRange,
        segment: segmentFilter,
        channel: channelFilter,
        excludeSimulated,
        segmentationMode,
        overrides,
      }),
    [
      profiles,
      reviews,
      timeRange,
      segmentFilter,
      channelFilter,
      excludeSimulated,
      segmentationMode,
      overrides,
    ]
  );

  // Segment comparison & overview cards
  const segmentComparison = useMemo(
    () => buildSegmentSatisfactionComparison(filteredProfiles),
    [filteredProfiles]
  );

  // Quick summaries for all 7 core structure dimensions + active chart dimension
  const activeDimData = useMemo(() => {
    if (activeDimTab === 'interest_tags') {
      return buildInterestPreferenceStats(filteredProfiles);
    }
    return buildFieldDistribution(filteredProfiles, activeDimTab);
  }, [filteredProfiles, activeDimTab]);

  const ageSummary = useMemo(
    () => buildFieldDistribution(filteredProfiles, 'age_group'),
    [filteredProfiles]
  );
  const originSummary = useMemo(
    () => buildFieldDistribution(filteredProfiles, 'origin_city'),
    [filteredProfiles]
  );
  const travelTypeSummary = useMemo(
    () => buildFieldDistribution(filteredProfiles, 'travel_type'),
    [filteredProfiles]
  );
  const channelSummary = useMemo(
    () => buildFieldDistribution(filteredProfiles, 'information_channel'),
    [filteredProfiles]
  );

  // Product-Resource Matching Matrix
  const matchingData = useMemo(
    () => buildProductResourceMatching(filteredProfiles, filteredReviews),
    [filteredProfiles, filteredReviews]
  );

  // Potential Demand Opportunities
  const opportunities = useMemo(
    () => buildDemandOpportunities(filteredProfiles, filteredReviews),
    [filteredProfiles, filteredReviews]
  );

  const simulatedProfileCount = filteredProfiles.filter((p) => p.data_type === '模拟数据').length;
  const isInsufficientEvidence = filteredProfiles.length < 4;

  const avgSatisfactionOverall = useMemo(() => {
    if (filteredProfiles.length === 0) return 0;
    return Number(
      (
        filteredProfiles.reduce((s, p) => s + Number(p.satisfaction || 0), 0) /
        filteredProfiles.length
      ).toFixed(2)
    );
  }, [filteredProfiles]);

  const handleResetFilters = () => {
    setTimeRange('all');
    setSegmentFilter('全部客群');
    setChannelFilter('全部渠道');
  };

  const handleRunAi = async () => {
    const report = await runDemandAiInsight({
      timeRange,
      segment: segmentFilter,
      channel: channelFilter,
      excludeSimulated,
      segmentationMode,
    });
    if (report) {
      setActiveReport(report);
    }
  };

  const handleSaveReport = async () => {
    if (!activeReport) return;
    const saved = await saveDemandInsight(activeReport);
    if (saved) {
      setActiveReport(saved);
    }
  };

  // Reviews matched for inspected drawer
  const drawerMatchedReviews: VisitorReviewRecord[] = useMemo(() => {
    if (inspectedSegment) {
      return matchReviewsForSegment(inspectedSegment, filteredReviews);
    }
    if (inspectedProfile) {
      return matchReviewsForSegment(inspectedProfile.segment, filteredReviews);
    }
    return [];
  }, [inspectedSegment, inspectedProfile, filteredReviews]);

  const drawerProfiles: ClassifiedVisitorProfile[] = useMemo(() => {
    if (inspectedSegment) {
      return filteredProfiles.filter((p) => p.segment === inspectedSegment);
    }
    if (inspectedProfile) {
      const latest =
        classifiedAllProfiles.find((p) => p.id === inspectedProfile.id) || inspectedProfile;
      return [latest];
    }
    return [];
  }, [inspectedSegment, inspectedProfile, filteredProfiles, classifiedAllProfiles]);

  return (
    <div className="space-y-5">
      {/* Page Header + AI Trigger */}
      <div className="p-5 rounded-xl karst-panel-glow flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-teal-300 text-[12px] font-medium">
            <Users className="w-4 h-4" />
            <span>第四阶段 · 游客需求洞察中心（直连 visitor_profiles &amp; visitor_reviews）</span>
          </div>
          <h2 className="text-[20px] font-semibold text-[#F8FAFC] tracking-tight">
            梅山龙宫客群结构、需求匹配与潜在产品机会洞察台
          </h2>
          <p className="text-[13px] text-[#8FA8C2]">
            基于问卷与公开统计画像交叉游客评价，灵活细分客群并评估六大溶洞核心资源的需求契合度。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-lg karst-subpanel text-right">
            <div className="text-[11px] text-[#7890AA]">筛选客群均值满意度</div>
            <div className="text-[18px] font-semibold text-teal-300 font-mono-tabular">
              {filteredProfiles.length > 0 ? `${avgSatisfactionOverall} / 5.0` : '--'}
            </div>
          </div>
          <button
            type="button"
            disabled={demandAiLoading || filteredProfiles.length === 0}
            onClick={handleRunAi}
            className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-400 hover:from-teal-400 hover:to-cyan-300 disabled:opacity-50 text-[#04101A] font-semibold text-[13px] flex items-center gap-1.5 shadow-[0_0_20px_rgba(20,184,166,0.28)]"
          >
            <Sparkles className="w-4 h-4" />
            <span>{demandAiLoading ? 'Gemini 分析客群中...' : 'AI 客群分析'}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar & Flexible Segmentation Mode Selector */}
      <div className="p-4 rounded-xl karst-panel space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-teal-300">
            <Filter className="w-3.5 h-3.5" />
            <span>客群与口径筛选：</span>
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
            aria-label="客群细分筛选"
            value={segmentFilter}
            onChange={(e) => setSegmentFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#050E1B] border border-[#213F5E] text-[12.5px] text-[#DCEAF7]"
          >
            <option value="全部客群">全部细分客群</option>
            {VISITOR_SEGMENTS.map((seg) => (
              <option key={seg} value={seg}>
                {seg}
              </option>
            ))}
          </select>

          <select
            aria-label="信息获取渠道筛选"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#050E1B] border border-[#213F5E] text-[12.5px] text-[#DCEAF7]"
          >
            <option value="全部渠道">全部获知渠道</option>
            {channelOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="细分规则口径切换"
            value={segmentationMode}
            onChange={(e) => setSegmentationMode(e.target.value as SegmentationMode)}
            className="px-3 py-1.5 rounded-lg bg-[#071A2E] border border-teal-500/35 text-[12.5px] text-teal-200"
          >
            <option value="balanced">细分逻辑：均衡特征匹配（默认）</option>
            <option value="purpose_first">细分逻辑：优先按出游目的（探索/观光）</option>
            <option value="demographic_first">细分逻辑：优先按年龄与同行关系</option>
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
            画像 {filteredProfiles.length} 条 · 关联评价 {filteredReviews.length} 条
          </span>
        </div>

        {(simulatedProfileCount > 0 || isInsufficientEvidence) && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#172F47] text-[12px]">
            {simulatedProfileCount > 0 && (
              <div className="px-3 py-1.5 rounded-md bg-amber-950/35 border border-amber-500/35 text-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  含演示模拟画像 <strong>{simulatedProfileCount}</strong> 条，所有记录均已标明 data_type，可一键排除。
                </span>
              </div>
            )}
            {isInsufficientEvidence && (
              <div className="px-3 py-1.5 rounded-md bg-rose-950/35 border border-rose-500/35 text-rose-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>
                  样本有限提示：当前筛选仅命中 {filteredProfiles.length} 条画像样本，客群推论仅作初步参考。
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Flexible Visitor Segmentation Overview Cards */}
      <div className="p-5 rounded-xl karst-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              数据驱动游客细分（允许调整规则或人工改标，不强行归类）
            </h3>
            <p className="text-[12px] text-[#7D95AE] mt-0.5">
              点击任意客群卡片可查看该群体下的全部原始画像、修改归类并交叉对照 visitor_reviews 评价
            </p>
          </div>
          {Object.keys(overrides).length > 0 && (
            <span className="text-[12px] text-teal-300 font-mono-tabular">
              已启用 {Object.keys(overrides).length} 条人工归类调整
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
          {segmentComparison.length === 0 ? (
            <div className="col-span-full p-6 rounded-lg karst-subpanel text-center text-[13px] text-[#6D859F]">
              当前筛选下暂无游客画像样本。
            </div>
          ) : (
            segmentComparison.map((seg) => (
              <button
                key={seg.segment}
                type="button"
                onClick={() => {
                  setInspectedProfile(null);
                  setInspectedSegment(seg.segment);
                }}
                className="p-4 rounded-xl karst-subpanel hover:border-teal-400/50 text-left transition-all flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-semibold text-[#F8FAFC]">
                      {seg.segment}
                    </span>
                    <span className="font-mono-tabular text-[13px] text-teal-300 font-semibold">
                      {seg.count}人 ({seg.pct}%)
                    </span>
                  </div>
                  <div className="text-[12px] text-[#8FA8C2]">
                    满意度均值：
                    <strong
                      className={`font-mono-tabular ${
                        seg.avgSatisfaction >= 4.2 ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {seg.avgSatisfaction.toFixed(2)} ★
                    </strong>
                  </div>
                  <div className="text-[11.5px] text-[#9EB6CE] line-clamp-2">
                    偏好：{seg.topInterests.join('、') || '-'}
                  </div>
                </div>
                <div className="pt-2 border-t border-[#183049] flex items-center justify-between text-[11px]">
                  <span className="text-[#7890AA]">渠道：{seg.topChannels.join('/')}</span>
                  {seg.hasSimulated ? (
                    <span className="text-amber-300">[含模拟]</span>
                  ) : (
                    <span className="text-teal-300">详情 →</span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* 8 Core Dimensions: Quick Summary Cards + Switchable Chart (Bar / Pie) + Segment Satisfaction Comparison */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-3.5 rounded-xl karst-panel">
          <div className="text-[11px] text-[#7890AA]">主力年龄层（1. 年龄结构）</div>
          <div className="text-[16px] font-semibold text-[#F8FAFC] mt-1">
            {ageSummary[0]?.name || '--'}
          </div>
          <div className="text-[11.5px] text-teal-300 font-mono-tabular mt-0.5">
            {ageSummary[0] ? `占 ${ageSummary[0].pct}% (${ageSummary[0].count}条)` : '-'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl karst-panel">
          <div className="text-[11px] text-[#7890AA]">核心客源地（2. 客源地）</div>
          <div className="text-[16px] font-semibold text-[#F8FAFC] mt-1">
            {originSummary[0]?.name || '--'}
          </div>
          <div className="text-[11.5px] text-sky-300 font-mono-tabular mt-0.5">
            {originSummary[0] ? `占 ${originSummary[0].pct}% (${originSummary[0].count}条)` : '-'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl karst-panel">
          <div className="text-[11px] text-[#7890AA]">主流出游方式（3. 出游方式）</div>
          <div className="text-[16px] font-semibold text-[#F8FAFC] mt-1">
            {travelTypeSummary[0]?.name || '--'}
          </div>
          <div className="text-[11.5px] text-teal-300 font-mono-tabular mt-0.5">
            {travelTypeSummary[0]
              ? `占 ${travelTypeSummary[0].pct}% (${travelTypeSummary[0].count}条)`
              : '-'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl karst-panel">
          <div className="text-[11px] text-[#7890AA]">首要获知渠道（7. 信息渠道）</div>
          <div className="text-[16px] font-semibold text-[#F8FAFC] mt-1">
            {channelSummary[0]?.name || '--'}
          </div>
          <div className="text-[11.5px] text-sky-300 font-mono-tabular mt-0.5">
            {channelSummary[0]
              ? `占 ${channelSummary[0].pct}% (${channelSummary[0].count}条)`
              : '-'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Interactive 7-Dimension Structure & Preference Explorer (with Bar/Pie Chart Toggle) */}
        <div className="xl:col-span-7 p-5 rounded-xl karst-panel space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                游客结构、目的与兴趣偏好七维分析
              </h3>
              <p className="text-[12px] text-[#7D95AE]">
                切换维度与图表形态，直观查看 visitor_profiles 各维度样本分布
              </p>
            </div>
            <div className="flex items-center bg-[#040B15] border border-[#1B3450] rounded-lg p-0.5 text-[12px]">
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`px-2.5 py-1 rounded-md flex items-center gap-1 ${
                  chartType === 'bar'
                    ? 'bg-[#123047] text-teal-300 font-medium'
                    : 'text-[#7B92AA] hover:text-white'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" />
                柱状图
              </button>
              <button
                type="button"
                onClick={() => setChartType('pie')}
                className={`px-2.5 py-1 rounded-md flex items-center gap-1 ${
                  chartType === 'pie'
                    ? 'bg-[#123047] text-teal-300 font-medium'
                    : 'text-[#7B92AA] hover:text-white'
                }`}
              >
                <PieChartIcon className="w-3.5 h-3.5" />
                占比图
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DIMENSION_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveDimTab(tab.id)}
                className={`px-2.5 py-1.5 rounded-md text-[12px] border transition-colors ${
                  activeDimTab === tab.id
                    ? 'bg-[#112E45] border-teal-400/50 text-teal-200 font-medium'
                    : 'bg-[#071424] border-[#1A334D] text-[#8FA8C2] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="h-64">
            {activeDimData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[13px] text-[#6D859F]">
                暂无该维度数据
              </div>
            ) : chartType === 'bar' ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activeDimData.slice(0, 8)}
                  margin={{ top: 8, right: 12, left: -18, bottom: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#162B42" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#CBE2F7', fontSize: 11 }}
                    interval={0}
                  />
                  <YAxis allowDecimals={false} tick={{ fill: '#8FA8C2', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#071424',
                      borderColor: '#234568',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="样本数" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activeDimData.slice(0, 6)}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {activeDimData.slice(0, 6).map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#071424',
                      borderColor: '#234568',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* 8. 不同客群满意度对比 */}
        <div className="xl:col-span-5 p-5 rounded-xl karst-panel space-y-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              8. 不同客群满意度对比
            </h3>
            <p className="text-[12px] text-[#7D95AE]">
              对比各细分客群满意度均值（1–5分），快速定位体验落差最大的群体
            </p>
          </div>

          <div className="h-64">
            {segmentComparison.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[13px] text-[#6D859F]">
                暂无客群满意度对比数据
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={segmentComparison}
                  layout="vertical"
                  margin={{ top: 6, right: 20, left: 16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#162B42" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 5]}
                    tick={{ fill: '#8FA8C2', fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="segment"
                    width={98}
                    tick={{ fill: '#D6E4F0', fontSize: 11.5 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#071424',
                      borderColor: '#234568',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="avgSatisfaction" name="满意度均值" radius={[0, 4, 4, 0]}>
                    {segmentComparison.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={entry.avgSatisfaction >= 4.2 ? '#14B8A6' : '#F59E0B'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* 创新功能一：游客需求与梅山龙宫资源产品匹配矩阵 */}
      <div className="p-5 rounded-xl karst-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-teal-300" />
              <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                创新功能：客群需求与梅山龙宫六大核心资源匹配矩阵
              </h3>
            </div>
            <p className="text-[12px] text-[#7D95AE] mt-0.5">
              根据游客兴趣标签与出游目的统计各客群对「溶洞观光、地下河景观、喀斯特地貌、地质科普、自然摄影、地方文化体验」的需求契合度
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#1A334D]">
          <table className="w-full text-left text-[12.5px]">
            <thead className="bg-[#081728] text-[#8FA8C2] border-b border-[#1A334D]">
              <tr>
                <th className="px-3.5 py-2.5 font-medium">游客细分群体</th>
                {SCENIC_RESOURCE_PRODUCTS.map((res) => (
                  <th key={res} className="px-3 py-2.5 font-medium text-center whitespace-nowrap">
                    {res}
                  </th>
                ))}
                <th className="px-3.5 py-2.5 font-medium text-right whitespace-nowrap">
                  最契合核心资源
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132840]">
              {matchingData.matrix.length === 0 ? (
                <tr>
                  <td
                    colSpan={SCENIC_RESOURCE_PRODUCTS.length + 2}
                    className="px-4 py-8 text-center text-[#6D859F]"
                  >
                    暂无可匹配的客群数据
                  </td>
                </tr>
              ) : (
                matchingData.matrix.map((row) => (
                  <tr key={row.segment} className="hover:bg-white/[0.02]">
                    <td className="px-3.5 py-3 font-medium text-[#F1F5F9] whitespace-nowrap">
                      {row.segment}{' '}
                      <span className="text-[11px] font-mono-tabular text-[#7890AA]">
                        ({row.sampleCount})
                      </span>
                    </td>
                    {SCENIC_RESOURCE_PRODUCTS.map((res) => {
                      const cell = row.resourceScores[res];
                      const tone =
                        cell.affinityPct >= 60
                          ? 'bg-teal-500/20 text-teal-200 border border-teal-400/35'
                          : cell.affinityPct > 0
                          ? 'bg-sky-500/10 text-sky-200 border border-sky-400/20'
                          : 'text-[#556D85]';
                      return (
                        <td key={res} className="px-3 py-3 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11.5px] font-mono-tabular ${tone}`}
                          >
                            {cell.affinityPct}% ({cell.matchCount})
                          </span>
                        </td>
                      );
                    })}
                    <td className="px-3.5 py-3 text-right font-medium text-teal-300 whitespace-nowrap">
                      {row.topResource}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 创新功能二：游客需求机会分析（含明确供给侧缺失警示） */}
      <div className="p-5 rounded-xl karst-panel space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-300" />
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              创新功能：游客潜在需求机会推演（需求信号 × 评价摩擦）
            </h3>
          </div>
          <div className="px-3.5 py-2.5 rounded-lg bg-amber-950/35 border border-amber-500/40 text-amber-200 text-[12px] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>真实性边界声明：</strong>
              当前系统仅接入了游客需求画像与评价数据，<strong>尚未接入景区实际供给侧数据</strong>（如游船班次排期、导览硬件覆盖、预算与人员排班）。因此以下内容<strong>仅代表潜在需求机会线索，不能直接认定景区确实存在供给不足</strong>，立项前必须由景区现场盘点核实。
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {opportunities.map((opp) => (
            <div key={opp.id} className="p-4 rounded-xl karst-subpanel space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-mono-tabular text-teal-300">
                  {opp.id} · {opp.resource}
                </span>
                <span className="text-[11px] text-amber-300">
                  {opp.epistemicStatus}
                </span>
              </div>
              <h4 className="text-[14.5px] font-semibold text-[#F8FAFC]">
                {opp.opportunityTitle}
              </h4>
              <p className="text-[12.5px] text-[#CBD5E1] leading-relaxed">
                {opp.potentialConcept}
              </p>
              <div className="text-[12px] text-[#8FA8C2]">{opp.evidenceSummary}</div>
              <div className="pt-2 border-t border-[#172F47] flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span className="text-[#9EB6CE]">
                  关联客群：{opp.targetSegments.join('、') || '综合客群'}
                </span>
                {opp.hasSimulated && (
                  <span className="text-amber-300">[含模拟数据信号]</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filtered Visitor Profiles Table (with detail inspect & segment override) */}
      <div className="p-5 rounded-xl karst-panel space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              游客画像明细与细分归类核查（visitor_profiles）
            </h3>
            <p className="text-[12px] text-[#7D95AE]">
              支持直接查看个体画像详情、核对匹配理由或手动调整其客群分类
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#1A334D]">
          <table className="w-full text-left text-[12.5px]">
            <thead className="bg-[#081728] text-[#8FA8C2] border-b border-[#1A334D]">
              <tr>
                <th className="px-3 py-2.5 font-medium">画像ID</th>
                <th className="px-3 py-2.5 font-medium">当前细分客群（可调）</th>
                <th className="px-3 py-2.5 font-medium">年龄/城市</th>
                <th className="px-3 py-2.5 font-medium">出行与同行</th>
                <th className="px-3 py-2.5 font-medium">核心目的与兴趣标签</th>
                <th className="px-3 py-2.5 font-medium">满意度</th>
                <th className="px-3 py-2.5 font-medium">数据来源</th>
                <th className="px-3 py-2.5 font-medium text-right">详情</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132840]">
              {filteredProfiles.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-3 py-3 font-mono-tabular text-teal-300 whitespace-nowrap">
                    {p.id}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <select
                      aria-label={`调整 ${p.id} 细分客群`}
                      value={p.segment}
                      onChange={(e) =>
                        saveDemandSegmentOverride(p.id, e.target.value as VisitorSegmentName)
                      }
                      className="px-2 py-1 rounded bg-[#050E1B] border border-[#223F5E] text-[12px] text-[#DCEAF7]"
                    >
                      {VISITOR_SEGMENTS.map((seg) => (
                        <option key={seg} value={seg}>
                          {seg}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3 text-[#CBD5E1] whitespace-nowrap">
                    {p.age_group} · {p.origin_city}
                  </td>
                  <td className="px-3 py-3 text-[#9EB6CE] whitespace-nowrap">
                    {p.travel_type} / {p.travel_companion}
                  </td>
                  <td className="px-3 py-3 text-[#E2E8F0] max-w-[260px]">
                    <div className="truncate font-medium" title={p.travel_purpose}>
                      {p.travel_purpose}
                    </div>
                    <div className="text-[11px] text-[#7D95AE] truncate" title={p.interest_tags}>
                      {p.interest_tags}
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono-tabular text-amber-300 whitespace-nowrap">
                    {p.satisfaction} ★
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <SourceLabel source={p.data_type} />
                  </td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedSegment(null);
                        setInspectedProfile(p);
                      }}
                      className="inline-flex items-center gap-1 text-teal-300 hover:underline text-[12px]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      查看
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI 客群深度分析报告展示 */}
      {activeReport && (
        <div className="p-5 rounded-xl karst-panel-glow space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1A334D] pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-teal-300 text-[12px] font-medium">
                <Sparkles className="w-4 h-4" />
                <span>Gemini 客群与产品需求洞察报告 · {activeReport.id}</span>
                {activeReport.saved && (
                  <span className="text-emerald-300 flex items-center gap-1">
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    已归档
                  </span>
                )}
              </div>
              <h3 className="text-[17px] font-semibold text-[#F8FAFC]">{activeReport.title}</h3>
              <p className="text-[12px] text-[#8FA8C2] font-mono-tabular">
                生成时间：{activeReport.createdAt} ｜ 画像 {activeReport.sampleStats.profileCount} 条 + 评价 {activeReport.sampleStats.reviewCount} 条
              </p>
            </div>

            <button
              type="button"
              onClick={handleSaveReport}
              className="px-3.5 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#04101A] font-semibold text-[12.5px] flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{activeReport.saved ? '更新已存报告' : '保存客群洞察报告'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg karst-subpanel space-y-1.5">
              <div className="text-[12px] font-semibold text-teal-300">当前主要游客群体总览</div>
              <p className="text-[13px] text-[#E2E8F0] leading-relaxed">
                {activeReport.mainSegmentsOverview}
              </p>
            </div>
            <div className="p-4 rounded-lg karst-subpanel space-y-1.5">
              <div className="text-[12px] font-semibold text-amber-300">
                数据证据与不确定性声明（含供给侧缺失提醒）
              </div>
              <p className="text-[13px] text-[#E2E8F0] leading-relaxed">
                {activeReport.dataEvidenceAndUncertainty}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-lg karst-subpanel space-y-1.5">
            <div className="text-[12px] font-semibold text-sky-300">
              游客需求潜在机会推演摘要
            </div>
            <p className="text-[13px] text-[#E2E8F0] leading-relaxed">
              {activeReport.potentialOpportunitiesSummary}
            </p>
          </div>

          <div className="space-y-3">
            <div className="text-[14px] font-semibold text-[#F8FAFC]">
              各细分客群深度拆解（共 {activeReport.segmentDetails.length} 个群体）
            </div>
            {activeReport.segmentDetails.map((seg, i) => (
              <div key={i} className="p-4 rounded-xl karst-subpanel space-y-3 border border-[#1E3B59]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[15px] font-semibold text-[#F8FAFC]">
                      {seg.segmentName}
                    </span>
                    <span className="text-[12px] font-mono-tabular text-teal-300">
                      样本数量：{seg.sampleCount} 条
                    </span>
                  </div>
                  <div className="text-[11.5px] font-mono-tabular text-[#8FA8C2]">
                    引用画像：{seg.citationProfileIds.join(', ') || '无'} ｜ 关联评价：
                    {seg.citationReviewIds.join(', ') || '无'}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-[12.5px]">
                  <div className="p-3 rounded-lg bg-[#050E1B] border border-[#183049] space-y-1">
                    <div className="text-[#7D95AE] font-medium">主要兴趣偏好</div>
                    <p className="text-[#E2E8F0]">{seg.primaryInterests}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#050E1B] border border-[#183049] space-y-1">
                    <div className="text-[#7D95AE] font-medium">体验需求差异</div>
                    <p className="text-[#E2E8F0]">{seg.experienceNeedDifferences}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#050E1B] border border-[#183049] space-y-1">
                    <div className="text-[#7D95AE] font-medium">目前存在的服务问题</div>
                    <p className="text-rose-200">{seg.existingServiceIssues}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#050E1B] border border-[#183049] space-y-1">
                    <div className="text-[#7D95AE] font-medium">推荐产品方向</div>
                    <p className="text-teal-200">{seg.recommendedProductDirections}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#050E1B] border border-[#183049] space-y-1 md:col-span-2">
                    <div className="text-[#7D95AE] font-medium">服务改善建议</div>
                    <p className="text-sky-100">{seg.serviceImprovementSuggestions}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saved Demand Insight Reports Archive */}
      <div className="p-5 rounded-xl karst-panel space-y-3">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#F8FAFC]">
          <History className="w-4 h-4 text-sky-300" />
          <span>已保存的客群洞察报告档案（{savedReports.length} 份）</span>
        </div>

        {savedReports.length === 0 ? (
          <div className="p-4 rounded-lg karst-subpanel text-[12.5px] text-[#6D859F]">
            暂无已保存客群报告；点击右上角「AI 客群分析」生成报告后，点击「保存客群洞察报告」即可存档留存。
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
                  <div className="text-[11.5px] font-mono-tabular text-teal-300">
                    {rep.id} · {rep.createdAt}
                  </div>
                  <div className="text-[13.5px] font-medium text-[#F1F5F9] truncate mt-0.5 hover:text-teal-200">
                    {rep.title}
                  </div>
                  <div className="text-[11.5px] text-[#7D95AE] mt-0.5">
                    画像 {rep.sampleStats.profileCount} 条 · 评价 {rep.sampleStats.reviewCount} 条 ·{' '}
                    {rep.filtersSnapshot.segment}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteDemandInsight(rep.id);
                    if (activeReport?.id === rep.id) setActiveReport(null);
                  }}
                  className="p-1.5 rounded bg-[#0C2136] hover:bg-rose-950/60 text-rose-300 shrink-0"
                  title="删除客群报告"
                  aria-label={`删除客群报告 ${rep.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Profile / Segment Detail Slide-over Drawer */}
      {(inspectedProfile || inspectedSegment) && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-2xl h-full bg-[#061220] border-l border-[#1E3B59] flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-[#1A334D] flex items-start justify-between gap-3 bg-[#071525]">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-teal-300 text-[12px] font-medium">
                  <Compass className="w-4 h-4" />
                  <span>游客画像详情与关联评价交叉视图</span>
                </div>
                <h3 className="text-[16px] font-semibold text-[#F8FAFC]">
                  {inspectedSegment
                    ? `客群详情 · ${inspectedSegment}`
                    : `画像详情 · ${inspectedProfile?.id}（${inspectedProfile?.origin_city}）`}
                </h3>
                <p className="text-[12px] text-[#8FA8C2]">
                  包含 {drawerProfiles.length} 条画像样本及 {drawerMatchedReviews.length} 条关联游客评价
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInspectedProfile(null);
                  setInspectedSegment(null);
                }}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5"
                aria-label="关闭画像详情"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="space-y-3">
                <div className="text-[13px] font-semibold text-teal-300 flex items-center gap-1.5">
                  <Layers className="w-4 h-4" />
                  <span>游客画像明细（支持现场调整客群归类）</span>
                </div>
                {drawerProfiles.map((p) => (
                  <div key={p.id} className="p-4 rounded-xl karst-subpanel space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-teal-300 font-semibold">{p.id}</span>
                        <span className="text-[#F1F5F9] font-medium">
                          {p.origin_city} · {p.age_group}
                        </span>
                        <span className="text-[#7890AA] font-mono-tabular">{p.survey_time}</span>
                      </div>
                      <SourceLabel source={p.data_type} className="text-[11.5px]" />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[12px] text-[#CBD5E1]">
                      <div>出游方式：{p.travel_type}</div>
                      <div>同行关系：{p.travel_companion}</div>
                      <div>获知渠道：{p.information_channel}</div>
                      <div>
                        满意度：<strong className="text-amber-300 font-mono-tabular">{p.satisfaction} ★</strong>
                      </div>
                    </div>
                    <div className="text-[12.5px] text-[#E2E8F0]">
                      <strong>出游目的：</strong>
                      {p.travel_purpose}
                    </div>
                    <div className="text-[12px] text-[#9EB6CE]">
                      <strong>兴趣标签：</strong>
                      {p.interest_tags}
                    </div>
                    <div className="pt-2 border-t border-[#172F47] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <span className="text-[#7D95AE]">
                        归类依据：{p.matchedReasons.join('；')}
                      </span>
                      <select
                        value={p.segment}
                        onChange={(e) =>
                          saveDemandSegmentOverride(p.id, e.target.value as VisitorSegmentName)
                        }
                        className="px-2 py-1 rounded bg-[#050E1B] border border-[#223F5E] text-[12px] text-teal-200"
                      >
                        {VISITOR_SEGMENTS.map((seg) => (
                          <option key={seg} value={seg}>
                            {seg}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="text-[13px] font-semibold text-sky-300">
                  关联游客评价交叉验证（visitor_reviews）
                </div>
                {drawerMatchedReviews.length === 0 ? (
                  <div className="p-4 rounded-lg karst-subpanel text-[12.5px] text-[#6D859F]">
                    当前筛选下暂无关联游客评价。
                  </div>
                ) : (
                  drawerMatchedReviews.map((rev) => (
                    <div key={rev.id} className="p-3.5 rounded-xl karst-subpanel space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-sky-300">{rev.id}</span>
                          <span className="text-[#CBD5E1]">{rev.platform}</span>
                          <span className="font-mono-tabular text-amber-300">{rev.rating} ★</span>
                          <span className="text-[#7890AA]">{rev.experience_type}</span>
                        </div>
                        <SourceLabel source={rev.data_type} className="text-[11px]" />
                      </div>
                      <p className="text-[12.5px] text-[#E2E8F0] leading-relaxed">
                        {rev.review_content}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
