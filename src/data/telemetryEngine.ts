import {
  AlarmRecord,
  FaultScenario,
  HealthState,
  MetricKey,
  StationConfig,
  StationLiveState,
  TelemetryReading,
  ThresholdSettings,
  TimeRange,
} from '../types/telemetry';

export const DEFAULT_THRESHOLDS: ThresholdSettings = {
  temperature: {
    label: '环境温度',
    unit: '°C',
    minWarning: 12.0,
    maxWarning: 25.5,
    minCritical: 8.0,
    maxCritical: 28.5,
  },
  humidity: {
    label: '相对湿度',
    unit: '%RH',
    minWarning: 45.0,
    maxWarning: 91.0,
    minCritical: 35.0,
    maxCritical: 95.0,
  },
  ions: {
    label: '负氧离子',
    unit: '个/cm³',
    minWarning: 1800,
    maxWarning: 12000,
    minCritical: 1200,
    maxCritical: 15000,
  },
};

export const STATIONS: StationConfig[] = [
  {
    id: 's-01',
    code: 'MS-01',
    name: '龙官正殿',
    zone: '核心溶洞大厅',
    elevation: '海拔 +312m · 洞深 480m',
    environmentType: 'karst-core',
    mapX: 430,
    mapY: 255,
    baselineTemp: 17.8,
    baselineHumidity: 84.5,
    baselineIons: 4860,
    tempAmplitude: 0.45,
    humidityAmplitude: 2.2,
    ionsAmplitude: 320,
  },
  {
    id: 's-02',
    code: 'MS-02',
    name: '暗河水廊',
    zone: '地下暗河瀑布段',
    elevation: '海拔 +276m · 洞深 820m',
    environmentType: 'underground-river',
    mapX: 735,
    mapY: 332,
    baselineTemp: 16.3,
    baselineHumidity: 89.2,
    baselineIons: 6340,
    tempAmplitude: 0.35,
    humidityAmplitude: 1.8,
    ionsAmplitude: 410,
  },
  {
    id: 's-03',
    code: 'MS-03',
    name: '峡谷栈道',
    zone: '林荫溪谷入口',
    elevation: '海拔 +348m · 露天峡谷',
    environmentType: 'forest-canyon',
    mapX: 165,
    mapY: 220,
    baselineTemp: 21.6,
    baselineHumidity: 70.4,
    baselineIons: 3280,
    tempAmplitude: 2.4,
    humidityAmplitude: 6.5,
    ionsAmplitude: 360,
  },
  {
    id: 's-04',
    code: 'MS-04',
    name: '翠微平台',
    zone: '山脊森林观测站',
    elevation: '海拔 +465m · 观景台',
    environmentType: 'ridge-deck',
    mapX: 605,
    mapY: 112,
    baselineTemp: 23.2,
    baselineHumidity: 62.8,
    baselineIons: 2540,
    tempAmplitude: 3.1,
    humidityAmplitude: 8.2,
    ionsAmplitude: 290,
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function roundTo(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function formatTimeLabel(ts: number, range: TimeRange): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  if (range === '1H' || range === '24H') {
    return `${hh}:${mm}`;
  }
  return `${mo}/${da} ${hh}:00`;
}

function generateSeries(
  station: StationConfig,
  range: TimeRange,
  nowTs: number,
  seedOffset: number
): TelemetryReading[] {
  const countMap: Record<TimeRange, number> = {
    '1H': 30,
    '24H': 24,
    '7D': 28,
    '30D': 30,
  };
  const stepMsMap: Record<TimeRange, number> = {
    '1H': 2 * 60 * 1000,
    '24H': 60 * 60 * 1000,
    '7D': 6 * 60 * 60 * 1000,
    '30D': 24 * 60 * 60 * 1000,
  };

  const count = countMap[range];
  const stepMs = stepMsMap[range];
  const readings: TelemetryReading[] = [];

  for (let i = count - 1; i >= 0; i--) {
    const ts = nowTs - i * stepMs;
    const d = new Date(ts);
    const hourPhase = ((d.getHours() + d.getMinutes() / 60 - 14) / 24) * Math.PI * 2;
    const microNoise = Math.sin(i * 1.37 + seedOffset) * 0.4 + Math.cos(i * 0.71 + seedOffset * 2) * 0.3;

    // Karst cave stations have muted diurnal swings; outdoor stations follow sun cycle
    const temp = roundTo(
      station.baselineTemp + Math.cos(hourPhase) * station.tempAmplitude + microNoise * 0.28,
      1
    );

    const humidity = roundTo(
      clamp(
        station.baselineHumidity - Math.cos(hourPhase) * station.humidityAmplitude + microNoise * 1.1,
        32,
        97
      ),
      1
    );

    // Negative ions peak in early morning / waterfall high-humidity airflow
    const ionWave = Math.sin(hourPhase + 1.1) * station.ionsAmplitude + microNoise * 140;
    const ions = Math.round(clamp(station.baselineIons + ionWave, 900, 9500));

    readings.push({
      timestamp: ts,
      label: formatTimeLabel(ts, range),
      temperature: temp,
      humidity,
      ions,
    });
  }

  return readings;
}

export function createInitialStations(nowTs: number = Date.now()): StationLiveState[] {
  return STATIONS.map((config, idx) => {
    const history1H = generateSeries(config, '1H', nowTs, idx * 3.1 + 1);
    const history24H = generateSeries(config, '24H', nowTs, idx * 3.1 + 2);
    const history7D = generateSeries(config, '7D', nowTs, idx * 3.1 + 3);
    const history30D = generateSeries(config, '30D', nowTs, idx * 3.1 + 4);

    const current = history1H[history1H.length - 1];
    const previousHour = history1H[0];

    return {
      config,
      current,
      previousHour,
      history1H,
      history24H,
      history7D,
      history30D,
      injectedFault: null,
    };
  });
}

export function stepStationTelemetry(
  station: StationLiveState,
  nowTs: number
): StationLiveState {
  const prev = station.current;
  const { config, injectedFault } = station;

  let targetTemp = config.baselineTemp + (Math.random() - 0.5) * config.tempAmplitude * 0.8;
  let targetHum = config.baselineHumidity + (Math.random() - 0.5) * config.humidityAmplitude * 0.8;
  let targetIons = config.baselineIons + (Math.random() - 0.5) * config.ionsAmplitude * 0.9;

  if (injectedFault === 'high-humidity') {
    targetHum = 95.8 + (Math.random() - 0.3) * 1.4;
  } else if (injectedFault === 'low-ions') {
    targetIons = 1040 + (Math.random() - 0.5) * 120;
  } else if (injectedFault === 'high-temp') {
    targetTemp = 29.2 + (Math.random() - 0.3) * 0.9;
  }

  const nextTemp = roundTo(prev.temperature + (targetTemp - prev.temperature) * 0.38, 1);
  const nextHum = roundTo(clamp(prev.humidity + (targetHum - prev.humidity) * 0.42, 30, 99), 1);
  const nextIons = Math.round(clamp(prev.ions + (targetIons - prev.ions) * 0.45, 500, 12000));

  const nextReading: TelemetryReading = {
    timestamp: nowTs,
    label: formatTimeLabel(nowTs, '1H'),
    temperature: nextTemp,
    humidity: nextHum,
    ions: nextIons,
  };

  const next1H = [...station.history1H.slice(1), nextReading];
  const next24H = [...station.history24H.slice(0, -1), nextReading];

  return {
    ...station,
    current: nextReading,
    history1H: next1H,
    history24H: next24H,
  };
}

export function evaluateMetricHealth(
  metric: MetricKey,
  value: number,
  thresholds: ThresholdSettings
): { state: HealthState; label: string; ruleText: string } {
  const t = thresholds[metric];

  if (value >= t.maxCritical) {
    return {
      state: 'critical',
      label: '超上限报警',
      ruleText: `≥ ${t.maxCritical}${t.unit}`,
    };
  }
  if (value <= t.minCritical) {
    return {
      state: 'critical',
      label: '超下限报警',
      ruleText: `≤ ${t.minCritical}${t.unit}`,
    };
  }
  if (value >= t.maxWarning) {
    return {
      state: 'warning',
      label: '偏高预警',
      ruleText: `≥ ${t.maxWarning}${t.unit}`,
    };
  }
  if (value <= t.minWarning) {
    return {
      state: 'warning',
      label: '偏低预警',
      ruleText: `≤ ${t.minWarning}${t.unit}`,
    };
  }

  return {
    state: 'nominal',
    label: '正常',
    ruleText: `${t.minWarning}–${t.maxWarning}${t.unit}`,
  };
}

export function evaluateStationOverallHealth(
  station: StationLiveState,
  thresholds: ThresholdSettings
): HealthState {
  const states: HealthState[] = [
    evaluateMetricHealth('temperature', station.current.temperature, thresholds).state,
    evaluateMetricHealth('humidity', station.current.humidity, thresholds).state,
    evaluateMetricHealth('ions', station.current.ions, thresholds).state,
  ];
  if (states.includes('critical')) return 'critical';
  if (states.includes('warning')) return 'warning';
  return 'nominal';
}

export function getIonGrade(ions: number): { grade: string; description: string } {
  if (ions >= 3000) {
    return { grade: 'I级 · 极清新', description: '溶洞森林康养优级' };
  }
  if (ions >= 2000) {
    return { grade: 'II级 · 很清新', description: '生态空气质量优良' };
  }
  if (ions >= 1000) {
    return { grade: 'III级 · 清新', description: '满足常规游览舒适度' };
  }
  return { grade: 'IV级 · 偏低', description: '建议核查洞内通风流量' };
}

export function createInitialAlarms(nowTs: number = Date.now()): AlarmRecord[] {
  return [
    {
      id: 'alm-seed-1',
      stationId: 's-02',
      stationName: '暗河水廊',
      metric: 'humidity',
      metricLabel: '相对湿度',
      severity: 'warning',
      value: 91.6,
      unit: '%RH',
      thresholdRule: '上限预警 ≥ 91.0%RH',
      message: '暗河瀑布水雾扩散导致栈道局部湿度接近凝露预警线',
      timestamp: nowTs - 42 * 60 * 1000,
      acknowledged: true,
      acknowledgedAt: nowTs - 36 * 60 * 1000,
    },
    {
      id: 'alm-seed-2',
      stationId: 's-04',
      stationName: '翠微平台',
      metric: 'temperature',
      metricLabel: '环境温度',
      severity: 'warning',
      value: 25.8,
      unit: '°C',
      thresholdRule: '上限预警 ≥ 25.5°C',
      message: '山脊观测站午后日照升温触发高温预警阈值',
      timestamp: nowTs - 4 * 60 * 60 * 1000,
      acknowledged: true,
      acknowledgedAt: nowTs - 3.5 * 60 * 60 * 1000,
    },
  ];
}

export function getFaultLabel(fault: FaultScenario): string {
  switch (fault) {
    case 'high-humidity':
      return '洞内凝露高湿异常 (>95%RH)';
    case 'low-ions':
      return '负氧离子浓度骤降 (<1200/cm³)';
    case 'high-temp':
      return '环境温度超限漂移 (>29°C)';
  }
}

export function formatDateTime(ts: number): string {
  const d = new Date(ts);
  const yyyy = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${yyyy}-${mo}-${da} ${hh}:${mm}:${ss}`;
}
