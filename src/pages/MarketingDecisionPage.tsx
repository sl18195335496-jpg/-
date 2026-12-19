import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookmarkCheck,
  CheckCircle2,
  Compass,
  ExternalLink,
  Filter,
  History,
  Megaphone,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Target,
  Trash2,
  Video,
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
import { RecordFormModal } from '../components/RecordFormModal';
import { SourceLabel } from '../components/SourceLabel';
import { useWorkbench } from '../context/WorkbenchContext';
import type { MarketingCampaignPlanReport } from '../types/workbench';
import { classifyVisitorSegment, VISITOR_SEGMENTS } from '../utils/demandAnalytics';
import {
  analyzeContentDemandAlignment,
  classifyCreatorCategory,
  CREATOR_CONTENT_CATEGORIES,
  scoreCreatorsForSegment,
} from '../utils/marketingAnalytics';

export const MarketingDecisionPage: React.FC = () => {
  const {
    db,
    excludeSimulated,
    setExcludeSimulated,
    marketingAiLoading,
    runMarketingAiPlan,
    saveMarketingPlan,
    deleteMarketingPlan,
    deleteFourRecord,
  } = useWorkbench();

  const [targetSegment, setTargetSegment] = useState<string>('全部客群');
  const [platformFilter, setPlatformFilter] = useState<string>('全部平台');
  const [categoryFilter, setCategoryFilter] = useState<string>('全部分类');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingCreator, setEditingCreator] = useState<Record<string, unknown> | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [activePlan, setActivePlan] = useState<MarketingCampaignPlanReport | null>(null);

  const allCreators = useMemo(() => db?.creator_profiles || [], [db?.creator_profiles]);
  const allVisitors = useMemo(() => db?.visitor_profiles || [], [db?.visitor_profiles]);
  const overrides = useMemo(
    () => db?.profile_segment_overrides || {},
    [db?.profile_segment_overrides]
  );
  const savedPlans = useMemo(
    () => db?.marketing_campaign_plans || [],
    [db?.marketing_campaign_plans]
  );

  const platformOptions = useMemo(() => {
    const set = new Set<string>();
    allCreators.forEach((c) => c.platform && set.add(c.platform));
    return Array.from(set);
  }, [allCreators]);

  // Filtered creators for account table & scoring
  const filteredCreators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCreators.filter((c) => {
      if (excludeSimulated && c.data_type === '模拟数据') return false;
      if (platformFilter !== '全部平台' && c.platform !== platformFilter) return false;
      const cat = classifyCreatorCategory(c);
      if (categoryFilter !== '全部分类' && cat !== categoryFilter) return false;
      if (q) {
        const hit =
          c.account_name.toLowerCase().includes(q) ||
          c.platform.toLowerCase().includes(q) ||
          c.content_tags.toLowerCase().includes(q) ||
          c.audience_profile.toLowerCase().includes(q) ||
          c.creator_type.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [allCreators, excludeSimulated, platformFilter, categoryFilter, searchQuery]);

  // Filtered visitor profiles matching excludeSimulated (+ targetSegment for alignment)
  const scopedVisitors = useMemo(() => {
    return allVisitors.filter((v) => {
      if (excludeSimulated && v.data_type === '模拟数据') return false;
      if (targetSegment === '全部客群') return true;
      return classifyVisitorSegment(v, 'balanced', overrides).segment === targetSegment;
    });
  }, [allVisitors, excludeSimulated, targetSegment, overrides]);

  // 1. Creator Content Category Stats (derived strictly from content_tags)
  const categoryStats = useMemo(() => {
    return CREATOR_CONTENT_CATEGORIES.map((cat) => {
      const matched = filteredCreators.filter((c) => classifyCreatorCategory(c) === cat);
      const avgLikes =
        matched.length > 0
          ? Math.round(matched.reduce((s, c) => s + Number(c.average_likes || 0), 0) / matched.length)
          : 0;
      return { category: cat, count: matched.length, avgLikes };
    });
  }, [filteredCreators]);

  // 2. 0-100 Matching Model Leaderboard (respecting 待评估 rule)
  const scoredLeaderboard = useMemo(
    () =>
      scoreCreatorsForSegment(
        filteredCreators,
        excludeSimulated
          ? allVisitors.filter((v) => v.data_type !== '模拟数据')
          : allVisitors,
        targetSegment,
        overrides
      ),
    [filteredCreators, allVisitors, excludeSimulated, targetSegment, overrides]
  );

  // 3. Content-Demand Alignment & Deviation Analysis
  const contentAlignment = useMemo(
    () => analyzeContentDemandAlignment(filteredCreators, scopedVisitors),
    [filteredCreators, scopedVisitors]
  );

  const simulatedCreatorCount = filteredCreators.filter((c) => c.data_type === '模拟数据').length;

  const handleResetFilters = () => {
    setTargetSegment('全部客群');
    setPlatformFilter('全部平台');
    setCategoryFilter('全部分类');
    setSearchQuery('');
  };

  const handleRunAiMarketing = async () => {
    const plan = await runMarketingAiPlan({
      targetSegment,
      excludeSimulated,
      platformFilter,
      categoryFilter,
    });
    if (plan) {
      setActivePlan(plan);
    }
  };

  const handleSavePlan = async () => {
    if (!activePlan) return;
    const saved = await saveMarketingPlan(activePlan);
    if (saved) setActivePlan(saved);
  };

  const handleConfirmDeleteCreator = async (id: string) => {
    const ok = await deleteFourRecord('creator_profiles', id);
    if (ok) setPendingDeleteId(null);
  };

  return (
    <div className="space-y-5">
      {/* Header + Primary Actions */}
      <div className="p-5 rounded-xl karst-panel-glow flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-teal-300 text-[12px] font-medium">
            <Megaphone className="w-4 h-4" />
            <span>第五阶段 · 精准营销决策中心（直连 creator_profiles &amp; visitor_profiles）</span>
          </div>
          <h2 className="text-[20px] font-semibold text-[#F8FAFC] tracking-tight">
            梅山龙宫自媒体达人评估、客群匹配与推广方案决策台
          </h2>
          <p className="text-[13px] text-[#8FA8C2]">
            基于目标客群画像与达人标签互动数据量化匹配分数，严禁在缺乏曝光核销数据时虚构转化率。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setEditingCreator(null);
              setFormOpen(true);
            }}
            className="px-4 py-2.5 rounded-lg bg-[#0E263D] hover:bg-[#153553] border border-teal-400/40 text-[#CCFBF1] font-medium text-[13px] flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-teal-300" />
            <span>新增自媒体账号</span>
          </button>
          <button
            type="button"
            disabled={marketingAiLoading || filteredCreators.length === 0}
            onClick={handleRunAiMarketing}
            className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-400 hover:from-teal-400 hover:to-cyan-300 disabled:opacity-50 text-[#04101A] font-semibold text-[13px] flex items-center gap-1.5 shadow-[0_0_20px_rgba(20,184,166,0.28)]"
          >
            <Sparkles className="w-4 h-4" />
            <span>{marketingAiLoading ? 'Gemini 生成方案中...' : 'AI 生成营销方案'}</span>
          </button>
        </div>
      </div>

      {/* Filter & Target Visitor Selector Bar */}
      <div className="p-4 rounded-xl karst-panel space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-teal-300">
            <Filter className="w-3.5 h-3.5" />
            <span>目标客群与账号筛选：</span>
          </div>

          <select
            aria-label="目标游客群体选择"
            value={targetSegment}
            onChange={(e) => setTargetSegment(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#081F33] border border-teal-500/40 text-[12.5px] text-teal-200 font-medium"
          >
            <option value="全部客群">目标客群：全部客群（综合）</option>
            {VISITOR_SEGMENTS.map((seg) => (
              <option key={seg} value={seg}>
                目标客群：{seg}
              </option>
            ))}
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
            aria-label="创作者内容分类筛选"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#050E1B] border border-[#213F5E] text-[12.5px] text-[#DCEAF7]"
          >
            <option value="全部分类">全部内容分类</option>
            {CREATOR_CONTENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#6B849E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索账号名、标签、受众画像..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#050E1B] border border-[#213F5E] text-[12.5px] text-[#F1F5F9] placeholder-[#5B738C]"
            />
          </div>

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
        </div>

        {(simulatedCreatorCount > 0 || scopedVisitors.length === 0) && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#172F47] text-[12px]">
            {simulatedCreatorCount > 0 && (
              <div className="px-3 py-1.5 rounded-md bg-amber-950/35 border border-amber-500/35 text-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  含演示模拟达人样本 <strong>{simulatedCreatorCount}</strong> 个（均已在表格标注 data_type），仅供演示评分与方案推演。
                </span>
              </div>
            )}
            {scopedVisitors.length === 0 && (
              <div className="px-3 py-1.5 rounded-md bg-rose-950/35 border border-rose-500/35 text-rose-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>
                  目标客群「{targetSegment}」当前无有效游客画像样本，所有达人将标记为「待评估」，不会强行评分。
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 创作者分类分布 + 匹配分数模型说明 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 p-5 rounded-xl karst-panel space-y-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              创作者内容分类统计（依据实际 content_tags 自动归类）
            </h3>
            <p className="text-[12px] text-[#7D95AE]">
              涵盖旅游攻略、自然摄影、地质科普、亲子旅游、地方文化与综合文旅
            </p>
          </div>

          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryStats}
                margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#162B42" />
                <XAxis dataKey="category" tick={{ fill: '#CBE2F7', fontSize: 11.5 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#8FA8C2', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#071424',
                    borderColor: '#234568',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="达人账号数" fill="#14B8A6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 p-5 rounded-xl karst-panel space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#F8FAFC]">
              <Award className="w-4 h-4 text-teal-300" />
              <span>创作者 0–100 分匹配评分模型口径</span>
            </div>
            <p className="text-[12.5px] text-[#CBD5E1] leading-relaxed">
              匹配分数 = <span className="text-teal-300">目标客群匹配度 × 40%</span> +{' '}
              <span className="text-sky-300">内容主题匹配度 × 30%</span> +{' '}
              <span className="text-emerald-300">互动表现 × 20%</span> +{' '}
              <span className="text-amber-300">账号可靠性 × 10%</span>
            </p>
            <div className="p-3 rounded-lg karst-subpanel text-[12px] text-[#9EB6CE] space-y-1">
              <div>• 所有分项严格归一化至 0–100 分，基于真实标签与受众字段交集计算。</div>
              <div>
                • <strong>防编造规则：</strong>若目标客群无画像样本，或账号缺少受众/标签/粉丝/互动数据，系统显示「待评估」，绝不随意补充评分。
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#172F47] flex items-center justify-between text-[12px]">
            <span className="text-[#8FA8C2]">当前目标客群：{targetSegment}</span>
            <span className="font-mono-tabular text-teal-300">
              匹配画像 {scopedVisitors.length} 份 · 可评分达人{' '}
              {scoredLeaderboard.filter((s) => s.evaluable).length}/{scoredLeaderboard.length}
            </span>
          </div>
        </div>
      </div>

      {/* 五、创作者推荐排行榜 */}
      <div className="p-5 rounded-xl karst-panel space-y-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
            创作者精准推荐排行榜（目标客群：{targetSegment}）
          </h3>
          <p className="text-[12px] text-[#7D95AE] mt-0.5">
            展示账号名称、0–100匹配分数（或待评估）、四维分项得分、推荐理由及适合推广内容
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#1A334D]">
          <table className="w-full text-left text-[12.5px]">
            <thead className="bg-[#081728] text-[#8FA8C2] border-b border-[#1A334D]">
              <tr>
                <th className="px-3.5 py-2.5 font-medium w-14">排名</th>
                <th className="px-3.5 py-2.5 font-medium">账号名称 / 平台</th>
                <th className="px-3.5 py-2.5 font-medium">匹配分数 (40/30/20/10)</th>
                <th className="px-3.5 py-2.5 font-medium">推荐理由</th>
                <th className="px-3.5 py-2.5 font-medium">适合推广的内容</th>
                <th className="px-3.5 py-2.5 font-medium">目标客群</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132840]">
              {scoredLeaderboard.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#6D859F]">
                    当前筛选条件暂无自媒体创作者记录。
                  </td>
                </tr>
              ) : (
                scoredLeaderboard.map((item, idx) => (
                  <tr key={item.creator.id} className="hover:bg-white/[0.02] align-top">
                    <td className="px-3.5 py-3 font-mono-tabular text-teal-300 font-semibold">
                      #{idx + 1}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <div className="font-semibold text-[#F1F5F9]">
                        {item.creator.account_name}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#7D95AE] mt-0.5">
                        <span>{item.creator.platform}</span>
                        <span>· {item.contentCategory}</span>
                        <SourceLabel source={item.creator.data_type} />
                      </div>
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      {item.evaluable && item.matchScore !== null ? (
                        <div>
                          <div className="text-[16px] font-semibold font-mono-tabular text-teal-300">
                            {item.matchScore} <span className="text-[11px] text-[#7890AA]">/ 100</span>
                          </div>
                          <div className="text-[11px] font-mono-tabular text-[#8FA8C2] mt-0.5">
                            客{item.breakdown.audienceScore} · 题{item.breakdown.topicScore} · 互
                            {item.breakdown.engagementScore} · 信{item.breakdown.reliabilityScore}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <span className="text-[13px] font-semibold text-amber-300">待评估</span>
                          <div className="text-[11px] text-amber-200/80 max-w-[180px] whitespace-normal mt-0.5">
                            {item.pendingReason}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-3.5 py-3 text-[#CBD5E1] max-w-[260px] leading-relaxed">
                      {item.recommendationReason}
                    </td>
                    <td className="px-3.5 py-3 text-teal-100 max-w-[240px] leading-relaxed">
                      {item.suitableContent}
                    </td>
                    <td className="px-3.5 py-3 text-[#9EB6CE] whitespace-nowrap">
                      {item.targetSegmentLabel}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 七、创新功能：宣传内容与游客需求匹配分析（含严格转化率声明） */}
      <div className="p-5 rounded-xl karst-panel space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-sky-300" />
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              创新功能：宣传内容与游客真实需求匹配及偏差分析
            </h3>
          </div>
          <div className="px-3.5 py-2.5 rounded-lg bg-amber-950/35 border border-amber-500/40 text-amber-200 text-[12px] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>数据真实性与转化边界声明：</strong>
              当前系统仅包含游客画像兴趣偏好与自媒体达人内容标签，<strong>未接入实际曝光量、点击量、门票预约及核销数据</strong>。本分析仅用于识别宣传内容与游客兴趣是否对齐或存在内容偏差，<strong>不得声称能够计算实际营销转化率</strong>。
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Theme Alignment */}
          <div className="overflow-x-auto rounded-lg border border-[#1A334D]">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-[#081728] text-[#8FA8C2] border-b border-[#1A334D]">
                <tr>
                  <th className="px-3 py-2.5 font-medium">宣传核心主题</th>
                  <th className="px-3 py-2.5 font-medium">游客关注</th>
                  <th className="px-3 py-2.5 font-medium">达人覆盖</th>
                  <th className="px-3 py-2.5 font-medium">契合诊断</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#132840]">
                {contentAlignment.themes.map((t) => (
                  <tr key={t.topic} className="hover:bg-white/[0.02] align-top">
                    <td className="px-3 py-2.5 font-medium text-[#E2E8F0]">
                      <div>{t.topic}</div>
                      <div className="text-[11px] text-[#7D95AE] font-normal mt-0.5">
                        {t.explanation}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono-tabular text-sky-300 whitespace-nowrap">
                      {t.visitorDemandCount} 份
                    </td>
                    <td className="px-3 py-2.5 font-mono-tabular text-teal-300 whitespace-nowrap">
                      {t.creatorSupplyCount} 个
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          t.alignmentStatus === '高契合主题'
                            ? 'text-emerald-300'
                            : t.alignmentStatus === '宣传盲区/游客高需求'
                            ? 'text-amber-300'
                            : 'text-sky-300'
                        }`}
                      >
                        {t.alignmentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Channel Supply vs Visitor Channel */}
          <div className="overflow-x-auto rounded-lg border border-[#1A334D]">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-[#081728] text-[#8FA8C2] border-b border-[#1A334D]">
                <tr>
                  <th className="px-3 py-2.5 font-medium">传播/获知渠道</th>
                  <th className="px-3 py-2.5 font-medium">游客获知占比</th>
                  <th className="px-3 py-2.5 font-medium">入库达人数</th>
                  <th className="px-3 py-2.5 font-medium">渠道对齐提示</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#132840]">
                {contentAlignment.platformComparison.map((ch) => (
                  <tr key={ch.platform} className="hover:bg-white/[0.02]">
                    <td className="px-3 py-2.5 font-medium text-[#F1F5F9] whitespace-nowrap">
                      {ch.platform}
                    </td>
                    <td className="px-3 py-2.5 font-mono-tabular text-sky-300">
                      {ch.visitorSharePct}%
                    </td>
                    <td className="px-3 py-2.5 font-mono-tabular text-teal-300">
                      {ch.creatorCount} 个
                    </td>
                    <td className="px-3 py-2.5 text-[#9EB6CE]">{ch.gapNote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 二、自媒体账号管理表 (支持搜索、筛选、新增、编辑、删除) */}
      <div className="p-5 rounded-xl karst-panel space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              自媒体账号管理库（creator_profiles · 共 {filteredCreators.length} 个）
            </h3>
            <p className="text-[12px] text-[#7D95AE]">
              增删改操作实时同步至统一数据管理中心，并即时刷新上方匹配分数与 AI 方案输入
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#1A334D]">
          <table className="w-full text-left text-[12.5px]">
            <thead className="bg-[#081728] text-[#8FA8C2] border-b border-[#1A334D]">
              <tr>
                <th className="px-3 py-2.5 font-medium">账号名称</th>
                <th className="px-3 py-2.5 font-medium">平台</th>
                <th className="px-3 py-2.5 font-medium">粉丝量</th>
                <th className="px-3 py-2.5 font-medium">内容类别 / 标签</th>
                <th className="px-3 py-2.5 font-medium">平均点赞</th>
                <th className="px-3 py-2.5 font-medium">平均评论</th>
                <th className="px-3 py-2.5 font-medium">平均分享</th>
                <th className="px-3 py-2.5 font-medium">受众画像</th>
                <th className="px-3 py-2.5 font-medium">主页 / 口径</th>
                <th className="px-3 py-2.5 font-medium text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132840]">
              {filteredCreators.map((c) => {
                const cat = classifyCreatorCategory(c);
                const confirming = pendingDeleteId === c.id;
                return (
                  <tr key={c.id} className="hover:bg-white/[0.02] align-top">
                    <td className="px-3 py-3 font-medium text-[#F1F5F9] whitespace-nowrap">
                      <div>{c.account_name}</div>
                      <div className="text-[11px] font-mono-tabular text-teal-300/80">{c.id}</div>
                    </td>
                    <td className="px-3 py-3 text-[#CBD5E1] whitespace-nowrap">{c.platform}</td>
                    <td className="px-3 py-3 font-mono-tabular text-[#E2E8F0] whitespace-nowrap">
                      {Number(c.follower_count || 0).toLocaleString()}
                    </td>
                    <td className="px-3 py-3 max-w-[200px]">
                      <div className="text-teal-300 font-medium">{cat}</div>
                      <div className="text-[11px] text-[#7D95AE] mt-0.5">{c.content_tags}</div>
                    </td>
                    <td className="px-3 py-3 font-mono-tabular text-[#D6E4F0]">
                      {Number(c.average_likes || 0).toLocaleString()}
                    </td>
                    <td className="px-3 py-3 font-mono-tabular text-[#D6E4F0]">
                      {Number(c.average_comments || 0).toLocaleString()}
                    </td>
                    <td className="px-3 py-3 font-mono-tabular text-[#D6E4F0]">
                      {Number(c.average_shares || 0).toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-[#CBD5E1] max-w-[200px]">
                      {c.audience_profile}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap space-y-1">
                      <div>
                        {c.account_url ? (
                          <a
                            href={c.account_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-sky-300 hover:underline text-[12px]"
                          >
                            主页 <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-[#566E87]">-</span>
                        )}
                      </div>
                      <SourceLabel source={c.data_type} className="text-[11px] block" />
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      {confirming ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleConfirmDeleteCreator(c.id)}
                            className="px-2 py-1 rounded bg-rose-500/25 border border-rose-400/60 text-rose-200 text-[11px]"
                          >
                            确认删除
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="px-2 py-1 rounded bg-[#0E2035] text-[#9FB5CB] text-[11px]"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCreator(c as unknown as Record<string, unknown>);
                              setFormOpen(true);
                            }}
                            className="p-1.5 rounded bg-[#0C2136] hover:bg-[#13314E] border border-[#1E3B59] text-teal-300"
                            title="编辑账号"
                            aria-label={`编辑 ${c.id}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(c.id)}
                            className="p-1.5 rounded bg-[#0C2136] hover:bg-rose-950/70 border border-[#1E3B59] text-rose-300"
                            title="删除账号"
                            aria-label={`删除 ${c.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 六、AI 精准营销方案输出 */}
      {activePlan && (
        <div className="p-5 rounded-xl karst-panel-glow space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1A334D] pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-teal-300 text-[12px] font-medium">
                <Sparkles className="w-4 h-4" />
                <span>Gemini 精准营销方案 · {activePlan.id}</span>
                {activePlan.saved && (
                  <span className="text-emerald-300 flex items-center gap-1">
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    已存档
                  </span>
                )}
              </div>
              <h3 className="text-[17px] font-semibold text-[#F8FAFC]">{activePlan.title}</h3>
              <p className="text-[12px] text-[#8FA8C2] font-mono-tabular">
                目标客群：{activePlan.targetSegment} ｜ 达人 {activePlan.sampleStats.creatorCount} 个（可评分{' '}
                {activePlan.sampleStats.evaluableCreatorCount} 个）｜ 游客画像{' '}
                {activePlan.sampleStats.visitorProfileCount} 条
              </p>
            </div>

            <button
              type="button"
              onClick={handleSavePlan}
              className="px-3.5 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#04101A] font-semibold text-[12.5px] flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{activePlan.saved ? '更新已存方案' : '保存营销方案'}</span>
            </button>
          </div>

          {/* 推广主题 + 传播平台 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 p-4 rounded-lg karst-subpanel space-y-1.5">
              <div className="text-[12px] font-semibold text-teal-300">核心推广主题</div>
              <p className="text-[14px] font-medium text-[#F8FAFC]">{activePlan.campaignTheme}</p>
            </div>
            <div className="p-4 rounded-lg karst-subpanel space-y-1.5">
              <div className="text-[12px] font-semibold text-sky-300">优先传播平台组合</div>
              <p className="text-[13px] text-[#E2E8F0]">
                {activePlan.distributionPlatforms.join(' · ')}
              </p>
            </div>
          </div>

          {/* 推荐创作者及理由 */}
          <div className="space-y-2.5">
            <div className="text-[13.5px] font-semibold text-[#F8FAFC]">
              1–2. 推荐创作者与推荐理由
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {activePlan.recommendedCreators.map((rc) => (
                <div key={rc.creatorId} className="p-4 rounded-xl karst-subpanel space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F8FAFC]">{rc.accountName}</span>
                    <span className="font-mono-tabular text-[13px] text-teal-300 font-semibold">
                      {rc.matchScore !== null ? `${rc.matchScore}分` : '待评估'}
                    </span>
                  </div>
                  <div className="text-[11.5px] text-[#7D95AE] font-mono-tabular">
                    {rc.creatorId} · {rc.platform}
                  </div>
                  <p className="text-[12.5px] text-[#CBD5E1] leading-relaxed">
                    <strong>推荐理由：</strong>
                    {rc.recommendationReason}
                  </p>
                  <p className="text-[12px] text-teal-200 leading-relaxed">
                    <strong>切入角度：</strong>
                    {rc.promotedContentAngle}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 短视频选题、内容创意、评估指标 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-[12.5px]">
            <div className="p-4 rounded-lg karst-subpanel space-y-2">
              <div className="font-semibold text-teal-300 flex items-center gap-1.5">
                <Video className="w-4 h-4" />
                短视频选题建议
              </div>
              <ul className="space-y-1.5 text-[#E2E8F0]">
                {activePlan.shortVideoTopics.map((t, i) => (
                  <li key={i}>• {t}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-lg karst-subpanel space-y-2">
              <div className="font-semibold text-sky-300 flex items-center gap-1.5">
                <Compass className="w-4 h-4" />
                内容创意设计
              </div>
              <ul className="space-y-1.5 text-[#E2E8F0]">
                {activePlan.contentIdeas.map((t, i) => (
                  <li key={i}>• {t}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-lg karst-subpanel space-y-2">
              <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                效果评估指标（非实际转化率）
              </div>
              <ul className="space-y-1.5 text-[#E2E8F0]">
                {activePlan.evaluationMetrics.map((t, i) => (
                  <li key={i}>• {t}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-[12.5px]">
            <div className="p-4 rounded-lg karst-subpanel space-y-1">
              <div className="font-semibold text-sky-300">宣传内容与需求偏差分析</div>
              <p className="text-[#E2E8F0] leading-relaxed">
                {activePlan.contentAlignmentAnalysis}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-amber-950/30 border border-amber-500/35 space-y-1">
              <div className="font-semibold text-amber-300">真实性与转化口径声明</div>
              <p className="text-amber-100/90 leading-relaxed">
                {activePlan.uncertaintyAndTruthNotice}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Saved Marketing Plans History */}
      <div className="p-5 rounded-xl karst-panel space-y-3">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#F8FAFC]">
          <History className="w-4 h-4 text-sky-300" />
          <span>已保存的精准营销方案档案（{savedPlans.length} 份）</span>
        </div>

        {savedPlans.length === 0 ? (
          <div className="p-4 rounded-lg karst-subpanel text-[12.5px] text-[#6D859F]">
            暂无已保存营销方案；选择目标客群后点击右上角「AI 生成营销方案」，即可存档供后续复盘对照。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savedPlans.map((pl) => (
              <div
                key={pl.id}
                className="p-3.5 rounded-lg karst-subpanel flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => setActivePlan(pl)}
                  className="text-left min-w-0 flex-1"
                >
                  <div className="text-[11.5px] font-mono-tabular text-teal-300">
                    {pl.id} · {pl.createdAt}
                  </div>
                  <div className="text-[13.5px] font-medium text-[#F1F5F9] truncate mt-0.5 hover:text-teal-200">
                    {pl.title}
                  </div>
                  <div className="text-[11.5px] text-[#7D95AE] mt-0.5">
                    目标客群：{pl.targetSegment} · 推荐 {pl.recommendedCreators.length} 位创作者
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteMarketingPlan(pl.id);
                    if (activePlan?.id === pl.id) setActivePlan(null);
                  }}
                  className="p-1.5 rounded bg-[#0C2136] hover:bg-rose-950/60 text-rose-300 shrink-0"
                  title="删除方案"
                  aria-label={`删除方案 ${pl.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Unified Creator Add/Edit Modal */}
      <RecordFormModal
        table="creator_profiles"
        open={formOpen}
        initialRecord={editingCreator}
        onClose={() => {
          setFormOpen(false);
          setEditingCreator(null);
        }}
      />
    </div>
  );
};
