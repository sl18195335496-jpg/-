import React from 'react';
import {
  BarChart3,
  BookOpen,
  BrainCircuit,
  ClipboardCheck,
  Compass,
  Database,
  GitPullRequest,
  Home,
  Megaphone,
  SlidersHorizontal,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { useWorkbench } from '../context/WorkbenchContext';
import type { NavTabId } from '../types/workbench';

interface NavItem {
  id: NavTabId;
  index: string;
  label: string;
  subLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    index: '00',
    label: '首页',
    subLabel: '运营驾驶舱总览',
    icon: Home,
  },
  {
    id: 'knowledge',
    index: '01',
    label: '知识层 · 证据库',
    subLabel: '8字段证据表 · 导入与AI提炼',
    icon: BookOpen,
  },
  {
    id: 'flow',
    index: '02',
    label: '流程层 · 任务流',
    subLabel: '8字段任务表 · 审核与派单',
    icon: GitPullRequest,
  },
  {
    id: 'judgment',
    index: '03',
    label: '判断层 · 复盘台',
    subLabel: '7字段周度表 · 信号与闭环',
    icon: BarChart3,
  },
  {
    id: 'rules',
    index: '04',
    label: '规则与系统配置',
    subLabel: '维护节奏 · 阈值与数据重置',
    icon: SlidersHorizontal,
  },
  {
    id: 'data-center',
    index: '05',
    label: '四类数据管理中心',
    subLabel: '四库导入 · 质检与维护',
    icon: Database,
  },
  {
    id: 'experience-diagnosis',
    index: '06',
    label: '游客体验诊断',
    subLabel: '舆情评价 · 痛点排序与AI诊断',
    icon: Stethoscope,
  },
  {
    id: 'demand-insight',
    index: '07',
    label: '游客需求洞察',
    subLabel: '客群细分 · 资源匹配与机会',
    icon: Users,
  },
  {
    id: 'marketing-decision',
    index: '08',
    label: '精准营销决策',
    subLabel: '达人评分 · 匹配与方案',
    icon: Megaphone,
  },
  {
    id: 'ai-decision-center',
    index: '09',
    label: 'AI综合决策',
    subLabel: '四维调度 · 报告与转任务',
    icon: BrainCircuit,
  },
  {
    id: 'task-tracking',
    index: '10',
    label: '运营任务追踪',
    subLabel: '五态看板 · 前后对比复盘',
    icon: ClipboardCheck,
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { db, activeTab, setActiveTab, filteredEvidence, tasks, judgments, excludeSimulated } =
    useWorkbench();

  const pendingReviewCount = tasks.filter((t) => t.status === '待审核').length;
  const fourDbTotal = db
    ? (db.public_opinion?.length || 0) +
      (db.visitor_reviews?.length || 0) +
      (db.visitor_profiles?.length || 0) +
      (db.creator_profiles?.length || 0)
    : 0;
  const experienceSampleCount = db
    ? (db.public_opinion?.length || 0) + (db.visitor_reviews?.length || 0)
    : 0;
  const profileCount = db?.visitor_profiles?.length || 0;
  const creatorCount = db?.creator_profiles?.length || 0;
  const decisionReportCount = db?.comprehensive_decision_reports?.length || 0;
  const trackedTaskCount = db?.tracked_operation_tasks?.length || 0;

  const getBadgeText = (id: NavTabId) => {
    if (id === 'knowledge') return `${filteredEvidence.length}条`;
    if (id === 'flow') return pendingReviewCount > 0 ? `${pendingReviewCount}待审` : `${tasks.length}项`;
    if (id === 'judgment') return `${judgments.length}周`;
    if (id === 'data-center') return `${fourDbTotal}条`;
    if (id === 'experience-diagnosis') return `${experienceSampleCount}条`;
    if (id === 'demand-insight') return `${profileCount}份`;
    if (id === 'marketing-decision') return `${creatorCount}个`;
    if (id === 'ai-decision-center') return `${decisionReportCount}份`;
    if (id === 'task-tracking') return `${trackedTaskCount}项`;
    return null;
  };

  const sidebarBody = (
    <aside className="flex flex-col h-full w-[260px] sidebar-container select-none">
      {/* Brand Title */}
      <div className="px-5 py-5 border-b border-[#182D45] flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(20,184,166,0.35)]">
            <Compass className="w-6 h-6 text-slate-950" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[14px] font-bold tracking-tight text-[#F8FAFC] truncate">
              梅山龙宫·智游运营
            </h1>
            <p className="text-[10.5px] text-teal-300 font-mono-tabular truncate mt-0.5">
              AI驱动的洞察与决策工作台
            </p>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1 text-[#8FA5BE] hover:text-white"
          aria-label="关闭菜单"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const countHint = getBadgeText(item.id);
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all duration-150 group ${
                active
                  ? 'bg-gradient-to-r from-teal-500/25 to-cyan-500/15 border border-teal-500/50 text-teal-200 shadow-[0_0_20px_rgba(20,184,166,0.15)]'
                  : 'text-[#9BB2CA] hover:bg-[#0E2036] hover:text-[#EDF2F7] border border-transparent'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-colors ${
                  active ? 'text-teal-300' : 'text-[#647B94] group-hover:text-teal-400'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[12.5px] font-medium whitespace-nowrap truncate ${active ? 'text-white font-semibold' : ''}`}>
                    {item.label}
                  </span>
                  {countHint && (
                    <span
                      className={`text-[10.5px] font-mono-tabular shrink-0 px-1.5 py-0.2 rounded ${
                        active
                          ? 'bg-teal-500/30 text-teal-200 border border-teal-400/40'
                          : 'bg-[#0B1E36] text-[#7890AA] border border-[#1C3654]'
                      }`}
                    >
                      {countHint}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Footer info */}
      <div className="p-4 border-t border-[#182D45] bg-[#030810]/70 space-y-1">
        <div className="text-[11px] font-medium text-teal-400 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
          <span>三层工作台架构在线</span>
        </div>
        <p className="text-[11px] text-[#7890AA] leading-relaxed">
          {excludeSimulated ? '已过滤模拟数据（纯真实口径）' : '包含演示模拟数据'}
        </p>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full shrink-0">{sidebarBody}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/75" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
};
