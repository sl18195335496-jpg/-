import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useWorkbench } from '../context/WorkbenchContext';

export const RulesBanner: React.FC = () => {
  const { db, setActiveTab } = useWorkbench();
  if (!db?.rules) return null;

  return (
    <div className="karst-panel rounded-xl px-4 py-3 mb-5 overflow-hidden">
      <div className="h-[1px] -mx-4 -mt-3 mb-3 bg-gradient-to-r from-teal-400/70 via-sky-400/40 to-transparent" />
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 text-[12px] font-semibold text-teal-300">
          <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0" />
          <span>运行规则上墙 · 让工作台每周持续运转</span>
        </div>
        <button
          onClick={() => setActiveTab('rules')}
          className="text-[11px] text-[#8FA5BE] hover:text-teal-300 transition-colors"
        >
          修改规则与阈值 →
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[12px] text-[#9BB2CA]">
        <div className="karst-subpanel rounded-lg px-3 py-2">
          <span className="text-[#F1F5F9] font-medium">谁来维护：</span>
          <span>{db.rules.maintainerRule}</span>
        </div>
        <div className="karst-subpanel rounded-lg px-3 py-2">
          <span className="text-[#F1F5F9] font-medium">更新节奏：</span>
          <span>{db.rules.updateCadenceRule}</span>
        </div>
        <div className="karst-subpanel rounded-lg px-3 py-2">
          <span className="text-[#F1F5F9] font-medium">闭环标准：</span>
          <span>{db.rules.completionStandardRule}</span>
        </div>
      </div>
    </div>
  );
};
