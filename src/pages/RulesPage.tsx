import React, { useEffect, useState } from 'react';
import { RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { useWorkbench } from '../context/WorkbenchContext';

export const RulesPage: React.FC = () => {
  const { db, saveRules, resetDatabase } = useWorkbench();

  const [targetUserRole, setTargetUserRole] = useState('');
  const [weeklyRoutine, setWeeklyRoutine] = useState('');
  const [maintainerRule, setMaintainerRule] = useState('');
  const [updateCadenceRule, setUpdateCadenceRule] = useState('');
  const [completionStandardRule, setCompletionStandardRule] = useState('');
  const [queueThreshold, setQueueThreshold] = useState(2);
  const [negRateThreshold, setNegRateThreshold] = useState(15);
  const [otaTargetScore, setOtaTargetScore] = useState(4.3);
  const [excludeSimDefault, setExcludeSimDefault] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (db?.rules) {
      setTargetUserRole(db.rules.targetUserRole);
      setWeeklyRoutine(db.rules.weeklyRoutine);
      setMaintainerRule(db.rules.maintainerRule);
      setUpdateCadenceRule(db.rules.updateCadenceRule);
      setCompletionStandardRule(db.rules.completionStandardRule);
      setQueueThreshold(db.rules.queueThreshold);
      setNegRateThreshold(db.rules.negRateThreshold);
      setOtaTargetScore(db.rules.otaTargetScore);
      setExcludeSimDefault(db.rules.excludeSimulatedByDefault);
    }
  }, [db]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveRules({
      targetUserRole,
      weeklyRoutine,
      maintainerRule,
      updateCadenceRule,
      completionStandardRule,
      queueThreshold: Number(queueThreshold) || 2,
      negRateThreshold: Number(negRateThreshold) || 15,
      otaTargetScore: Number(otaTargetScore) || 4.3,
      excludeSimulatedByDefault: excludeSimDefault,
    });
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div className="karst-panel rounded-xl p-5">
        <div className="text-[12px] text-teal-300 font-medium">
          04 规则与系统配置 · 让工作台每周持续运转
        </div>
        <h2 className="text-[19px] font-semibold text-[#EDF2F7] mt-1">
          场景定义、维护规则与核心信号阈值
        </h2>
        <p className="text-[13px] text-[#8FA5BE] mt-1">
          这里修改的“谁维护、多久更新、什么算完成”会直接同步展示在工作台顶部规则条上。
        </p>
      </div>

      <form onSubmit={handleSave} className="karst-panel rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] text-[#8FA5BE] mb-1.5">服务对象（为谁做）</label>
            <input
              type="text"
              value={targetUserRole}
              onChange={(e) => setTargetUserRole(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[13px] text-[#EDF2F7]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#8FA5BE] mb-1.5">每周重复事项</label>
            <input
              type="text"
              value={weeklyRoutine}
              onChange={(e) => setWeeklyRoutine(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[13px] text-[#EDF2F7]"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#152940]">
          <div>
            <label className="block text-[12px] text-[#8FA5BE] mb-1">规则 1：谁来维护</label>
            <input
              type="text"
              value={maintainerRule}
              onChange={(e) => setMaintainerRule(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#8FA5BE] mb-1">规则 2：多久更新一次</label>
            <input
              type="text"
              value={updateCadenceRule}
              onChange={(e) => setUpdateCadenceRule(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#8FA5BE] mb-1">规则 3：什么算完成（闭环标准）</label>
            <input
              type="text"
              value={completionStandardRule}
              onChange={(e) => setCompletionStandardRule(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#152940]">
          <div>
            <label className="block text-[12px] text-[#8FA5BE] mb-1">信号1警戒：排队异常(条)</label>
            <input
              type="number"
              value={queueThreshold}
              onChange={(e) => setQueueThreshold(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[13px] font-mono-tabular text-[#EDF2F7]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#8FA5BE] mb-1">信号2达标：负评占比(%)</label>
            <input
              type="number"
              value={negRateThreshold}
              onChange={(e) => setNegRateThreshold(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[13px] font-mono-tabular text-[#EDF2F7]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#8FA5BE] mb-1">信号3目标：OTA均分</label>
            <input
              type="number"
              step="0.1"
              value={otaTargetScore}
              onChange={(e) => setOtaTargetScore(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[13px] font-mono-tabular text-[#EDF2F7]"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 pt-2 cursor-pointer text-[13px] text-[#CBD5E1]">
          <input
            type="checkbox"
            checked={excludeSimDefault}
            onChange={(e) => setExcludeSimDefault(e.target.checked)}
            className="accent-teal-500"
          />
          <span>默认排除“模拟数据（演示）”仅看真实/问卷/报告样本</span>
        </label>

        <div className="pt-3 border-t border-[#152940] flex items-center justify-between">
          <div className="flex items-center gap-2 text-[12px] text-[#7890AA]">
            <ShieldCheck className="w-4 h-4 text-teal-400" />
            <span>AI 引擎密钥托管于服务端</span>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-[13px]"
          >
            <Save className="w-4 h-4" />
            <span>保存并同步至工作台</span>
          </button>
        </div>
      </form>

      <div className="karst-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-[14px] font-semibold text-[#EDF2F7]">重置三表演示数据</h3>
          <p className="text-[12px] text-[#7890AA] mt-0.5">
            一键恢复 12 条初始证据、4 项闭环任务与 5 周复盘记录，便于重新演示课堂流程。
          </p>
        </div>
        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E2036] border border-[#223C59] text-[12px] text-amber-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>恢复初始演示数据集</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 rounded bg-[#0E2036] text-[12px] text-[#94A8BF]"
            >
              取消
            </button>
            <button
              onClick={async () => {
                await resetDatabase();
                setConfirmReset(false);
              }}
              className="px-3.5 py-1.5 rounded bg-amber-500 text-slate-950 font-semibold text-[12px]"
            >
              确认重置三张表
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
