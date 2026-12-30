import type {
  CarTrackLocation,
  CircuitCorner,
  CircuitGeometry,
  CircuitMarshalSector,
  FlagStatus,
  LiveSessionInfo,
  RaceControlItem,
  TyreCompound,
} from '@/types/f1';
import { idbGet, idbSet } from './idb-cache';

const OPENF1_BASE = 'https://api.openf1.org/v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h for completed historical sessions in IndexedDB
const SESSION_META_TTL_MS = 60 * 1000; // 1m for checking if a session is currently live
const LIVE_CACHE_TTL_MS = 4 * 1000;

// OpenF1 public tier allows 3 req/s; pace calls slightly under that to avoid HTTP 429
const DEFAULT_OPENF1_GAP_MS =
  typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test' ? 0 : 360;

let openF1GapMs = DEFAULT_OPENF1_GAP_MS;
let openF1Queue: Promise<void> = Promise.resolve();
let lastOpenF1CallAt = 0;

export function setOpenF1RateLimitMs(ms: number): void {
  openF1GapMs = Math.max(0, ms);
}

export function clearOpenF1Cache(): void {
  memCache.clear();
  inFlight.clear();
}

export interface OpenF1DriverRaw {
  driver_number: number;
  name_acronym: string;
  full_name: string;
  first_name?: string;
  last_name?: string;
  team_name?: string;
  team_colour?: string;
  headshot_url?: string | null;
}

interface OpenF1SessionRaw {
  session_key: number;
  meeting_key: number;
  session_name: string;
  circuit_short_name: string;
  country_name: string;
  date_start: string;
  date_end: string;
  year: number;
}

interface OpenF1MeetingRaw {
  meeting_key: number;
  meeting_name: string;
  circuit_short_name?: string;
  country_name?: string;
  circuit_info_url?: string | null;
}

interface OpenF1WeatherRaw {
  track_temperature: number;
  air_temperature: number;
  wind_speed: number;
  rainfall: number;
}

export interface OpenF1RaceControlRaw {
  date?: string;
  lap_number?: number | null;
  sector?: number | null;
  category?: string;
  flag?: string | null;
  message?: string;
}

interface OpenF1StintRaw {
  driver_number: number;
  stint_number?: number;
  compound?: string | null;
  lap_start?: number | null;
  lap_end?: number | null;
  tyre_age_at_start?: number | null;
}

export interface OpenF1SessionResultRaw {
  position: number | null;
  driver_number: number;
  number_of_laps: number | null;
  points?: number;
  dnf: boolean;
  dns: boolean;
  dsq: boolean;
  duration?: number | number[] | null;
  gap_to_leader?: number | string | Array<number | string | null> | null;
}

export interface OpenF1LapRaw {
  driver_number: number;
  lap_number: number;
  date_start?: string | null;
  lap_duration?: number | null;
  i1_speed?: number | null;
  i2_speed?: number | null;
  st_speed?: number | null;
}

export interface OpenF1PositionRaw {
  date: string;
  driver_number: number;
  position: number;
}

export interface OpenF1IntervalRaw {
  date: string;
  driver_number: number;
  gap_to_leader: number | string | null;
  interval: number | string | null;
}

interface OpenF1LocationRaw {
  date: string;
  driver_number: number;
  x: number;
  y: number;
}

export interface OpenF1StintSummary {
  compound: TyreCompound | null;
  lapStart: number | null;
  lapEnd: number | null;
  tyreAgeAtStart: number;
}

interface MultiViewerCornerRaw {
  number?: number;
  angle?: number;
  trackPosition?: { x?: number; y?: number };
}

interface MultiViewerMarshalRaw {
  number?: number;
  trackPosition?: { x?: number; y?: number };
}

interface MultiViewerCircuitRaw {
  x?: number[];
  y?: number[];
  rotation?: number;
  corners?: MultiViewerCornerRaw[];
  marshalSectors?: MultiViewerMarshalRaw[];
  miniSectorsIndexes?: number[];
}

interface CacheEntry<T> {
  ts: number;
  data: T;
}

const memCache = new Map<string, CacheEntry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function enqueueOpenF1<T>(task: () => Promise<T>): Promise<T> {
  const run = openF1Queue.then(async () => {
    if (openF1GapMs > 0) {
      const wait = Math.max(0, lastOpenF1CallAt + openF1GapMs - Date.now());
      if (wait > 0) {
        await sleep(wait);
      }
    }
    lastOpenF1CallAt = Date.now();
    return task();
  });
  openF1Queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function fetchWithRetry(url: string, isOpenF1: boolean, maxRetries = 3): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const res = isOpenF1 ? await enqueueOpenF1(() => fetch(url)) : await fetch(url);
    if (res.status !== 429 || attempt === maxRetries) {
      return res;
    }
    const retryAfterSec = Number(res.headers?.get('Retry-After'));
    const backoffMs =
      Number.isFinite(retryAfterSec) && retryAfterSec > 0
        ? retryAfterSec * 1000
        : (openF1GapMs > 0 ? 700 : 10) * Math.pow(2, attempt);
    await sleep(backoffMs);
  }
  throw new Error(`HTTP 429 for ${url}`);
}

async function fetchJsonCached<T>(
  url: string,
  ttlMs = CACHE_TTL_MS,
  options: { persist?: boolean; isOpenF1?: boolean } = {},
): Promise<T> {
  const { persist = true, isOpenF1 = false } = options;
  const now = Date.now();

  const memHit = memCache.get(url);
  if (memHit && now - memHit.ts < ttlMs) {
    return memHit.data as T;
  }

  const pending = inFlight.get(url);
  if (pending) {
    return pending as Promise<T>;
  }

  const promise = (async () => {
    if (persist) {
      const stored = await idbGet<T>(url, ttlMs);
      if (stored !== null) {
        memCache.set(url, { ts: Date.now(), data: stored });
        return stored;
      }
    }

    const res = await fetchWithRetry(url, isOpenF1);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    const data = (await res.json()) as T;
    memCache.set(url, { ts: Date.now(), data });
    if (persist) {
      void idbSet(url, data);
    }
    return data;
  })().finally(() => {
    inFlight.delete(url);
  });

  inFlight.set(url, promise);
  return promise;
}

async function fetchOpenF1<T>(
  path: string,
  ttlMs = CACHE_TTL_MS,
  persist = true,
): Promise<T> {
  return fetchJsonCached<T>(`${OPENF1_BASE}${path}`, ttlMs, {
    persist,
    isOpenF1: true,
  });
}

export async function fetchOpenF1Headshots(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  try {
    const drivers = await fetchOpenF1<OpenF1DriverRaw[]>('/drivers?session_key=latest');
    for (const d of drivers) {
      if (d.headshot_url) {
        if (d.name_acronym) map.set(d.name_acronym.toUpperCase(), d.headshot_url);
        if (d.driver_number) map.set(String(d.driver_number), d.headshot_url);
      }
    }
  } catch {
    // Graceful degradation if OpenF1 is unavailable
  }
  return map;
}

export async function fetchLatestLiveSession(): Promise<LiveSessionInfo | null> {
  try {
    const sessions = await fetchOpenF1<OpenF1SessionRaw[]>(
      '/sessions?session_key=latest',
      SESSION_META_TTL_MS,
      true,
    );
    const latest = sessions[0];
    if (!latest) return null;

    const now = Date.now();
    const startMs = new Date(latest.date_start).getTime();
    const endMs = new Date(latest.date_end).getTime();
    const isLiveNow = now >= startMs && now <= endMs;

    const [meetingList, weatherList] = await Promise.all([
      fetchOpenF1<OpenF1MeetingRaw[]>(
        `/meetings?meeting_key=${latest.meeting_key}`,
        CACHE_TTL_MS,
        true,
      ).catch(() => []),
      fetchOpenF1<OpenF1WeatherRaw[]>(
        `/weather?session_key=${latest.session_key}`,
        isLiveNow ? LIVE_CACHE_TTL_MS : CACHE_TTL_MS,
        !isLiveNow,
      ).catch(() => []),
    ]);

    const meeting = meetingList[0];
    const lastW = weatherList[weatherList.length - 1];

    return {
      sessionKey: latest.session_key,
      meetingKey: latest.meeting_key,
      meetingName: (meeting?.meeting_name || `${latest.country_name} Grand Prix`).toUpperCase(),
      sessionName: latest.session_name.toUpperCase(),
      circuitShortName: meeting?.circuit_short_name || latest.circuit_short_name,
      countryName: meeting?.country_name || latest.country_name,
      circuitInfoUrl: meeting?.circuit_info_url ?? null,
      dateStart: latest.date_start,
      dateEnd: latest.date_end,
      isLiveNow,
      currentLap: null,
      totalLaps: null,
      trackTemp: lastW ? Math.round(lastW.track_temperature) : null,
      airTemp: lastW ? Math.round(lastW.air_temperature) : null,
      windSpeed: lastW ? Math.round(lastW.wind_speed * 3.6) : null,
      rainfall: lastW ? Boolean(lastW.rainfall) : null,
    };
  } catch {
    return null;
  }
}

export async function fetchCircuitGeometry(circuitInfoUrl: string): Promise<CircuitGeometry | null> {
  try {
    const raw = await fetchJsonCached<MultiViewerCircuitRaw>(circuitInfoUrl, CACHE_TTL_MS, {
      persist: true,
      isOpenF1: false,
    });
    if (!Array.isArray(raw.x) || !Array.isArray(raw.y) || raw.x.length < 10) {
      return null;
    }

    const corners: CircuitCorner[] = Array.isArray(raw.corners)
      ? raw.corners
          .filter(
            (c) =>
              typeof c.number === 'number' &&
              typeof c.trackPosition?.x === 'number' &&
              typeof c.trackPosition?.y === 'number',
          )
          .map((c) => ({
            number: c.number!,
            x: c.trackPosition!.x!,
            y: c.trackPosition!.y!,
            angle: typeof c.angle === 'number' ? c.angle : 0,
          }))
      : [];

    const marshalSectors: CircuitMarshalSector[] = Array.isArray(raw.marshalSectors)
      ? raw.marshalSectors
          .filter(
            (m) =>
              typeof m.number === 'number' &&
              typeof m.trackPosition?.x === 'number' &&
              typeof m.trackPosition?.y === 'number',
          )
          .map((m) => ({
            number: m.number!,
            x: m.trackPosition!.x!,
            y: m.trackPosition!.y!,
          }))
      : [];

    const miniSectorsIndexes = Array.isArray(raw.miniSectorsIndexes)
      ? raw.miniSectorsIndexes.filter((n) => typeof n === 'number')
      : [];

    return {
      x: raw.x,
      y: raw.y,
      rotation: typeof raw.rotation === 'number' ? raw.rotation : 0,
      corners,
      marshalSectors,
      miniSectorsIndexes,
    };
  } catch {
    return null;
  }
}

export async function fetchSessionDrivers(sessionKey: number): Promise<OpenF1DriverRaw[]> {
  try {
    return await fetchOpenF1<OpenF1DriverRaw[]>(
      `/drivers?session_key=${sessionKey}`,
      CACHE_TTL_MS,
      true,
    );
  } catch {
    return [];
  }
}

export async function fetchSessionResult(
  sessionKey: number,
  isLiveNow = false,
): Promise<OpenF1SessionResultRaw[]> {
  try {
    return await fetchOpenF1<OpenF1SessionResultRaw[]>(
      `/session_result?session_key=${sessionKey}`,
      isLiveNow ? LIVE_CACHE_TTL_MS : CACHE_TTL_MS,
      !isLiveNow,
    );
  } catch {
    return [];
  }
}

export async function fetchSessionLaps(
  sessionKey: number,
  isLiveNow = false,
): Promise<OpenF1LapRaw[]> {
  try {
    return await fetchOpenF1<OpenF1LapRaw[]>(
      `/laps?session_key=${sessionKey}`,
      isLiveNow ? LIVE_CACHE_TTL_MS : CACHE_TTL_MS,
      !isLiveNow, // Persisted in IndexedDB for instant subsequent loads
    );
  } catch {
    return [];
  }
}

export async function fetchSessionPositionsTimeline(
  sessionKey: number,
  isLiveNow = false,
): Promise<OpenF1PositionRaw[]> {
  try {
    return await fetchOpenF1<OpenF1PositionRaw[]>(
      `/position?session_key=${sessionKey}`,
      isLiveNow ? LIVE_CACHE_TTL_MS : CACHE_TTL_MS,
      !isLiveNow, // ~70 KB — persisted in IndexedDB
    );
  } catch {
    return [];
  }
}

export async function fetchLatestPositions(
  sessionKey: number,
  isLiveNow = false,
): Promise<Map<number, number>> {
  const map = new Map<number, number>();
  const raw = await fetchSessionPositionsTimeline(sessionKey, isLiveNow);
  for (const item of raw) {
    map.set(item.driver_number, item.position);
  }
  return map;
}

export async function fetchIntervalsWindow(
  sessionKey: number,
  startIso: string,
  endIso: string,
  isLiveNow = false,
): Promise<OpenF1IntervalRaw[]> {
  try {
    return await fetchOpenF1<OpenF1IntervalRaw[]>(
      `/intervals?session_key=${sessionKey}&date>=${encodeURIComponent(startIso)}&date<=${encodeURIComponent(endIso)}`,
      isLiveNow ? LIVE_CACHE_TTL_MS : CACHE_TTL_MS,
      !isLiveNow,
    );
  } catch {
    return [];
  }
}

export async function fetchLatestIntervals(
  sessionKey: number,
  isLiveNow = false,
): Promise<Map<number, { gapToLeader: number | string | null; interval: number | string | null }>> {
  const map = new Map<
    number,
    { gapToLeader: number | string | null; interval: number | string | null }
  >();
  try {
    const raw = await fetchOpenF1<OpenF1IntervalRaw[]>(
      `/intervals?session_key=${sessionKey}`,
      isLiveNow ? LIVE_CACHE_TTL_MS : CACHE_TTL_MS,
      false,
    );
    for (const item of raw) {
      map.set(item.driver_number, {
        gapToLeader: item.gap_to_leader,
        interval: item.interval,
      });
    }
  } catch {
    // Graceful degradation
  }
  return map;
}

export function deriveFlagStatusFromRaceControl(raw: OpenF1RaceControlRaw[]): FlagStatus {
  for (let i = raw.length - 1; i >= 0; i -= 1) {
    const item = raw[i];
    const flag = (item.flag ?? '').toUpperCase();
    const cat = (item.category ?? '').toUpperCase();
    const msg = (item.message ?? '').toUpperCase();

    if (flag.includes('RED')) return 'red';
    if (flag.includes('YELLOW') || cat === 'SAFETYCAR' || msg.includes('SAFETY CAR')) {
      return 'yellow';
    }
    if (flag.includes('GREEN') || flag.includes('CLEAR') || flag.includes('CHEQUERED')) {
      return 'green';
    }
  }
  return 'green';
}

export function deriveActiveYellowSectors(raw: OpenF1RaceControlRaw[]): number[] {
  const active = new Set<number>();
  for (const item of raw) {
    const flag = (item.flag ?? '').toUpperCase();
    const sector = typeof item.sector === 'number' ? item.sector : null;
    if (flag.includes('YELLOW') && sector !== null) {
      active.add(sector);
    } else if ((flag.includes('CLEAR') || flag.includes('GREEN')) && sector !== null) {
      active.delete(sector);
    } else if (flag.includes('GREEN') && sector === null) {
      active.clear();
    } else if (flag.includes('CHEQUERED')) {
      active.clear();
    }
  }
  return [...active];
}

export function mapRaceControlItem(
  item: OpenF1RaceControlRaw,
  sessionKey: number,
  idx: number,
): RaceControlItem {
  const msg = item.message ?? '';
  const flag = (item.flag ?? '').toUpperCase();
  const cat = (item.category ?? '').toUpperCase();
  let tag: RaceControlItem['tag'] = 'PISTA';
  let tone: RaceControlItem['tone'] = 'neutral';

  if (flag.includes('RED')) {
    tag = 'ROJA';
    tone = 'red';
  } else if (cat === 'SAFETYCAR' || msg.toUpperCase().includes('SAFETY CAR')) {
    tag = 'SC';
    tone = 'yellow';
  } else if (flag.includes('YELLOW')) {
    tag = 'AMARILLA';
    tone = 'yellow';
  } else if (msg.toUpperCase().includes('DRS')) {
    tag = 'DRS';
    tone = 'green';
  } else if (flag.includes('GREEN') || flag.includes('CLEAR')) {
    tag = 'PISTA';
    tone = 'green';
  } else if (msg.toUpperCase().includes('PIT')) {
    tag = 'BOXES';
    tone = 'neutral';
  }

  return {
    id: `rc-${sessionKey}-${idx}-${item.date ?? ''}`,
    lap: typeof item.lap_number === 'number' ? item.lap_number : null,
    sector: typeof item.sector === 'number' ? item.sector : null,
    date: item.date ?? null,
    flag: item.flag ?? null,
    tag,
    message: msg,
    tone,
  };
}

export async function fetchSessionRaceControlTimeline(
  sessionKey: number,
  isLiveNow = false,
): Promise<OpenF1RaceControlRaw[]> {
  try {
    return await fetchOpenF1<OpenF1RaceControlRaw[]>(
      `/race_control?session_key=${sessionKey}`,
      isLiveNow ? LIVE_CACHE_TTL_MS : CACHE_TTL_MS,
      !isLiveNow,
    );
  } catch {
    return [];
  }
}

export async function fetchLatestRaceControl(
  sessionKey: number,
  isLiveNow = false,
): Promise<{ items: RaceControlItem[]; flagStatus: FlagStatus; yellowSectors: number[] }> {
  const raw = await fetchSessionRaceControlTimeline(sessionKey, isLiveNow);
  const flagStatus = deriveFlagStatusFromRaceControl(raw);
  const yellowSectors = deriveActiveYellowSectors(raw);
  const items = raw
    .filter((r) => Boolean(r.message))
    .slice(-8)
    .reverse()
    .map((item, idx) => mapRaceControlItem(item, sessionKey, idx));
  return { items, flagStatus, yellowSectors };
}

function parseCompound(raw?: string | null): TyreCompound | null {
  const c = (raw ?? '').toUpperCase();
  if (c.startsWith('SOFT')) return 'S';
  if (c.startsWith('MED')) return 'M';
  if (c.startsWith('HARD')) return 'H';
  if (c.startsWith('INT')) return 'I';
  if (c.startsWith('WET')) return 'W';
  return null;
}

export async function fetchSessionStintsTimeline(
  sessionKey: number,
  isLiveNow = false,
): Promise<Map<number, OpenF1StintSummary[]>> {
  const map = new Map<number, OpenF1StintSummary[]>();
  try {
    const raw = await fetchOpenF1<OpenF1StintRaw[]>(
      `/stints?session_key=${sessionKey}`,
      isLiveNow ? LIVE_CACHE_TTL_MS : CACHE_TTL_MS,
      !isLiveNow,
    );
    for (const s of raw) {
      let list = map.get(s.driver_number);
      if (!list) {
        list = [];
        map.set(s.driver_number, list);
      }
      list.push({
        compound: parseCompound(s.compound),
        lapStart: typeof s.lap_start === 'number' ? s.lap_start : null,
        lapEnd: typeof s.lap_end === 'number' ? s.lap_end : null,
        tyreAgeAtStart: typeof s.tyre_age_at_start === 'number' ? s.tyre_age_at_start : 0,
      });
    }
  } catch {
    // Graceful degradation
  }
  return map;
}

export async function fetchLatestTyreStints(
  sessionKey: number,
  isLiveNow = false,
): Promise<Map<number, OpenF1StintSummary>> {
  const all = await fetchSessionStintsTimeline(sessionKey, isLiveNow);
  const latest = new Map<number, OpenF1StintSummary>();
  for (const [driverNum, list] of all.entries()) {
    if (list.length > 0) {
      latest.set(driverNum, list[list.length - 1]);
    }
  }
  return latest;
}

export async function fetchLocationSamples(
  sessionKey: number,
  startIso: string,
  endIso: string,
  isLiveNow = false,
): Promise<CarTrackLocation[]> {
  try {
    const raw = await fetchOpenF1<OpenF1LocationRaw[]>(
      `/location?session_key=${sessionKey}&date>=${encodeURIComponent(startIso)}&date<=${encodeURIComponent(endIso)}`,
      isLiveNow ? LIVE_CACHE_TTL_MS : CACHE_TTL_MS,
      !isLiveNow, // Persisted in IndexedDB by lap window!
    );
    return raw
      .filter((p) => typeof p.x === 'number' && typeof p.y === 'number' && (p.x !== 0 || p.y !== 0))
      .map((p) => ({
        driverNumber: p.driver_number,
        x: p.x,
        y: p.y,
        date: p.date,
      }));
  } catch {
    return [];
  }
}
