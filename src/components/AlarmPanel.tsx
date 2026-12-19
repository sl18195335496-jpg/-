import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';
import { AlarmRecord, FaultScenario, StationLiveState } from '../types/telemetry';
import { formatDateTime } from '../data/telemetryEngine';

interface AlarmPanelProps {
  alarms: AlarmRecord[];
  stations: StationLiveState[];
  onAcknowledgeAlarm: (alarmId: string) => void;
  onAcknowledgeAll: () => void;
  onInjectFault: (stationId: string, scenario: FaultScenario | null) => void;
  compact?: boolean;
}

type AlarmFilter = 'all' | 'pending' | 'resolved';

export function AlarmPanel({
  alarms,
  stations,
  onAcknowledgeAlarm,
  onAcknowledgeAll,
  onInjectFault,
  compact = false,
}: AlarmPanelProps) {
  const [filter, setFilter] = useState<AlarmFilter>('all');
  const [drillStationId, setDrillStationId] = useState<string>(stations[0]?.config.id ?? 's-01');

  const pendingCount = useMemo(
    () => alarms.filter((a) => !a.acknowledged).length,
    [alarms]
  );

  const filteredAlarms = useMemo(() => {
    const list = alarms.filter((a) => {
      if (filter === 'pending') return !a.acknowledged;
      if (filter === 'resolved') return a.acknowledged;
      return true;
    });
    return compact ? list.slice(0, 6) : list;
  }, [alarms, filter, compact]);

  const activeFaultStation = stations.find((s) => s.injectedFault !== null);

  return (
    <section
      aria-label="生态异常报警与处置中心"
      className="flex flex-col rounded-lg border border-slate-800/90 bg-[#0D1420] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100">
            异常报警监控与处置闭环
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            待处置告警 {pendingCount} 条 · 累计记录 {alarms.length} 条
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-md bg-[#070B12] p-1 border border-slate-800/80">
            {[
              { id: 'all' as const, label: '全部' },
              { id: 'pending' as const, label: `待处置 (${pendingCount})` },
              { id: 'resolved' as const, label: '已处理' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {pendingCount > 0 && (
            <button
              type="button"
              onClick={onAcknowledgeAll}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>全部确认处置</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Fault Drill Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-800/80 bg-[#080D16] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-slate-300">报警演练点位</span>
          <select
            aria-label="选择报警演练点位"
            value={drillStationId}
            onChange={(e) => setDrillStationId(e.target.value)}
            className="rounded border border-slate-700 bg-[#0D1420] px-2.5 py-1 text-xs text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            {stations.map((s) => (
              <option key={s.config.id} value={s.config.id}>
                {s.config.code} · {s.config.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onInjectFault(drillStationId, 'high-humidity')}
            className="rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-300 transition-colors hover:bg-cyan-500/20 whitespace-nowrap shrink-0 cursor-pointer"
          >
            模拟高湿凝露
          </button>
          <button
            type="button"
            onClick={() => onInjectFault(drillStationId, 'low-ions')}
            className="rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/20 whitespace-nowrap shrink-0 cursor-pointer"
          >
            模拟离子骤降
          </button>
          <button
            type="button"
            onClick={() => onInjectFault(drillStationId, 'high-temp')}
            className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/20 whitespace-nowrap shrink-0 cursor-pointer"
          >
            模拟温度超限
          </button>
          {activeFaultStation && (
            <button
              type="button"
              onClick={() => onInjectFault(activeFaultStation.config.id, null)}
              className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/25 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>恢复正常采集</span>
            </button>
          )}
        </div>
      </div>

      {/* Alarm Records Table / List */}
      <div className="mt-4 overflow-x-auto">
        {filteredAlarms.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-slate-800/70 bg-[#080D16] py-10 text-center">
            <CheckCircle2 className="h-7 w-7 text-emerald-400" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-slate-200">当前筛选下无异常告警记录</p>
            <p className="mt-1 text-xs text-slate-500">
              所有监测节点温湿度与负氧离子指标均处于安全标定范围内
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 pr-3 font-medium">级别状态</th>
                <th className="py-2.5 px-3 font-medium">发生时间</th>
                <th className="py-2.5 px-3 font-medium">监测点位</th>
                <th className="py-2.5 px-3 font-medium">异常指标与实测值</th>
                <th className="py-2.5 px-3 font-medium">触发规则与说明</th>
                <th className="py-2.5 pl-3 text-right font-medium">处置操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredAlarms.map((alarm) => {
                const isCritical = alarm.severity === 'critical';
                return (
                  <tr
                    key={alarm.id}
                    className="transition-colors hover:bg-slate-800/30"
                  >
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          isCritical ? 'text-rose-400' : 'text-amber-400'
                        }`}
                      >
                        {isCritical ? (
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{isCritical ? '严重超限' : '阈值预警'}</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-slate-400 whitespace-nowrap">
                      {formatDateTime(alarm.timestamp)}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-200 whitespace-nowrap">
                      {alarm.stationName}
                    </td>
                    <td className="py-3 px-3 font-mono-tabular whitespace-nowrap">
                      <span className="text-slate-400">{alarm.metricLabel} </span>
                      <span className={isCritical ? 'font-semibold text-rose-300' : 'font-semibold text-amber-300'}>
                        {alarm.metric === 'ions'
                          ? Math.round(alarm.value).toLocaleString('en-US')
                          : alarm.value.toFixed(1)}{' '}
                        {alarm.unit}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-300 max-w-[320px]">
                      <div className="truncate" title={alarm.message}>
                        {alarm.message}
                      </div>
                      <div className="mt-0.5 font-mono-tabular text-[11px] text-slate-500">
                        规则：{alarm.thresholdRule}
                      </div>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      {alarm.acknowledged ? (
                        <span className="font-mono-tabular text-[11px] text-emerald-400">
                          ✓ 已处置
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAcknowledgeAlarm(alarm.id)}
                          className="rounded border border-emerald-500/50 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/25 cursor-pointer"
                        >
                          确认处置
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
