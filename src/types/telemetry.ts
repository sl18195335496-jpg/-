export type MetricKey = 'temperature' | 'humidity' | 'ions';

export type HealthState = 'nominal' | 'warning' | 'critical';

export type TimeRange = '1H' | '24H' | '7D' | '30D';

export type NavSection = 'overview' | 'history' | 'alarms' | 'thresholds';

export interface TelemetryReading {
  timestamp: number;
  label: string;
  temperature: number; // °C
  humidity: number; // %RH
  ions: number; // ions/cm³
}

export interface StationConfig {
  id: string;
  code: string;
  name: string;
  zone: string;
  elevation: string;
  environmentType: 'karst-core' | 'underground-river' | 'forest-canyon' | 'ridge-deck';
  mapX: number; // SVG coordinate 0-1000
  mapY: number; // SVG coordinate 0-460
  baselineTemp: number;
  baselineHumidity: number;
  baselineIons: number;
  tempAmplitude: number;
  humidityAmplitude: number;
  ionsAmplitude: number;
}

export interface StationLiveState {
  config: StationConfig;
  current: TelemetryReading;
  previousHour: TelemetryReading;
  history1H: TelemetryReading[];
  history24H: TelemetryReading[];
  history7D: TelemetryReading[];
  history30D: TelemetryReading[];
  injectedFault: FaultScenario | null;
}

export interface MetricThreshold {
  minWarning: number;
  maxWarning: number;
  minCritical: number;
  maxCritical: number;
  unit: string;
  label: string;
}

export type ThresholdSettings = Record<MetricKey, MetricThreshold>;

export type FaultScenario = 'high-humidity' | 'low-ions' | 'high-temp';

export interface AlarmRecord {
  id: string;
  stationId: string;
  stationName: string;
  metric: MetricKey;
  metricLabel: string;
  severity: 'warning' | 'critical';
  value: number;
  unit: string;
  thresholdRule: string;
  message: string;
  timestamp: number;
  acknowledged: boolean;
  acknowledgedAt?: number;
}
