import { HealthState, MetricKey, MetricThreshold } from '../types/telemetry';
import { getIonGrade } from '../data/telemetryEngine';

interface MetricGaugeCardProps {
  metric: MetricKey;
  title: string;
  value: number;
  previousValue: number;
  unit: string;
  decimals: number;
  minScale: number;
  maxScale: number;
  threshold: MetricThreshold;
  health: {
    state: HealthState;
    label: string;
    ruleText: string;
  };
  accentHex: string;
  stationContext: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 180) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function MetricGaugeCard({
  metric,
  title,
  value,
  previousValue,
  unit,
  decimals,
  minScale,
  maxScale,
  threshold,
  health,
  accentHex,
  stationContext,
}: MetricGaugeCardProps) {
  const delta = value - previousValue;
  const formattedVal = decimals === 0 ? Math.round(value).toLocaleString('en-US') : value.toFixed(decimals);
  const formattedDelta =
    decimals === 0
      ? `${delta >= 0 ? '+' : ''}${Math.round(delta).toLocaleString('en-US')}`
      : `${delta >= 0 ? '+' : ''}${delta.toFixed(decimals)}`;

  const clampedRatio = Math.min(1, Math.max(0, (value - minScale) / (maxScale - minScale)));
  const activeEndDeg = clampedRatio * 180;
  const pointerPos = polarToCartesian(76, 74, 54, activeEndDeg);

  const warnMinRatio = Math.min(1, Math.max(0, (threshold.minWarning - minScale) / (maxScale - minScale)));
  const warnMaxRatio = Math.min(1, Math.max(0, (threshold.maxWarning - minScale) / (maxScale - minScale)));
  const safeStartDeg = warnMinRatio * 180;
  const safeEndDeg = warnMaxRatio * 180;

  const statusSymbol =
    health.state === 'critical' ? '✖' : health.state === 'warning' ? '▲' : '●';
  const statusClass =
    health.state === 'critical'
      ? 'text-rose-400'
      : health.state === 'warning'
        ? 'text-amber-400'
        : 'text-emerald-400';

  const ionGrade = metric === 'ions' ? getIonGrade(value) : null;

  return (
    <article className="flex flex-col justify-between rounded-lg border border-slate-800/90 bg-[#0D1420] p-5 transition-colors hover:border-slate-700/90">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xs font-medium tracking-wide text-slate-400">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{stationContext}</p>
        </div>
        <span className={`font-mono-tabular text-xs font-medium whitespace-nowrap shrink-0 ${statusClass}`}>
          {statusSymbol} {health.label}
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-4">
        <div>
          <div className="flex items-baseline">
            <span className="font-mono-tabular text-3xl font-bold tracking-tight text-slate-50">
              {formattedVal}
            </span>
            <span className="ml-1.5 font-mono-tabular text-xs font-medium text-slate-400">
              {unit}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2 text-xs text-slate-400 font-mono-tabular">
            <span>1h变化 {formattedDelta} {unit}</span>
          </div>
        </div>

        <svg
          width="152"
          height="84"
          viewBox="0 0 152 84"
          className="shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <path
            d={describeArc(76, 74, 54, 0, 180)}
            fill="none"
            stroke="#1E293B"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {safeEndDeg > safeStartDeg && (
            <path
              d={describeArc(76, 74, 54, safeStartDeg, safeEndDeg)}
              fill="none"
              stroke="rgba(148, 163, 184, 0.28)"
              strokeWidth="8"
            />
          )}
          <path
            d={describeArc(76, 74, 54, 0, Math.max(2, activeEndDeg))}
            fill="none"
            stroke={
              health.state === 'critical'
                ? '#F43F5E'
                : health.state === 'warning'
                  ? '#F59E0B'
                  : accentHex
            }
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle
            cx={pointerPos.x}
            cy={pointerPos.y}
            r="4.5"
            fill="#F8FAFC"
            stroke="#070B12"
            strokeWidth="2"
          />
          <text
            x="22"
            y="82"
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-mono-tabular"
          >
            {minScale}
          </text>
          <text
            x="130"
            y="82"
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-mono-tabular"
          >
            {maxScale}
          </text>
        </svg>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
        {ionGrade ? (
          <>
            <span className="text-emerald-300 font-medium">{ionGrade.grade}</span>
            <span className="text-slate-500">{ionGrade.description}</span>
          </>
        ) : (
          <>
            <span>安全控制区间</span>
            <span className="font-mono-tabular text-slate-300">{health.ruleText}</span>
          </>
        )}
      </div>
    </article>
  );
}
