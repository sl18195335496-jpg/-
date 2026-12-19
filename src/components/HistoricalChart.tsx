import { useMemo, useState } from 'react';
import { MetricKey, TelemetryReading, ThresholdSettings, TimeRange } from '../types/telemetry';
import { getIonGrade } from '../data/telemetryEngine';

interface HistoricalChartProps {
  readings: TelemetryReading[];
  stationLabel: string;
  timeRange: TimeRange;
  onChangeTimeRange: (range: TimeRange) => void;
  thresholds: ThresholdSettings;
}

const TIME_RANGES: { id: TimeRange; label: string }[] = [
  { id: '1H', label: '近1小时' },
  { id: '24H', label: '24小时' },
  { id: '7D', label: '近7天' },
  { id: '30D', label: '近30天' },
];

type ChartMode = 'all' | MetricKey;

const CHART_MODES: { id: ChartMode; label: string }[] = [
  { id: 'all', label: '三项协同对比' },
  { id: 'ions', label: '负氧离子' },
  { id: 'humidity', label: '相对湿度' },
  { id: 'temperature', label: '环境温度' },
];

export function HistoricalChart({
  readings,
  stationLabel,
  timeRange,
  onChangeTimeRange,
  thresholds,
}: HistoricalChartProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('all');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const svgWidth = 880;
  const svgHeight = 270;
  const padLeft = 56;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const bounds = useMemo(() => {
    if (chartMode === 'temperature') {
      return { min: 10, max: 32, unit: '°C', decimals: 1 };
    }
    if (chartMode === 'humidity') {
      return { min: 30, max: 100, unit: '%RH', decimals: 1 };
    }
    if (chartMode === 'ions') {
      return { min: 500, max: 8000, unit: '个/cm³', decimals: 0 };
    }
    return { min: 0, max: 100, unit: '%量程', decimals: 0 };
  }, [chartMode]);

  const toX = (idx: number) => {
    if (readings.length <= 1) return padLeft;
    return padLeft + (idx / (readings.length - 1)) * plotW;
  };

  const normalizeVal = (metric: MetricKey, val: number) => {
    const domains: Record<MetricKey, [number, number]> = {
      temperature: [10, 32],
      humidity: [30, 100],
      ions: [500, 8000],
    };
    const [dMin, dMax] = domains[metric];
    return Math.min(1, Math.max(0, (val - dMin) / (dMax - dMin)));
  };

  const toYMetric = (metric: MetricKey, val: number) => {
    const ratio = normalizeVal(metric, val);
    return padTop + plotH - ratio * plotH;
  };

  const buildPolyline = (metric: MetricKey) => {
    return readings
      .map((r, i) => {
        const v = metric === 'temperature' ? r.temperature : metric === 'humidity' ? r.humidity : r.ions;
        return `${toX(i).toFixed(1)},${toYMetric(metric, v).toFixed(1)}`;
      })
      .join(' ');
  };

  const buildAreaPath = (metric: MetricKey) => {
    if (readings.length === 0) return '';
    const points = readings.map((r, i) => {
      const v = metric === 'temperature' ? r.temperature : metric === 'humidity' ? r.humidity : r.ions;
      return `${toX(i).toFixed(1)},${toYMetric(metric, v).toFixed(1)}`;
    });
    const firstX = toX(0).toFixed(1);
    const lastX = toX(readings.length - 1).toFixed(1);
    const bottomY = (padTop + plotH).toFixed(1);
    return `M ${firstX},${bottomY} L ${points.join(' L ')} L ${lastX},${bottomY} Z`;
  };

  const activeIndex = hoverIdx !== null && readings[hoverIdx] ? hoverIdx : readings.length - 1;
  const activePoint = readings[activeIndex];

  const tickIndices = useMemo(() => {
    if (readings.length <= 6) return readings.map((_, i) => i);
    const step = Math.floor((readings.length - 1) / 5);
    return [0, step, step * 2, step * 3, step * 4, readings.length - 1];
  }, [readings]);

  const yGridRatios = [0, 0.25, 0.5, 0.75, 1];

  return (
    <section
      aria-label="生态历史数据趋势图表"
      className="flex flex-col rounded-lg border border-slate-800/90 bg-[#0D1420] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100">
            历史数据趋势分析 · {stationLabel}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            支持温湿度与负氧离子多通道叠加对比及阈值警戒参考线检视
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-md bg-[#070B12] p-1 border border-slate-800/80">
            {CHART_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setChartMode(m.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartMode === m.id
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-md bg-[#070B12] p-1 border border-slate-800/80">
            {TIME_RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onChangeTimeRange(r.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  timeRange === r.id
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live / Snapped Crosshair Readout Strip */}
      {activePoint && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 rounded-md border border-slate-800/70 bg-[#080D16] px-4 py-2.5 text-xs">
          <div className="flex items-center gap-3 font-mono-tabular text-slate-300">
            <span className="text-slate-500">采样时刻</span>
            <span className="font-semibold text-slate-100">{activePoint.label}</span>
            <span aria-hidden="true" className="text-slate-700">|</span>
            <span className="text-emerald-300">{getIonGrade(activePoint.ions).grade}</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-mono-tabular">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-xs bg-amber-400" aria-hidden="true" />
              <span className="text-slate-400">温度</span>
              <span className="font-semibold text-slate-100">
                {activePoint.temperature.toFixed(1)} °C
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-xs bg-cyan-400" aria-hidden="true" />
              <span className="text-slate-400">湿度</span>
              <span className="font-semibold text-slate-100">
                {activePoint.humidity.toFixed(1)} %RH
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-xs bg-emerald-400" aria-hidden="true" />
              <span className="text-slate-400">负氧离子</span>
              <span className="font-semibold text-emerald-300">
                {activePoint.ions.toLocaleString('en-US')} 个/cm³
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Interactive SVG Chart */}
      <div className="relative mt-3 w-full">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-auto w-full cursor-crosshair select-none"
          onMouseLeave={() => setHoverIdx(null)}
          onMouseMove={(e) => {
            if (readings.length <= 1) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * svgWidth;
            const ratio = Math.min(1, Math.max(0, (relX - padLeft) / plotW));
            setHoverIdx(Math.round(ratio * (readings.length - 1)));
          }}
        >
          <defs>
            <linearGradient id="ionGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="humGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.20" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.20" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Y-Axis Grid Lines */}
          {yGridRatios.map((r) => {
            const y = padTop + plotH - r * plotH;
            const labelVal = bounds.min + r * (bounds.max - bounds.min);
            const labelText =
              chartMode === 'all'
                ? `${Math.round(labelVal)}%`
                : bounds.decimals === 0
                  ? Math.round(labelVal).toLocaleString('en-US')
                  : labelVal.toFixed(1);
            return (
              <g key={r}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="#1E293B"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono-tabular"
                >
                  {labelText}
                </text>
              </g>
            );
          })}

          {/* Single-Metric Threshold Reference Lines */}
          {chartMode !== 'all' && (
            <>
              <line
                x1={padLeft}
                y1={toYMetric(chartMode, thresholds[chartMode].maxWarning)}
                x2={svgWidth - padRight}
                y2={toYMetric(chartMode, thresholds[chartMode].maxWarning)}
                stroke="#F59E0B"
                strokeOpacity="0.65"
                strokeDasharray="5 4"
                strokeWidth="1"
              />
              <text
                x={svgWidth - padRight - 4}
                y={toYMetric(chartMode, thresholds[chartMode].maxWarning) - 5}
                textAnchor="end"
                className="fill-amber-400/90 text-[10px] font-mono-tabular"
              >
                上限预警 {thresholds[chartMode].maxWarning}
                {thresholds[chartMode].unit}
              </text>

              <line
                x1={padLeft}
                y1={toYMetric(chartMode, thresholds[chartMode].minWarning)}
                x2={svgWidth - padRight}
                y2={toYMetric(chartMode, thresholds[chartMode].minWarning)}
                stroke="#38BDF8"
                strokeOpacity="0.6"
                strokeDasharray="5 4"
                strokeWidth="1"
              />
              <text
                x={svgWidth - padRight - 4}
                y={toYMetric(chartMode, thresholds[chartMode].minWarning) - 5}
                textAnchor="end"
                className="fill-sky-400/90 text-[10px] font-mono-tabular"
              >
                下限预警 {thresholds[chartMode].minWarning}
                {thresholds[chartMode].unit}
              </text>
            </>
          )}

          {/* Area Fills */}
          {(chartMode === 'all' || chartMode === 'ions') && (
            <path d={buildAreaPath('ions')} fill="url(#ionGrad)" />
          )}
          {chartMode === 'humidity' && (
            <path d={buildAreaPath('humidity')} fill="url(#humGrad)" />
          )}
          {chartMode === 'temperature' && (
            <path d={buildAreaPath('temperature')} fill="url(#tempGrad)" />
          )}

          {/* Polylines */}
          {(chartMode === 'all' || chartMode === 'temperature') && (
            <polyline
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2"
              strokeLinejoin="round"
              points={buildPolyline('temperature')}
            />
          )}
          {(chartMode === 'all' || chartMode === 'humidity') && (
            <polyline
              fill="none"
              stroke="#06B6D4"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeDasharray={chartMode === 'all' ? '5 3' : undefined}
              points={buildPolyline('humidity')}
            />
          )}
          {(chartMode === 'all' || chartMode === 'ions') && (
            <polyline
              fill="none"
              stroke="#10B981"
              strokeWidth="2.4"
              strokeLinejoin="round"
              points={buildPolyline('ions')}
            />
          )}

          {/* X-Axis Timestamps */}
          {tickIndices.map((idx) => {
            const pt = readings[idx];
            if (!pt) return null;
            return (
              <text
                key={`${idx}-${pt.label}`}
                x={toX(idx)}
                y={svgHeight - 10}
                textAnchor="middle"
                className="fill-slate-500 text-[10px] font-mono-tabular"
              >
                {pt.label}
              </text>
            );
          })}

          {/* Interactive Crosshair & Snap Markers */}
          {activePoint && (
            <g>
              <line
                x1={toX(activeIndex)}
                y1={padTop}
                x2={toX(activeIndex)}
                y2={padTop + plotH}
                stroke="#64748B"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              {(chartMode === 'all' || chartMode === 'temperature') && (
                <circle
                  cx={toX(activeIndex)}
                  cy={toYMetric('temperature', activePoint.temperature)}
                  r="4"
                  fill="#F59E0B"
                  stroke="#070B12"
                  strokeWidth="1.5"
                />
              )}
              {(chartMode === 'all' || chartMode === 'humidity') && (
                <circle
                  cx={toX(activeIndex)}
                  cy={toYMetric('humidity', activePoint.humidity)}
                  r="4"
                  fill="#06B6D4"
                  stroke="#070B12"
                  strokeWidth="1.5"
                />
              )}
              {(chartMode === 'all' || chartMode === 'ions') && (
                <circle
                  cx={toX(activeIndex)}
                  cy={toYMetric('ions', activePoint.ions)}
                  r="4.5"
                  fill="#10B981"
                  stroke="#070B12"
                  strokeWidth="1.5"
                />
              )}
            </g>
          )}
        </svg>
      </div>
    </section>
  );
}
