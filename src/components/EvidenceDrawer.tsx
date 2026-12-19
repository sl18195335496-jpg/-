import React from 'react';
import { ArrowRight, BookOpen, X } from 'lucide-react';
import { useWorkbench } from '../context/WorkbenchContext';
import { SourceLabel } from './SourceLabel';

export const EvidenceDrawer: React.FC = () => {
  const {
    db,
    inspectedEvidenceId,
    setInspectedEvidenceId,
    tasks,
    setActiveTab,
  } = useWorkbench();

  if (!inspectedEvidenceId || !db) return null;

  const evidence = db.evidence_records.find((e) => e.id === inspectedEvidenceId);
  const linkedTasks = tasks.filter((t) => t.evidenceIds.includes(inspectedEvidenceId));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs"
        onClick={() => setInspectedEvidenceId(null)}
      />
      <div className="relative z-10 w-full max-w-md h-full bg-[#071220] border-l border-[#1E3753] p-6 overflow-y-auto flex flex-col justify-between">
        <div className="space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-[#182D45]">
            <div className="flex items-center gap-2 text-teal-300 text-[13px] font-semibold">
              <BookOpen className="w-4 h-4" />
              <span>知识层原始证据溯源</span>
            </div>
            <button
              onClick={() => setInspectedEvidenceId(null)}
              className="p-1.5 rounded-lg text-[#8FA5BE] hover:text-white hover:bg-[#102237]"
              aria-label="关闭溯源面板"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!evidence ? (
            <div className="text-[13px] text-[#8FA5BE]">
              未在知识层中找到编号为 {inspectedEvidenceId} 的证据记录。
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-mono-tabular text-teal-300 font-semibold">
                  {evidence.id}
                </span>
                <SourceLabel source={evidence.dataOrigin} />
              </div>

              <div className="karst-subpanel rounded-xl p-4 space-y-2.5 text-[13px]">
                <div className="grid grid-cols-2 gap-2 text-[12px] text-[#8FA5BE]">
                  <div>日期：{evidence.date}</div>
                  <div>渠道：{evidence.channel}</div>
                  <div>区域：{evidence.zone}</div>
                  <div>分类：{evidence.category}</div>
                </div>
                <div className="pt-2 border-t border-[#16293E]">
                  <div className="text-[11px] text-[#7890AA] mb-1">原话摘要</div>
                  <p className="text-[#EDF2F7] leading-relaxed">{evidence.summary}</p>
                </div>
                <div className="text-[12px]">
                  情绪倾向：
                  <span
                    className={
                      evidence.sentiment === '负面'
                        ? 'text-amber-400 font-medium'
                        : evidence.sentiment === '正面'
                        ? 'text-teal-300 font-medium'
                        : 'text-[#94A8BF]'
                    }
                  >
                    {evidence.sentiment}
                  </span>
                </div>
              </div>

              <div>
                <div className="text-[12px] font-semibold text-[#CBD5E1] mb-2">
                  引用此证据的流程层任务（{linkedTasks.length}）
                </div>
                {linkedTasks.length === 0 ? (
                  <p className="text-[12px] text-[#7890AA]">
                    尚无流程层任务引用该证据，可前往知识层一键提炼或新建任务。
                  </p>
                ) : (
                  <div className="space-y-2">
                    {linkedTasks.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setInspectedEvidenceId(null);
                          setActiveTab('flow');
                        }}
                        className="w-full text-left karst-subpanel hover:border-teal-500/40 rounded-lg p-3 transition-colors"
                      >
                        <div className="flex items-center justify-between text-[11px] text-teal-300 font-mono-tabular">
                          <span>{t.id}</span>
                          <span>{t.status}</span>
                        </div>
                        <div className="text-[13px] text-[#EDF2F7] font-medium mt-1">
                          {t.title}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => {
            setInspectedEvidenceId(null);
            setActiveTab('knowledge');
          }}
          className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#10243A] hover:bg-[#16314E] border border-[#223F5E] text-[13px] text-teal-300 font-medium"
        >
          <span>前往 01 知识层完整台账</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
