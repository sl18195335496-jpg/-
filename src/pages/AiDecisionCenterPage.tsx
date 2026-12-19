import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  BrainCircuit,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  History,
  Layers,
  ListChecks,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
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
import { SourceLabel } from '../components/SourceLabel';
import { useWorkbench } from '../context/WorkbenchContext';
import type {
  ComprehensiveDecisionReport,
  DataOriginType,
  DecisionActionItem,
  DecisionScenarioId,
  OperationTaskRecord,
  ScenicZone,
} from '../types/workbench';
import {
  buildFourDimensionalContext,
  formatDecisionReportMarkdown,
  QUICK_DECISION_QUESTIONS,
  SCENARIO_META,
  TABLE_DISPLAY_LABELS,
} from '../utils/comprehensiveDecision';

const DEPARTMENTS: OperationTaskRecord['department'][] = [
  '游船运营部',
  '安全设施部',
  '导览讲解组',
  '票务与客流部',
  '品牌营销部',
];

const SCENIC_ZONES: ScenicZone[] = [
  '洞口游客中心',
  '龙宫大厅',
  '地下河泛舟段',
  '哪吒出世景点',
  '碧水莲宫',
  '溶洞主步道',
  '景区全区',
];

interface InspectedFourRecord {
  id: string;
  tableLabel: string;
  title: string;
  meta: string;
  body: string;
  url?: string;
  dataType: DataOriginType;
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const AiDecisionCenterPage: React.FC = () => {
  const {
    db,
    timeRange,
    excludeSimulated,
    setExcludeSimulated,
    decisionAiLoading,
    runComprehensiveDecision,
    saveDecisionReport,
    deleteDecisionReport,
    convertDecisionActionsToTasks,
    setActiveTab,
    notify,
  } = useWorkbench();

  const [questionInput, setQuestionInput] = useState<string>(
    QUICK_DECISION_QUESTIONS[0].question
  );
  const [requestedScenario, setRequestedScenario] = useState<DecisionScenarioId>('auto');
  const [scenarioTab, setScenarioTab] = useState<Exclude<DecisionScenarioId, 'auto'>>('A');

  const [activeReport, setActiveReport] = useState<ComprehensiveDecisionReport | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState<ComprehensiveDecisionReport | null>(null);
  const [inspectedRecord, setInspectedRecord] = useState<InspectedFourRecord | null>(null);

  const liveContext = useMemo(() => {
    if (!db) return null;
    return buildFourDimensionalContext(db, {
      question: questionInput || QUICK_DECISION_QUESTIONS[0].question,
      requestedScenario,
      timeRange,
      excludeSimulated,
    });
  }, [db, questionInput, requestedScenario, timeRange, excludeSimulated]);

  const savedReports = useMemo(
    () => db?.comprehensive_decision_reports || [],
    [db?.comprehensive_decision_reports]
  );

  const findRecordDetails = (recordId: string): InspectedFourRecord | null => {
    if (!db) return null;
    const po = db.public_opinion.find((r) => r.id === recordId);
    if (po) {
      return {
        id: po.id,
        tableLabel: '舆情库 public_opinion',
        title: `${po.platform} · ${po.topic}（${po.sentiment}）`,
        meta: `发布时间：${po.publish_time} ｜ 点赞 ${po.likes} · 评论 ${po.comments} · 分享 ${po.shares}`,
        body: po.content,
        url: po.source_url,
        dataType: po.data_type,
      };
    }
    const vr = db.visitor_reviews.find((r) => r.id === recordId);
    if (vr) {
      return {
        id: vr.id,
        tableLabel: '游客评价库 visitor_reviews',
        title: `${vr.platform} · ${vr.experience_type} · ${vr.rating}星（${vr.sentiment}）`,
        meta: `评价时间：${vr.review_time} ｜ 问题标签：${vr.problem_tag}`,
        body: vr.review_content,
        url: vr.source_url,
        dataType: vr.data_type,
      };
    }
    const vp = db.visitor_profiles.find((r) => r.id === recordId);
    if (vp) {
      return {
        id: vp.id,
        tableLabel: '游客画像库 visitor_profiles',
        title: `${vp.origin_city} · ${vp.age_group} · ${vp.travel_companion}`,
        meta: `调研时间：${vp.survey_time} ｜ 出游方式：${vp.travel_type} ｜ 信息渠道：${vp.information_channel} ｜ 满意度：${vp.satisfaction}`,
        body: `旅游目的：${vp.travel_purpose}；兴趣标签：${vp.interest_tags}`,
        dataType: vp.data_type,
      };
    }
    const cp = db.creator_profiles.find((r) => r.id === recordId);
    if (cp) {
      return {
        id: cp.id,
        tableLabel: '自媒体画像库 creator_profiles',
        title: `${cp.account_name}（${cp.platform} · ${cp.creator_type}）`,
        meta: `粉丝 ${cp.follower_count.toLocaleString()} ｜ 均赞 ${cp.average_likes} · 均评 ${cp.average_comments} · 均分享 ${cp.average_shares}`,
        body: `内容标签：${cp.content_tags}；受众画像：${cp.audience_profile}`,
        url: cp.account_url,
        dataType: cp.data_type,
      };
    }
    return null;
  };

  const handleInspectId = (id: string) => {
    const rec = findRecordDetails(id);
    if (rec) {
      setInspectedRecord(rec);
    } else {
      notify(`未在当前四库中找到记录 ${id}`);
    }
  };

  const handleSelectQuickQuestion = (q: (typeof QUICK_DECISION_QUESTIONS)[number]) => {
    setQuestionInput(q.question);
    setRequestedScenario('auto');
    setScenarioTab(q.suggestedScenario);
  };

  const handleRunDecision = async () => {
    const targetQ = questionInput.trim();
    if (!targetQ) {
      notify('请输入景区管理决策问题或选择快捷问题');
      return;
    }
    const res = await runComprehensiveDecision({
      question: targetQ,
      requestedScenario,
      timeRange,
      excludeSimulated,
    });
    if (res) {
      setActiveReport(res);
      setIsEditing(false);
      setEditDraft(null);
      setScenarioTab(res.scenario);
    }
  };

  const handleStartEdit = () => {
    if (!activeReport) return;
    setEditDraft(structuredClone(activeReport));
    setIsEditing(true);
  };

  const handleApplyAndSaveEdit = async () => {
    if (!editDraft) return;
    const saved = await saveDecisionReport(editDraft);
    if (saved) {
      setActiveReport(saved);
      setIsEditing(false);
      setEditDraft(null);
    }
  };

  const handleSaveCurrentReport = async () => {
    const target = isEditing && editDraft ? editDraft : activeReport;
    if (!target) return;
    const saved = await saveDecisionReport(target);
    if (saved) {
      setActiveReport(saved);
      setIsEditing(false);
      setEditDraft(null);
    }
  };

  const handleConvertActions = async (actions: DecisionActionItem[]) => {
    const targetReport = isEditing && editDraft ? editDraft : activeReport;
    const unconverted = actions.filter((a) => !a.convertedTaskId);
    if (unconverted.length === 0) {
      notify('所选建议均已转为待审核运营任务');
      return;
    }
    const res = await convertDecisionActionsToTasks(
      targetReport?.saved ? targetReport.id : undefined,
      unconverted
    );
    if (res) {
      const mapping = new Map<string, string>();
      unconverted.forEach((act, idx) => {
        if (res.createdTasks[idx]) mapping.set(act.id, res.createdTasks[idx].id);
      });
      if (activeReport) {
        setActiveReport({
          ...activeReport,
          actionRecommendations: activeReport.actionRecommendations.map((a) =>
            mapping.has(a.id) ? { ...a, convertedTaskId: mapping.get(a.id) } : a
          ),
        });
      }
      if (editDraft) {
        setEditDraft({
          ...editDraft,
          actionRecommendations: editDraft.actionRecommendations.map((a) =>
            mapping.has(a.id) ? { ...a, convertedTaskId: mapping.get(a.id) } : a
          ),
        });
      }
    }
  };

  const displayedReport = isEditing && editDraft ? editDraft : activeReport;

  return (
    <div className="space-y-5">
      {/* Header & Truthfulness Anchor */}
      <div className="karst-panel rounded-xl p-5 border border-teal-500/30">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <BrainCircuit className="w-5 h-5 text-teal-300" />
              <h2 className="text-[18px] font-semibold text-[#F8FAFC]">
                09. 梅山龙宫 AI 综合决策中心
              </h2>
              <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-teal-500/15 text-teal-200 border border-teal-400/35">
                四维数据动态路由 · 10要素结构化输出
              </span>
            </div>
            <p className="text-[13px] text-[#8FA5BE] mt-1.5 leading-relaxed">
              智能识别景区管理问题并按需调用舆情、评价、游客画像、自媒体四库，程序计算确定性统计指标后再交由 Gemini 生成可追溯决策建议，所有任务草案仅以「待审核」状态送入流程层。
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
              <span>仅分析真实数据（排除模拟）</span>
            </label>
            <button
              onClick={() => setActiveTab('flow')}
              className="px-3 py-1.5 rounded-lg bg-[#0C2035] hover:bg-[#122D48] border border-teal-500/35 text-[12px] text-teal-200 flex items-center gap-1.5 transition-colors"
            >
              <span>前往 02.流程层审核任务</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Section 1: Smart Quick Questions + Custom Prompt + 6-Step Live Pipeline */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 karst-panel rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-300" />
              <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                智能管理提问与分析场景选择
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-[#7890AA]">路由模式：</span>
              <select
                value={requestedScenario}
                onChange={(e) => {
                  const val = e.target.value as DecisionScenarioId;
                  setRequestedScenario(val);
                  if (val !== 'auto') setScenarioTab(val);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#071322] border border-[#22405D] text-[12px] text-[#E2E8F0] outline-none focus:border-teal-400"
              >
                <option value="auto">智能识别问题并动态选表</option>
                <option value="A">强制场景A：舆情 + 评价</option>
                <option value="B">强制场景B：游客画像 + 评价</option>
                <option value="C">强制场景C：游客画像 + 自媒体</option>
                <option value="D">强制场景D：四类数据综合</option>
              </select>
            </div>
          </div>

          {/* 6 Preset Quick Questions */}
          <div>
            <div className="text-[12px] text-[#7E96B0] mb-2">
              高频景区运营决策快捷提问（点击填充问题并预览动态调表链路）：
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {QUICK_DECISION_QUESTIONS.map((q) => {
                const selected = questionInput.trim() === q.question;
                return (
                  <button
                    key={q.id}
                    onClick={() => handleSelectQuickQuestion(q)}
                    className={`text-left px-3 py-2.5 rounded-lg border transition-all ${
                      selected
                        ? 'bg-[#102E47] border-teal-400/60 text-[#CCFBF1]'
                        : 'bg-[#071423] border-[#1A334D] text-[#B8CAE0] hover:border-teal-500/40 hover:bg-[#0B1D31]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-[11px] font-mono-tabular text-teal-300">{q.id}</span>
                      <span className="text-[11px] text-[#7C95B0]">{q.tag}</span>
                    </div>
                    <div className="text-[12.5px] font-medium leading-snug">{q.question}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Question Input */}
          <div className="space-y-2">
            <label className="block text-[12px] text-[#7E96B0]">
              自定义管理问题（支持围绕梅山龙宫体验痛点、客群落差、内容推广与阶段计划自由提问）：
            </label>
            <textarea
              rows={2}
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="例如：结合近期游船排队吐槽与亲子画像偏好，下个月应先改什么、找谁推广？"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#050E1B] border border-[#22405D] text-[13px] text-[#F8FAFC] placeholder-[#58708A] outline-none focus:border-teal-400 resize-none"
            />
            <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
              <div className="text-[11.5px] text-[#7890AA]">
                当前时间口径：<span className="text-teal-300 font-mono-tabular">{timeRange}</span> ｜{' '}
                将动态调用：
                <span className="text-[#E2E8F0]">
                  {liveContext?.routing.selectedTables
                    .map((t) => TABLE_DISPLAY_LABELS[t].split(' ')[0])
                    .join(' + ')}
                </span>
              </div>
              <button
                onClick={handleRunDecision}
                disabled={decisionAiLoading}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 disabled:opacity-60 text-[#031018] font-semibold text-[13px] flex items-center gap-2 shadow-[0_0_20px_rgba(20,184,166,0.28)] transition-all"
              >
                {decisionAiLoading ? (
                  <>
                    <RotateCcw className="w-4 h-4 animate-spin" />
                    <span>正在执行六步检索与 Gemini 推演...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>生成 10 要素 AI 决策报告</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* 6-Step Live Pipeline Tracker */}
        <div className="xl:col-span-5 karst-panel rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-300" />
              <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                六步实时检索与决策分析链路
              </h3>
            </div>
            {liveContext && (
              <span className="text-[11px] font-mono-tabular text-teal-300">
                检索 {liveContext.totalRetrieved} 条
              </span>
            )}
          </div>

          <div className="space-y-2">
            {(liveContext?.pipelineTrace || []).map((step) => (
              <div
                key={step.stepNumber}
                className="karst-subpanel rounded-lg px-3 py-2 border border-[#1A334D]/80 flex items-start gap-2.5"
              >
                <span className="w-5 h-5 rounded-full bg-teal-500/15 border border-teal-400/40 text-teal-300 text-[11px] font-mono-tabular flex items-center justify-center shrink-0 mt-0.5">
                  {step.stepNumber}
                </span>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium text-[#E2E8F0]">{step.title}</div>
                  <div className="text-[11.5px] text-[#859DB7] leading-relaxed mt-0.5">
                    {step.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 2: 4-Dimensional Cross-Analysis Scenarios (A / B / C / D) */}
      <div className="karst-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              四维数据交叉分析工作台（程序确定性计算）
            </h3>
            <p className="text-[12px] text-[#7F98B2] mt-0.5">
              {SCENARIO_META[scenarioTab].desc}
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['A', 'B', 'C', 'D'] as const).map((sc) => (
              <button
                key={sc}
                onClick={() => setScenarioTab(sc)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
                  scenarioTab === sc
                    ? 'bg-[#12334F] text-teal-200 border-teal-400/55'
                    : 'bg-[#071322] text-[#8EA6C0] border-[#1A334D] hover:text-white'
                }`}
              >
                场景{sc}
              </button>
            ))}
          </div>
        </div>

        {/* Scenario A: public_opinion + visitor_reviews */}
        {liveContext && scenarioTab === 'A' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 karst-subpanel rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-medium text-[#E2E8F0]">
                  舆情 + 评价话题负向分布
                </span>
                <span className="text-[11px] font-mono-tabular text-[#7F98B2]">
                  舆情 {liveContext.crossAnalysis.scenarioA.opinionCount} · 评价{' '}
                  {liveContext.crossAnalysis.scenarioA.reviewCount}
                </span>
              </div>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={liveContext.crossAnalysis.scenarioA.topicBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#18314A" />
                    <XAxis dataKey="topic" tick={{ fill: '#8FA6BF', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#8FA6BF', fontSize: 11 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#071424',
                        borderColor: '#1E3F5D',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="负面" fill="#F43F5E" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="中性" fill="#F59E0B" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="正面" fill="#14B8A6" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 karst-subpanel rounded-lg p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#E2E8F0]">
                  集中反馈痛点交叉聚类排行（可点击单号追溯原文）
                </span>
                <span className="text-[11px] font-mono-tabular text-amber-300">
                  评价均分 {liveContext.crossAnalysis.scenarioA.avgReviewRating} 分
                </span>
              </div>
              {liveContext.crossAnalysis.scenarioA.painPoints.length === 0 ? (
                <div className="text-[12.5px] text-[#7890AA] py-8 text-center">
                  当前口径下暂无集中负向痛点记录。
                </div>
              ) : (
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {liveContext.crossAnalysis.scenarioA.painPoints.map((p, idx) => (
                    <div
                      key={p.issueName}
                      className="p-3 rounded-lg bg-[#06111E] border border-[#1B3550] flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-medium text-[#F8FAFC]">
                          #{idx + 1} {p.issueName}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-rose-300">
                          优先级分 {p.priorityScore} · 负面率 {p.negativeRate}%
                        </span>
                      </div>
                      <div className="text-[11.5px] text-[#8EA6C0] flex items-center gap-3 flex-wrap">
                        <span>
                          舆情 {p.opinionMentions} 条 / 评价 {p.reviewMentions} 条
                        </span>
                        <span>平台：{p.platforms.join('、')}</span>
                        <span className="flex items-center gap-1 flex-wrap">
                          依据：
                          {p.recordIds.map((id) => (
                            <button
                              key={id}
                              onClick={() => handleInspectId(id)}
                              className="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-200 hover:bg-teal-500/30 font-mono-tabular text-[11px]"
                            >
                              {id}
                            </button>
                          ))}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Scenario B: visitor_profiles + visitor_reviews */}
        {liveContext && scenarioTab === 'B' && (
          <div className="space-y-3">
            <div className="px-3.5 py-2.5 rounded-lg bg-[#1A1A0E] border border-amber-500/35 text-[12px] text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <span>{liveContext.crossAnalysis.scenarioB.linkageCaveat}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="border-b border-[#1A334D] text-[#7D96B0]">
                    <th className="py-2 pr-3 font-medium">客群名称</th>
                    <th className="py-2 px-3 font-medium">画像样本</th>
                    <th className="py-2 px-3 font-medium">问卷满意度</th>
                    <th className="py-2 px-3 font-medium">关联评价数</th>
                    <th className="py-2 px-3 font-medium">关联评价均分</th>
                    <th className="py-2 px-3 font-medium">常见体验问题标签</th>
                    <th className="py-2 pl-3 font-medium">可追溯记录</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#14283D]">
                  {liveContext.crossAnalysis.scenarioB.segmentExperienceMatrix.map((row) => (
                    <tr key={row.segment} className="hover:bg-[#0A192B]/60">
                      <td className="py-2.5 pr-3 font-medium text-[#F1F5F9]">{row.segment}</td>
                      <td className="py-2.5 px-3 font-mono-tabular text-[#CBD5E1]">
                        {row.profileCount} 份
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-teal-300">
                        {row.avgProfileSatisfaction} / 5
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-[#CBD5E1]">
                        {row.matchedReviewCount} 条（负向 {row.negativeReviewCount}）
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-amber-300">
                        {row.avgMatchedReviewRating !== null ? `${row.avgMatchedReviewRating} 星` : '暂无'}
                      </td>
                      <td className="py-2.5 px-3 text-[#9BB2CA]">
                        {row.topProblemTags.length > 0 ? row.topProblemTags.join('、') : '未见明显集中痛点'}
                      </td>
                      <td className="py-2.5 pl-3">
                        <div className="flex items-center gap-1 flex-wrap">
                          {[...row.profileIds.slice(0, 2), ...row.reviewIds.slice(0, 2)].map((id) => (
                            <button
                              key={id}
                              onClick={() => handleInspectId(id)}
                              className="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-200 hover:bg-teal-500/30 font-mono-tabular text-[11px]"
                            >
                              {id}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Scenario C: visitor_profiles + creator_profiles */}
        {liveContext && scenarioTab === 'C' && (
          <div className="space-y-3">
            <div className="px-3.5 py-2.5 rounded-lg bg-[#0D1E2E] border border-cyan-500/35 text-[12px] text-cyan-200 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
              <span>{liveContext.crossAnalysis.scenarioC.conversionCaveat}</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="karst-subpanel rounded-lg p-4 space-y-2">
                <div className="text-[13px] font-medium text-[#E2E8F0]">
                  各客群最匹配自媒体达人（0–100模型）
                </div>
                <div className="space-y-2">
                  {liveContext.crossAnalysis.scenarioC.segmentTopCreators.map((item) => (
                    <div
                      key={item.segment}
                      className="p-2.5 rounded-lg bg-[#06111E] border border-[#1B3550] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-[#F8FAFC]">
                          {item.segment}（{item.visitorCount}份画像）
                        </div>
                        <div className="text-[11.5px] text-[#8EA6C0] truncate mt-0.5">
                          推荐：{item.topAccountName} · {item.topPlatform}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[12px] font-mono-tabular text-teal-300">
                          {item.topMatchScore !== null ? `${item.topMatchScore}分` : '待评估'}
                        </span>
                        {item.topCreatorId && (
                          <button
                            onClick={() => handleInspectId(item.topCreatorId!)}
                            className="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-200 hover:bg-teal-500/30 font-mono-tabular text-[11px]"
                          >
                            {item.topCreatorId}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="karst-subpanel rounded-lg p-4 space-y-2">
                <div className="text-[13px] font-medium text-[#E2E8F0]">
                  推广主题与游客真实兴趣对齐偏差
                </div>
                <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                  {liveContext.crossAnalysis.scenarioC.contentAlignment.themes.map((t) => (
                    <div
                      key={t.topic}
                      className="p-2.5 rounded-lg bg-[#06111E] border border-[#1B3550]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-medium text-[#F1F5F9]">{t.topic}</span>
                        <span
                          className={`text-[11px] font-mono-tabular ${
                            t.alignmentStatus === '高契合主题'
                              ? 'text-teal-300'
                              : t.alignmentStatus === '宣传盲区/游客高需求'
                              ? 'text-amber-300'
                              : 'text-sky-300'
                          }`}
                        >
                          {t.alignmentStatus}
                        </span>
                      </div>
                      <div className="text-[11.5px] text-[#859DB7] mt-1">
                        游客需求 {t.visitorDemandCount} 次 vs 创作者覆盖 {t.creatorSupplyCount} 个 — {t.explanation}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Scenario D: All 4 tables synthesis */}
        {liveContext && scenarioTab === 'D' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="karst-subpanel rounded-lg p-3.5 border border-[#1B3550]">
              <div className="text-[11.5px] text-[#7890AA]">四库在口径样本总量</div>
              <div className="text-[20px] font-semibold font-mono-tabular text-teal-300 mt-1">
                {liveContext.tableCounts.public_opinion +
                  liveContext.tableCounts.visitor_reviews +
                  liveContext.tableCounts.visitor_profiles +
                  liveContext.tableCounts.creator_profiles}{' '}
                条
              </div>
              <div className="text-[11px] text-[#8BA3BD] mt-1">
                含模拟数据 {liveContext.totalSimulated} 条
              </div>
            </div>
            <div className="karst-subpanel rounded-lg p-3.5 border border-[#1B3550]">
              <div className="text-[11.5px] text-[#7890AA]">头号体验整改优先项</div>
              <div className="text-[13px] font-semibold text-[#F8FAFC] mt-1 truncate">
                {liveContext.crossAnalysis.scenarioA.painPoints[0]?.issueName || '暂无明显痛点'}
              </div>
              <div className="text-[11px] text-rose-300 mt-1 font-mono-tabular">
                优先级 {liveContext.crossAnalysis.scenarioA.painPoints[0]?.priorityScore ?? 0} 分
              </div>
            </div>
            <div className="karst-subpanel rounded-lg p-3.5 border border-[#1B3550]">
              <div className="text-[11.5px] text-[#7890AA]">重点关切客群</div>
              <div className="text-[13px] font-semibold text-[#F8FAFC] mt-1 truncate">
                {liveContext.crossAnalysis.scenarioB.segmentExperienceMatrix[0]?.segment || '全部客群'}
              </div>
              <div className="text-[11px] text-amber-300 mt-1 font-mono-tabular">
                问卷满意度{' '}
                {liveContext.crossAnalysis.scenarioB.segmentExperienceMatrix[0]
                  ?.avgProfileSatisfaction ?? '-'}
                /5
              </div>
            </div>
            <div className="karst-subpanel rounded-lg p-3.5 border border-[#1B3550]">
              <div className="text-[11.5px] text-[#7890AA]">可评估首选达人</div>
              <div className="text-[13px] font-semibold text-[#F8FAFC] mt-1 truncate">
                {liveContext.crossAnalysis.scenarioC.topCreators.find((c) => c.evaluable)
                  ?.accountName || '待评估'}
              </div>
              <div className="text-[11px] text-cyan-300 mt-1 font-mono-tabular">
                匹配分{' '}
                {liveContext.crossAnalysis.scenarioC.topCreators.find((c) => c.evaluable)
                  ?.matchScore ?? '待评估'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Section 3: 10-Part AI Decision Report Viewer & Editor + Task Conversion */}
      {displayedReport && (
        <div className="karst-panel rounded-xl p-5 space-y-5 border border-teal-400/40 shadow-[0_0_28px_rgba(20,184,166,0.1)]">
          {/* Report Top Actions Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-4 border-b border-[#19324B]">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-teal-500/15 text-teal-200 border border-teal-400/35">
                  {displayedReport.id}
                </span>
                <span className="text-[11px] text-cyan-300">{displayedReport.scenarioLabel}</span>
                {displayedReport.saved && (
                  <span className="text-[11px] text-emerald-300 flex items-center gap-1">
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    已存档
                  </span>
                )}
              </div>
              {isEditing && editDraft ? (
                <input
                  value={editDraft.title}
                  onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#050E1B] border border-teal-400/50 text-[16px] font-semibold text-white outline-none"
                />
              ) : (
                <h3 className="text-[17px] font-semibold text-[#F8FAFC]">
                  {displayedReport.title}
                </h3>
              )}
              <div className="text-[11.5px] text-[#7D96B0]">
                生成时间：{displayedReport.createdAt}
                {displayedReport.updatedAt ? ` ｜ 修订时间：${displayedReport.updatedAt}` : ''} ｜ 调用表：
                {displayedReport.selectedTables
                  .map((t) => TABLE_DISPLAY_LABELS[t].split(' ')[0])
                  .join('、')}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              {!isEditing ? (
                <button
                  onClick={handleStartEdit}
                  className="px-3 py-1.5 rounded-lg bg-[#0A1D31] hover:bg-[#112A45] border border-[#244769] text-[12px] text-[#DCE7F5] flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5 text-cyan-300" />
                  <span>编辑报告</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={handleApplyAndSaveEdit}
                    className="px-3 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/50 text-[12px] text-teal-200 flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>保存修订</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setEditDraft(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0A1D31] border border-[#244769] text-[12px] text-[#9BB2CA]"
                  >
                    取消编辑
                  </button>
                </>
              )}

              <button
                onClick={handleSaveCurrentReport}
                className="px-3 py-1.5 rounded-lg bg-[#0B2338] hover:bg-[#10304C] border border-teal-500/45 text-[12px] text-teal-200 flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{displayedReport.saved ? '更新存档' : '保存报告'}</span>
              </button>

              <button
                onClick={() =>
                  triggerFileDownload(
                    `${displayedReport.id}_梅山龙宫决策报告.md`,
                    formatDecisionReportMarkdown(displayedReport),
                    'text/markdown;charset=utf-8'
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-[#0A1D31] hover:bg-[#112A45] border border-[#244769] text-[12px] text-[#DCE7F5] flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-teal-300" />
                <span>导出 Markdown</span>
              </button>

              <button
                onClick={() =>
                  triggerFileDownload(
                    `${displayedReport.id}_梅山龙宫决策报告.json`,
                    JSON.stringify(displayedReport, null, 2),
                    'application/json;charset=utf-8'
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-[#0A1D31] hover:bg-[#112A45] border border-[#244769] text-[12px] text-[#DCE7F5] flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-cyan-300" />
                <span>导出 JSON</span>
              </button>
            </div>
          </div>

          {/* 1-3: Decision Question, Current Situation, Data Basis */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="karst-subpanel rounded-lg p-4 space-y-1.5">
              <div className="text-[12px] font-semibold text-teal-300">1. 决策问题</div>
              {isEditing && editDraft ? (
                <textarea
                  rows={3}
                  value={editDraft.decisionQuestion}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, decisionQuestion: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-[#050E1B] border border-[#244769] text-[12.5px] text-white outline-none"
                />
              ) : (
                <p className="text-[13px] text-[#E2E8F0] leading-relaxed">
                  {displayedReport.decisionQuestion}
                </p>
              )}
            </div>

            <div className="karst-subpanel rounded-lg p-4 space-y-1.5">
              <div className="text-[12px] font-semibold text-teal-300">2. 当前情况</div>
              {isEditing && editDraft ? (
                <textarea
                  rows={3}
                  value={editDraft.currentSituation}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, currentSituation: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-[#050E1B] border border-[#244769] text-[12.5px] text-white outline-none"
                />
              ) : (
                <p className="text-[13px] text-[#CBD5E1] leading-relaxed">
                  {displayedReport.currentSituation}
                </p>
              )}
            </div>

            <div className="karst-subpanel rounded-lg p-4 space-y-2">
              <div className="text-[12px] font-semibold text-teal-300">3. 数据依据与可追溯记录</div>
              <p className="text-[12.5px] text-[#CBD5E1] leading-relaxed">
                {displayedReport.dataBasis.summary}
              </p>
              <div className="text-[11px] font-mono-tabular text-[#89A2BC]">
                舆情 {displayedReport.dataBasis.retrievedCounts.public_opinion} ｜ 评价{' '}
                {displayedReport.dataBasis.retrievedCounts.visitor_reviews} ｜ 画像{' '}
                {displayedReport.dataBasis.retrievedCounts.visitor_profiles} ｜ 达人{' '}
                {displayedReport.dataBasis.retrievedCounts.creator_profiles}
              </div>
              <div className="flex items-center gap-1 flex-wrap pt-0.5">
                {displayedReport.dataBasis.traceableRecordIds.map((id) => (
                  <button
                    key={id}
                    onClick={() => handleInspectId(id)}
                    className="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-200 hover:bg-teal-500/30 font-mono-tabular text-[11px]"
                  >
                    {id}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4-5: Core Findings (Correlation vs Causation) + Cause Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 karst-subpanel rounded-lg p-4 space-y-2.5">
              <div className="text-[12.5px] font-semibold text-teal-300">
                4. 核心发现（明确区分相关关系与待核查因果）
              </div>
              <div className="space-y-2">
                {displayedReport.coreFindings.map((cf, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-[#06111E] border border-[#1B3550] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded border ${
                          cf.relationType === '相关关系'
                            ? 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35'
                            : 'bg-amber-500/15 text-amber-200 border-amber-400/35'
                        }`}
                      >
                        {cf.relationType}
                      </span>
                      <div className="flex items-center gap-1 flex-wrap">
                        {cf.evidenceRecordIds.map((id) => (
                          <button
                            key={id}
                            onClick={() => handleInspectId(id)}
                            className="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-200 hover:bg-teal-500/30 font-mono-tabular text-[11px]"
                          >
                            {id}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-[12.5px] text-[#E2E8F0] leading-relaxed">{cf.finding}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 karst-subpanel rounded-lg p-4 space-y-2">
              <div className="text-[12.5px] font-semibold text-teal-300">5. 原因分析</div>
              {isEditing && editDraft ? (
                <textarea
                  rows={7}
                  value={editDraft.causeAnalysis}
                  onChange={(e) => setEditDraft({ ...editDraft, causeAnalysis: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-[#050E1B] border border-[#244769] text-[12.5px] text-white outline-none"
                />
              ) : (
                <p className="text-[13px] text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                  {displayedReport.causeAnalysis}
                </p>
              )}
            </div>
          </div>

          {/* 6: Specific Action Recommendations + Convert to Pending-Review Tasks */}
          <div className="space-y-3">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <div>
                <div className="text-[13px] font-semibold text-teal-300 flex items-center gap-2">
                  <ListChecks className="w-4 h-4" />
                  <span>6. 具体行动建议（支持一键转为流程层「待审核」运营任务）</span>
                </div>
                <p className="text-[11.5px] text-amber-300/90 mt-0.5">
                  权限边界声明：AI 建议仅允许转为「待审核」任务草案，不可直接发布正式管理命令，须由景区主管在「02. 流程层·任务流」签发。
                </p>
              </div>
              <button
                onClick={() => handleConvertActions(displayedReport.actionRecommendations)}
                className="px-3.5 py-2 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/55 text-[12.5px] font-medium text-teal-100 flex items-center gap-1.5 shrink-0"
              >
                <ClipboardCheck className="w-4 h-4 text-teal-300" />
                <span>全部转为「待审核」运营任务</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {displayedReport.actionRecommendations.map((act, idx) => (
                <div
                  key={act.id}
                  className="karst-subpanel rounded-lg p-4 border border-[#1E3A56] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-mono-tabular px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-200 border border-rose-400/35">
                        {act.priority}
                      </span>
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#0C2035] text-cyan-200 border border-cyan-500/30">
                        {act.department}
                      </span>
                      <span className="text-[11px] text-[#8EA6C0]">{act.scenicZone}</span>
                    </div>

                    {act.convertedTaskId ? (
                      <span className="text-[11px] font-mono-tabular text-emerald-300 flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        已转 {act.convertedTaskId}（待审核）
                      </span>
                    ) : (
                      <button
                        onClick={() => handleConvertActions([act])}
                        className="px-2.5 py-1 rounded bg-teal-500/15 hover:bg-teal-500/30 border border-teal-400/40 text-[11.5px] text-teal-200 shrink-0"
                      >
                        转为运营任务
                      </button>
                    )}
                  </div>

                  {isEditing && editDraft ? (
                    <div className="space-y-2">
                      <input
                        value={act.title}
                        onChange={(e) => {
                          const next = [...editDraft.actionRecommendations];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setEditDraft({ ...editDraft, actionRecommendations: next });
                        }}
                        className="w-full px-2.5 py-1 rounded bg-[#050E1B] border border-[#244769] text-[13px] font-medium text-white"
                      />
                      <textarea
                        rows={2}
                        value={act.description}
                        onChange={(e) => {
                          const next = [...editDraft.actionRecommendations];
                          next[idx] = { ...next[idx], description: e.target.value };
                          setEditDraft({ ...editDraft, actionRecommendations: next });
                        }}
                        className="w-full px-2.5 py-1 rounded bg-[#050E1B] border border-[#244769] text-[12px] text-[#CBD5E1]"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <select
                          value={act.priority}
                          onChange={(e) => {
                            const next = [...editDraft.actionRecommendations];
                            next[idx] = {
                              ...next[idx],
                              priority: e.target.value as DecisionActionItem['priority'],
                            };
                            setEditDraft({ ...editDraft, actionRecommendations: next });
                          }}
                          className="px-2 py-1 rounded bg-[#050E1B] border border-[#244769] text-[11.5px] text-white"
                        >
                          <option value="P0-紧急">P0-紧急</option>
                          <option value="P1-高">P1-高</option>
                          <option value="P2-常规">P2-常规</option>
                        </select>
                        <select
                          value={act.department}
                          onChange={(e) => {
                            const next = [...editDraft.actionRecommendations];
                            next[idx] = {
                              ...next[idx],
                              department: e.target.value as OperationTaskRecord['department'],
                            };
                            setEditDraft({ ...editDraft, actionRecommendations: next });
                          }}
                          className="px-2 py-1 rounded bg-[#050E1B] border border-[#244769] text-[11.5px] text-white"
                        >
                          {DEPARTMENTS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                        <select
                          value={act.scenicZone}
                          onChange={(e) => {
                            const next = [...editDraft.actionRecommendations];
                            next[idx] = {
                              ...next[idx],
                              scenicZone: e.target.value as ScenicZone,
                            };
                            setEditDraft({ ...editDraft, actionRecommendations: next });
                          }}
                          className="px-2 py-1 rounded bg-[#050E1B] border border-[#244769] text-[11.5px] text-white"
                        >
                          {SCENIC_ZONES.map((z) => (
                            <option key={z} value={z}>
                              {z}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        value={act.implementationCycle}
                        onChange={(e) => {
                          const next = [...editDraft.actionRecommendations];
                          next[idx] = { ...next[idx], implementationCycle: e.target.value };
                          setEditDraft({ ...editDraft, actionRecommendations: next });
                        }}
                        placeholder="实施周期"
                        className="w-full px-2.5 py-1 rounded bg-[#050E1B] border border-[#244769] text-[12px] text-white"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="text-[13.5px] font-semibold text-[#F8FAFC]">
                        {idx + 1}. {act.title}
                      </div>
                      <p className="text-[12.5px] text-[#CBD5E1] leading-relaxed">
                        {act.description}
                      </p>
                    </>
                  )}

                  <div className="text-[11.5px] text-[#8EA6C0] space-y-1 pt-1 border-t border-[#172E46]">
                    <div>
                      <span className="text-[#6F87A1]">实施周期：</span>
                      <span className="text-[#E2E8F0]">{act.implementationCycle}</span>
                    </div>
                    <div>
                      <span className="text-[#6F87A1]">效果评估指标：</span>
                      <span>{act.evaluationMetrics.join('；') || '待配置'}</span>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[#6F87A1]">追溯证据：</span>
                      {act.evidenceRecordIds.length > 0 ? (
                        act.evidenceRecordIds.map((id) => (
                          <button
                            key={id}
                            onClick={() => handleInspectId(id)}
                            className="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-200 hover:bg-teal-500/30 font-mono-tabular text-[11px]"
                          >
                            {id}
                          </button>
                        ))
                      ) : (
                        <span>汇总统计推断</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 7-10: Overall Priority, Responsible Departments, Implementation Cycle, Evaluation Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="karst-subpanel rounded-lg p-3.5 space-y-1">
              <div className="text-[12px] font-semibold text-teal-300">7. 优先级统筹</div>
              {isEditing && editDraft ? (
                <textarea
                  rows={2}
                  value={editDraft.overallPriority}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, overallPriority: e.target.value })
                  }
                  className="w-full px-2 py-1 rounded bg-[#050E1B] border border-[#244769] text-[12px] text-white"
                />
              ) : (
                <p className="text-[12.5px] text-[#CBD5E1] leading-relaxed">
                  {displayedReport.overallPriority}
                </p>
              )}
            </div>

            <div className="karst-subpanel rounded-lg p-3.5 space-y-1">
              <div className="text-[12px] font-semibold text-teal-300">8. 责任部门</div>
              <div className="text-[12.5px] text-[#E2E8F0] leading-relaxed">
                {displayedReport.responsibleDepartments.join('、')}
              </div>
            </div>

            <div className="karst-subpanel rounded-lg p-3.5 space-y-1">
              <div className="text-[12px] font-semibold text-teal-300">9. 实施周期</div>
              {isEditing && editDraft ? (
                <textarea
                  rows={2}
                  value={editDraft.implementationCycle}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, implementationCycle: e.target.value })
                  }
                  className="w-full px-2 py-1 rounded bg-[#050E1B] border border-[#244769] text-[12px] text-white"
                />
              ) : (
                <p className="text-[12.5px] text-[#CBD5E1] leading-relaxed">
                  {displayedReport.implementationCycle}
                </p>
              )}
            </div>

            <div className="karst-subpanel rounded-lg p-3.5 space-y-1">
              <div className="text-[12px] font-semibold text-teal-300">10. 效果评估指标</div>
              <ul className="text-[12px] text-[#CBD5E1] space-y-1 list-disc list-inside">
                {displayedReport.evaluationMetrics.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Sample Limitations & Truthfulness Notice */}
          <div className="px-4 py-3 rounded-lg bg-[#1A160B] border border-amber-500/35 text-[12px] text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">样本局限性与真实性声明：</span>
              <span>{displayedReport.sampleLimitationNotice}</span>
            </div>
          </div>
        </div>
      )}

      {/* Section 4: History Decision Reports Archive */}
      <div className="karst-panel rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-teal-300" />
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              历史综合决策报告存档（{savedReports.length} 份）
            </h3>
          </div>
          <span className="text-[11.5px] text-[#7890AA]">
            支持随时调阅、二次编辑、导出 Markdown/JSON 或转为待审核任务
          </span>
        </div>

        {savedReports.length === 0 ? (
          <div className="karst-subpanel rounded-lg p-6 text-center text-[12.5px] text-[#7890AA]">
            暂无已保存的历史决策报告。在上方输入问题并点击「生成 10 要素 AI 决策报告」后即可保存留档。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedReports.map((rep) => (
              <div
                key={rep.id}
                className={`karst-subpanel rounded-lg p-3.5 border transition-colors ${
                  activeReport?.id === rep.id
                    ? 'border-teal-400/55 bg-[#0D243A]'
                    : 'border-[#1B3550] hover:border-teal-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] font-mono-tabular text-teal-300">{rep.id}</span>
                  <span className="text-[11px] text-[#7C95B0]">{rep.createdAt}</span>
                </div>
                <div className="text-[13px] font-medium text-[#F1F5F9] line-clamp-1">
                  {rep.title}
                </div>
                <div className="text-[11.5px] text-[#8EA6C0] line-clamp-2 mt-1">
                  {rep.decisionQuestion}
                </div>
                <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-[#172E46]">
                  <button
                    onClick={() => {
                      setActiveReport(rep);
                      setIsEditing(false);
                      setEditDraft(null);
                      setScenarioTab(rep.scenario);
                    }}
                    className="text-[12px] text-teal-300 hover:text-teal-200 font-medium"
                  >
                    调阅查看
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        triggerFileDownload(
                          `${rep.id}_梅山龙宫决策报告.md`,
                          formatDecisionReportMarkdown(rep),
                          'text/markdown;charset=utf-8'
                        )
                      }
                      className="text-[11.5px] text-[#9BB2CA] hover:text-white"
                      title="导出 Markdown"
                    >
                      导出
                    </button>
                    <button
                      onClick={() => {
                        deleteDecisionReport(rep.id);
                        if (activeReport?.id === rep.id) {
                          setActiveReport(null);
                          setIsEditing(false);
                          setEditDraft(null);
                        }
                      }}
                      className="p-1 text-rose-300/80 hover:text-rose-200"
                      title="删除历史报告"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Traceability Record Inspector Modal */}
      {inspectedRecord && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg karst-panel rounded-xl border border-teal-400/50 p-5 space-y-3 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-mono-tabular px-2 py-0.5 rounded bg-teal-500/15 text-teal-200 border border-teal-400/40">
                    {inspectedRecord.id}
                  </span>
                  <SourceLabel source={inspectedRecord.dataType} />
                </div>
                <div className="text-[11.5px] text-[#7D96B0] mt-1">
                  数据表：{inspectedRecord.tableLabel}
                </div>
              </div>
              <button
                onClick={() => setInspectedRecord(null)}
                className="p-1 text-slate-400 hover:text-white"
                aria-label="关闭溯源详情"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="karst-subpanel rounded-lg p-3.5 space-y-2 border border-[#1B3550]">
              <div className="text-[13.5px] font-semibold text-[#F8FAFC]">
                {inspectedRecord.title}
              </div>
              <div className="text-[11.5px] text-[#8EA6C0]">{inspectedRecord.meta}</div>
              <p className="text-[13px] text-[#E2E8F0] leading-relaxed pt-1 border-t border-[#162C42]">
                {inspectedRecord.body}
              </p>
              {inspectedRecord.url && (
                <div className="text-[11.5px] text-cyan-300 flex items-center gap-1 break-all">
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>{inspectedRecord.url}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
