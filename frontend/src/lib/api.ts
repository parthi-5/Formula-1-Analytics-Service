const RAW_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

export interface ApiHealthResponse {
  status: string;
  service: string;
  seasons_supported: string;
  active_cache_items: number;
  historical_cache_items: number;
  gemini_configured: boolean;
}

export interface ApiCalendarRound {
  round: string;
  event_name: string;
  circuit: string;
  date: string;
}

export interface ApiRaceDriver {
  driver_id: string;
  code: string;
  number: string;
  name: string;
  constructor: string;
  grid: number;
  position: string;
}

export interface ApiRaceResultRow {
  driver_id: string;
  code: string;
  number: string;
  name: string;
  constructor: string;
  position: string;
  position_text: string;
  grid: number;
  laps: number;
  time_or_status: string;
  status: string;
  points: number;
  fastest_lap_time: string | null;
}

export interface ApiDriverStandingRow {
  driver_id: string;
  code: string;
  name: string;
  constructor: string;
  position: number;
  points: number;
  wins: number;
}

export interface ApiResultsResponse {
  year: number;
  round: string;
  event_name: string;
  circuit: string;
  date: string;
  results: ApiRaceResultRow[];
  driver_standings: ApiDriverStandingRow[];
}

export interface ApiConstructorStandingRow {
  position: number;
  points: number;
  wins: number;
  constructor_id: string;
  name: string;
  nationality: string;
}

export interface ApiConstructorStandingsResponse {
  year: number;
  available: boolean;
  note: string | null;
  standings: ApiConstructorStandingRow[];
}

export interface ApiSeasonDriverStandingRow {
  position: number;
  points: number;
  wins: number;
  driver_id: string;
  code: string;
  number: string;
  name: string;
  nationality: string;
  constructor: string;
  constructor_id: string;
}

export interface ApiDriverStandingsResponse {
  year: number;
  available: boolean;
  note: string | null;
  standings: ApiSeasonDriverStandingRow[];
}

export interface ApiDriverTelemetryTrace {
  driver_id: string;
  code: string;
  number: string;
  name: string;
  constructor: string;
  lap_time: string;
  lap_time_seconds: number;
  is_synthesized_lap_time: boolean;
  speed_kph: number[];
  elapsed_s: number[];
}

export interface ApiTelemetryCompareResponse {
  year: number;
  round: string;
  event_name: string;
  circuit: string;
  is_reconstructed: boolean;
  data_source: string;
  source_note: string;
  distance_m: number[];
  driver1: ApiDriverTelemetryTrace;
  driver2: ApiDriverTelemetryTrace;
  delta_s: number[];
}

export interface ApiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ApiChatRequest {
  message: string;
  history?: ApiChatMessage[];
  context?: {
    year?: number;
    round_num?: string;
    driver1?: string;
    driver2?: string;
  };
}

export interface ApiChatResponse {
  reply: string;
  sources_used: string[];
  mode: string;
  model: string | null;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
      cache: 'no-store',
    });
  } catch (err) {
    const detail =
      err instanceof Error ? err.message : 'Unable to reach backend API.';
    throw new ApiError(
      `Could not connect to F1 backend at ${API_BASE_URL}. Ensure FastAPI is running (${detail}).`,
      0
    );
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errorBody = (await response.json()) as { detail?: string };
      if (typeof errorBody?.detail === 'string' && errorBody.detail.trim()) {
        message = errorBody.detail;
      }
    } catch {
      // Keep default HTTP status message if response isn't JSON
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export function checkBackendHealth(): Promise<ApiHealthResponse> {
  return requestJson<ApiHealthResponse>('/api/health');
}

export function fetchSeasons(): Promise<number[]> {
  return requestJson<number[]>('/api/seasons');
}

export function fetchCalendar(year: number): Promise<ApiCalendarRound[]> {
  return requestJson<ApiCalendarRound[]>(`/api/calendar/${year}`);
}

export function fetchRaceDrivers(
  year: number,
  roundNum: string
): Promise<ApiRaceDriver[]> {
  return requestJson<ApiRaceDriver[]>(
    `/api/drivers/${year}/${encodeURIComponent(roundNum)}`
  );
}

export function fetchResultsAndStandings(
  year: number,
  roundNum: string
): Promise<ApiResultsResponse> {
  return requestJson<ApiResultsResponse>(
    `/api/results/${year}/${encodeURIComponent(roundNum)}`
  );
}

export function getConstructorStandings(
  year: number
): Promise<ApiConstructorStandingsResponse> {
  return requestJson<ApiConstructorStandingsResponse>(
    `/api/standings/constructors/${year}`
  );
}

export function getDriverStandings(
  year: number
): Promise<ApiDriverStandingsResponse> {
  return requestJson<ApiDriverStandingsResponse>(
    `/api/standings/drivers/${year}`
  );
}

export function compareTelemetry(
  year: number,
  roundNum: string,
  driver1: string,
  driver2: string
): Promise<ApiTelemetryCompareResponse> {
  const params = new URLSearchParams({
    year: String(year),
    round_num: roundNum,
    driver1,
    driver2,
  });
  return requestJson<ApiTelemetryCompareResponse>(
    `/api/telemetry/compare?${params.toString()}`
  );
}

export function sendChatMessage(
  payload: ApiChatRequest
): Promise<ApiChatResponse> {
  return requestJson<ApiChatResponse>('/api/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
