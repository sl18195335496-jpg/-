import { StationLiveState, ThresholdSettings } from '../types/telemetry';
import { evaluateStationOverallHealth } from '../data/telemetryEngine';

interface CaveTopologyMapProps {
  stations: StationLiveState[];
  selectedStationId: string | 'all';
  onSelectStation: (stationId: string | 'all') => void;
  thresholds: ThresholdSettings;
}

export function CaveTopologyMap({
  stations,
  selectedStationId,
  onSelectStation,
  thresholds,
}: CaveTopologyMapProps) {
  return (
    <section
      aria-label="梅山龙官立体监测点位拓扑图"
      className="flex flex-col rounded-lg border border-slate-800/90 bg-[#0D1420] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100">
            梅山龙官溶洞与林区监测点位断面图
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            点击任意监测节点切换实时仪表与历史曲线焦点 · 纵深海拔 +250m 至 +500m
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-md bg-[#070B12] p-1 border border-slate-800/80">
          <button
            type="button"
            onClick={() => onSelectStation('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedStationId === 'all'
                ? 'bg-slate-800 text-slate-50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            全区均值
          </button>
          {stations.map((st) => {
            const active = selectedStationId === st.config.id;
            return (
              <button
                key={st.config.id}
                type="button"
                onClick={() => onSelectStation(st.config.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st.config.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative mt-4 w-full overflow-hidden rounded-md border border-slate-800/70 bg-[#080D16] telemetry-grid-bg">
        <svg
          viewBox="0 0 960 410"
          className="h-auto w-full select-none"
          role="img"
          aria-label="梅山龙官地形断面与四个传感器坐标位置"
        >
          <defs>
            <linearGradient id="mountainFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#162235" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#090F1A" stopOpacity="0.96" />
            </linearGradient>
            <linearGradient id="cavernVoid" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#070C14" />
              <stop offset="100%" stopColor="#0C1726" />
            </linearGradient>
            <linearGradient id="riverGlow" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#14B8A6" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.2" />
            </linearGradient>
          </defs>

          {/* Elevation coordinate horizontal guides */}
          {[
            { y: 70, label: '+500m' },
            { y: 165, label: '+400m' },
            { y: 260, label: '+300m' },
            { y: 355, label: '+250m' },
          ].map((line) => (
            <g key={line.label}>
              <line
                x1="54"
                y1={line.y}
                x2="930"
                y2={line.y}
                stroke="#1E293B"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x="12"
                y={line.y + 4}
                className="fill-slate-500 text-[10px] font-mono-tabular"
              >
                {line.label}
              </text>
            </g>
          ))}

          {/* Karst Mountain Profile */}
          <path
            d="M 50 245 Q 140 225, 220 185 Q 320 135, 430 118 Q 535 72, 615 88 Q 715 110, 815 162 L 925 220 L 925 385 L 50 385 Z"
            fill="url(#mountainFill)"
            stroke="#29384E"
            strokeWidth="1.5"
          />

          {/* Subtle Forest Ridge Canopy Silhouettes */}
          <path
            d="M 110 222 L 122 198 L 134 222 M 148 214 L 160 190 L 172 214 M 575 84 L 587 60 L 599 84 M 622 90 L 634 66 L 646 90"
            fill="none"
            stroke="#10B981"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />

          {/* Karst Cavern Chamber & Tunnel Cross-section */}
          <path
            d="M 165 232 C 235 238, 290 255, 345 222 C 395 190, 475 190, 520 232 C 570 278, 610 262, 665 288 C 725 316, 785 285, 835 316 C 865 334, 835 362, 765 362 C 675 362, 615 334, 525 322 C 445 310, 355 305, 275 275 C 225 258, 185 250, 165 232 Z"
            fill="url(#cavernVoid)"
            stroke="#334155"
            strokeWidth="1.5"
          />

          {/* Stalactite / Karst Formations inside Longguan Main Hall */}
          <path
            d="M 380 202 L 385 222 L 390 201 M 415 196 L 421 226 L 427 196 M 458 198 L 463 220 L 468 200 M 690 296 L 695 314 L 700 298"
            fill="none"
            stroke="#475569"
            strokeWidth="1.2"
          />

          {/* Underground River Flow */}
          <path
            d="M 525 322 C 615 334, 675 352, 765 352 L 835 352"
            fill="none"
            stroke="url(#riverGlow)"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Airflow / Negative Ion Diffusion Vectors */}
          <path
            d="M 215 245 Q 310 250, 375 245"
            fill="none"
            stroke="#10B981"
            strokeOpacity="0.4"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          <path
            d="M 505 265 Q 605 292, 685 320"
            fill="none"
            stroke="#06B6D4"
            strokeOpacity="0.4"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />

          {/* Geological Zone Annotations */}
          <text x="165" y="175" textAnchor="middle" className="fill-slate-400 text-[11px]">
            林荫峡谷入口
          </text>
          <text x="430" y="182" textAnchor="middle" className="fill-slate-300 text-[11px] font-medium">
            龙官正殿溶洞穹顶
          </text>
          <text x="742" y="275" textAnchor="middle" className="fill-cyan-300/80 text-[11px]">
            地下暗河瀑布段
          </text>
          <text x="605" y="54" textAnchor="middle" className="fill-slate-300 text-[11px]">
            翠微山脊气象平台
          </text>

          {/* Interactive Station Nodes */}
          {stations.map((st) => {
            const overall = evaluateStationOverallHealth(st, thresholds);
            const isSelected = selectedStationId === st.config.id;
            const nodeColor =
              overall === 'critical'
                ? '#F43F5E'
                : overall === 'warning'
                  ? '#F59E0B'
                  : '#10B981';

            const boxWidth = 148;
            const boxHeight = 56;
            const boxX =
              st.config.mapX > 640
                ? st.config.mapX - boxWidth - 16
                : st.config.mapX + 16;
            const boxY = st.config.mapY - 28;

            return (
              <g
                key={st.config.id}
                onClick={() => onSelectStation(st.config.id)}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
                aria-label={`选择监测站 ${st.config.name}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectStation(st.config.id);
                  }
                }}
              >
                {/* Live Alert Halo strictly when station is in active warning/critical state */}
                {overall !== 'nominal' && (
                  <circle
                    cx={st.config.mapX}
                    cy={st.config.mapY}
                    r="16"
                    fill={nodeColor}
                    fillOpacity="0.18"
                    stroke={nodeColor}
                    strokeOpacity="0.7"
                    strokeWidth="1.2"
                  />
                )}

                {/* Selection Reticle */}
                {isSelected && (
                  <circle
                    cx={st.config.mapX}
                    cy={st.config.mapY}
                    r="12"
                    fill="none"
                    stroke="#F8FAFC"
                    strokeWidth="1.5"
                    strokeDasharray="3 2"
                  />
                )}

                <circle
                  cx={st.config.mapX}
                  cy={st.config.mapY}
                  r="6"
                  fill={nodeColor}
                  stroke="#070B12"
                  strokeWidth="2"
                />

                {/* Connector Leader */}
                <line
                  x1={st.config.mapX + (st.config.mapX > 640 ? -6 : 6)}
                  y1={st.config.mapY}
                  x2={st.config.mapX > 640 ? boxX + boxWidth : boxX}
                  y2={st.config.mapY}
                  stroke={isSelected ? '#94A3B8' : '#334155'}
                  strokeWidth="1"
                />

                {/* Telemetry Callout Box */}
                <rect
                  x={boxX}
                  y={boxY}
                  width={boxWidth}
                  height={boxHeight}
                  rx="6"
                  fill={isSelected ? '#131D2E' : '#0B121E'}
                  fillOpacity="0.94"
                  stroke={
                    overall !== 'nominal'
                      ? nodeColor
                      : isSelected
                        ? '#10B981'
                        : '#253348'
                  }
                  strokeWidth={isSelected || overall !== 'nominal' ? '1.5' : '1'}
                />

                <text
                  x={boxX + 10}
                  y={boxY + 18}
                  className="fill-slate-100 text-[11px] font-medium"
                >
                  {st.config.code} · {st.config.name}
                </text>

                <text
                  x={boxX + 10}
                  y={boxY + 35}
                  className="fill-slate-300 text-[10px] font-mono-tabular"
                >
                  {st.current.temperature.toFixed(1)}°C / {st.current.humidity.toFixed(1)}%
                </text>

                <text
                  x={boxX + 10}
                  y={boxY + 49}
                  fill={nodeColor}
                  className="text-[10px] font-mono-tabular font-medium"
                >
                  负氧离子 {st.current.ions.toLocaleString('en-US')} /cm³
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Zone Summary Strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stations.map((st) => {
          const health = evaluateStationOverallHealth(st, thresholds);
          const isSelected = selectedStationId === st.config.id;
          const statusLabel =
            health === 'critical' ? '✖ 超限' : health === 'warning' ? '▲ 预警' : '● 正常';
          const statusTextColor =
            health === 'critical'
              ? 'text-rose-400'
              : health === 'warning'
                ? 'text-amber-400'
                : 'text-emerald-400';

          return (
            <button
              key={st.config.id}
              type="button"
              onClick={() => onSelectStation(st.config.id)}
              className={`flex flex-col rounded-md border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-emerald-500/60 bg-emerald-500/10'
                  : 'border-slate-800/80 bg-[#0A101B] hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200 truncate">
                  {st.config.name}
                </span>
                <span className={`font-mono-tabular text-[11px] shrink-0 ${statusTextColor}`}>
                  {statusLabel}
                </span>
              </div>
              <span className="mt-1 text-[11px] text-slate-500 truncate">
                {st.config.elevation}
              </span>
              <div className="mt-2 flex items-center justify-between font-mono-tabular text-xs text-slate-300">
                <span>{st.current.temperature.toFixed(1)}°C</span>
                <span>{st.current.humidity.toFixed(1)}%</span>
                <span className="text-emerald-400">{st.current.ions}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
