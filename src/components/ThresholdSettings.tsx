import { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { MetricKey, ThresholdSettings } from '../types/telemetry';
import { DEFAULT_THRESHOLDS } from '../data/telemetryEngine';

interface ThresholdSettingsProps {
  thresholds: ThresholdSettings;
  onSaveThresholds: (next: ThresholdSettings) => void;
}

const METRIC_ORDER: MetricKey[] = ['temperature', 'humidity', 'ions'];

export function ThresholdSettingsPanel({
  thresholds,
  onSaveThresholds,
}: ThresholdSettingsProps) {
  const [draft, setDraft] = useState<ThresholdSettings>(thresholds);
  const [savedNotice, setSavedNotice] = useState<string>('');

  const handleFieldChange = (
    metric: MetricKey,
    field: 'minCritical' | 'minWarning' | 'maxWarning' | 'maxCritical',
    raw: string
  ) => {
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    setDraft((prev) => ({
      ...prev,
      [metric]: {
        ...prev[metric],
        [field]: parsed,
      },
    }));
    setSavedNotice('');
  };

  const handleSave = () => {
    onSaveThresholds(draft);
    setSavedNotice('阈值标定参数已保存并实时生效');
  };

  const handleReset = () => {
    setDraft(DEFAULT_THRESHOLDS);
    onSaveThresholds(DEFAULT_THRESHOLDS);
    setSavedNotice('已恢复梅山龙官溶洞推荐默认阈值');
  };

  return (
    <section
      aria-label="生态监测阈值校准配置"
      className="rounded-lg border border-slate-800/90 bg-[#0D1420] p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-100">
            温湿度与负氧离子报警阈值标定
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            调整景区各生态指标的预警线与严重超限线，保存后立即作用于大屏告警判定引擎
          </p>
        </div>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="text-xs font-medium text-emerald-400">{savedNotice}</span>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>恢复默认标定</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>保存并应用阈值</span>
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {METRIC_ORDER.map((key) => {
          const item = draft[key];
          const step = key === 'ions' ? 100 : 0.5;
          return (
            <div
              key={key}
              className="rounded-md border border-slate-800/80 bg-[#080D16] p-5"
            >
              <div className="flex items-baseline justify-between border-b border-slate-800/70 pb-3">
                <h3 className="text-sm font-semibold text-slate-100">{item.label}</h3>
                <span className="font-mono-tabular text-xs text-slate-400">
                  单位 {item.unit}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs text-rose-400">严重下限 ({item.unit})</span>
                  <input
                    type="number"
                    step={step}
                    value={item.minCritical}
                    onChange={(e) => handleFieldChange(key, 'minCritical', e.target.value)}
                    className="mt-1.5 w-full rounded border border-slate-700 bg-[#0D1420] px-3 py-2 font-mono-tabular text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-amber-400">预警下限 ({item.unit})</span>
                  <input
                    type="number"
                    step={step}
                    value={item.minWarning}
                    onChange={(e) => handleFieldChange(key, 'minWarning', e.target.value)}
                    className="mt-1.5 w-full rounded border border-slate-700 bg-[#0D1420] px-3 py-2 font-mono-tabular text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-amber-400">预警上限 ({item.unit})</span>
                  <input
                    type="number"
                    step={step}
                    value={item.maxWarning}
                    onChange={(e) => handleFieldChange(key, 'maxWarning', e.target.value)}
                    className="mt-1.5 w-full rounded border border-slate-700 bg-[#0D1420] px-3 py-2 font-mono-tabular text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-rose-400">严重上限 ({item.unit})</span>
                  <input
                    type="number"
                    step={step}
                    value={item.maxCritical}
                    onChange={(e) => handleFieldChange(key, 'maxCritical', e.target.value)}
                    className="mt-1.5 w-full rounded border border-slate-700 bg-[#0D1420] px-3 py-2 font-mono-tabular text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
