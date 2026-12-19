import { StationLiveState } from '../types/telemetry';

interface CorrelationMatrixProps {
  stations: StationLiveState[];
  selectedStationId: string | 'all';
  onSelectStation: (id: string) => void;
}

function getIonCellColor(ions: number): string {
  if (ions >= 5500) return 'bg-emerald-400/90';
  if (ions >= 4000) return 'bg-emerald-500/75';
  if (ions >= 3000) return 'bg-teal-500/60';
  if (ions >= 2000) return 'bg-cyan-600/45';
  if (ions >= 1500) return 'bg-amber-500/55';
  return 'bg-rose-500/75';
}

export function CorrelationMatrix({
  stations,
  selectedStationId,
  onSelectStation,
}: CorrelationMatrixProps) {
  return (
    <section
      aria-label="24小时负氧离子时空分布热力矩阵"
      className="flex flex-col rounded-lg border border-slate-800/90 bg-[#0D1420] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100">
            24小时各点位负氧离子时空热力分布
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            反映洞内暗河瀑布区与室外林荫带全天候负氧离子浓度稳态差异（单位：个/cm³）
          </p>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono-tabular text-slate-400">
          <span>低 (&lt;1500)</span>
          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="h-2.5 w-4 rounded-xs bg-rose-500/75" />
            <span className="h-2.5 w-4 rounded-xs bg-amber-500/55" />
            <span className="h-2.5 w-4 rounded-xs bg-cyan-600/45" />
            <span className="h-2.5 w-4 rounded-xs bg-teal-500/60" />
            <span className="h-2.5 w-4 rounded-xs bg-emerald-500/75" />
            <span className="h-2.5 w-4 rounded-xs bg-emerald-400/90" />
          </div>
          <span>极优 (&ge;5500)</span>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {stations.map((st) => {
          const isSelected = selectedStationId === st.config.id;
          const cells = st.history24H.slice(-24);
          const avgIons = Math.round(
            cells.reduce((acc, item) => acc + item.ions, 0) / Math.max(1, cells.length)
          );

          return (
            <div
              key={st.config.id}
              onClick={() => onSelectStation(st.config.id)}
              className={`grid grid-cols-1 gap-2 rounded-md border p-2.5 transition-colors cursor-pointer sm:grid-cols-[150px_1fr_92px] sm:items-center sm:gap-4 ${
                isSelected
                  ? 'border-emerald-500/50 bg-emerald-500/5'
                  : 'border-slate-800/70 bg-[#080D16] hover:border-slate-700'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-200 truncate">
                  {st.config.code} · {st.config.name}
                </div>
                <div className="text-[11px] text-slate-500 truncate">{st.config.zone}</div>
              </div>

              <div className="grid grid-cols-24 gap-[2px]">
                {cells.map((c) => (
                  <div
                    key={c.timestamp}
                    title={`${st.config.name} ${c.label} · 负氧离子 ${c.ions} 个/cm³ · 温度 ${c.temperature}°C · 湿度 ${c.humidity}%`}
                    className={`h-6 rounded-[2px] transition-opacity hover:opacity-80 ${getIonCellColor(c.ions)}`}
                  />
                ))}
              </div>

              <div className="text-right font-mono-tabular">
                <div className="text-xs font-semibold text-emerald-300">
                  {avgIons.toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-slate-500">24h均值</div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
