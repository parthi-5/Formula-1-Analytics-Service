export type EraKey = '2026' | '2022' | '2014' | '2009';

export interface EraAiItem {
  title: string;
  body: string;
}

export interface RegulationEra {
  key: EraKey;
  optionLabel: string;
  pillRange: string;
  pillSummary: string;
  powerUnitHeadline: string;
  powerUnitSubtext: string;
  fuelHeadline: string;
  fuelSubtext: string;
  aeroHeadline: string;
  aeroSubtext: string;
  aiBreakdown: [EraAiItem, EraAiItem, EraAiItem];
}

export interface GlossaryItem {
  id: 'mguk' | 'active-aero' | 'points' | 'override';
  chipLabel: string;
  title: string;
  body: string;
}

export type TeamId =
  | 'mercedes'
  | 'ferrari'
  | 'red-bull'
  | 'mclaren'
  | 'racing-bulls'
  | 'alpine'
  | 'haas'
  | 'audi'
  | 'williams'
  | 'aston-martin'
  | 'cadillac';

export interface DriverSummary {
  name: string;
  num: string;
  code: string;
  wdc: string;
  stats: string;
}

export interface RaceHighlight {
  res: string;
  ai: string;
}

export interface TeamData {
  id: TeamId;
  shortName: string;
  name: string;
  searchKeywords: string;
  color: string;
  accentBarClass: string;
  hoverBorderClass: string;
  hoverTextClass: string;
  wcc: string;
  points: number;
  wins: number;
  principal: string;
  chassis: string;
  pu: string;
  base: string;
  d1: DriverSummary;
  d2: DriverSummary;
  lineage: string[];
  highlights: Record<string, RaceHighlight>;
  baseFinish: [string, string];
  debutYear?: number;
}

export interface CalendarRound {
  id: string;
  name: string;
}

export type PredictorMode = 'pre' | 'post';
export type WeatherCondition = 'dry' | 'mixed' | 'wet';
export type GridOverride = 'default' | 'swap' | 'penalty';

export interface Contender {
  id: string;
  driver: string;
  team: string;
  color: string;
  baseScore: number;
  wetSkill: number;
  chaosFactor: number;
}

export interface ContenderResult extends Contender {
  score: number;
  winPct: number;
  podPct: number;
}

export type TireCompound = 'S' | 'M' | 'H' | 'I' | 'W';

export interface LapStint {
  compound: TireCompound;
  startLap: number;
  endLap: number;
  avgPace: string;
}

export interface SectorMetric {
  label: string;
  time: string;
  delta: string;
  status: 'positive' | 'neutral' | 'negative';
}

export interface DriverTelemetryPoint {
  lap: number;
  speedKph: number;
  throttlePct: number;
  brakePct: number;
}

export interface DriverWeekendProfile {
  code: string;
  name: string;
  number: string;
  teamId: TeamId;
  teamName: string;
  teamColor: string;
  qualifyingPos: string;
  finishPos: string;
  bestLap: string;
  topSpeedKph: number;
  pointsEarned: number;
  sectors: SectorMetric[];
  stints: LapStint[];
  telemetry: DriverTelemetryPoint[];
  aiSummary: string;
}
