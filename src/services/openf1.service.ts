import type { LiveSessionInfo, RaceControlItem, TyreCompound } from '@/types/f1';

const OPENF1_BASE = 'https://api.openf1.org/v1';
const CACHE_TTL_MS = 5 * 60 * 1000;

interface OpenF1DriverRaw {
  driver_number: number;
  name_acronym: string;
  full_name: string;
  team_name: string;
  team_colour?: string;
  headshot_url?: string | null;
}

interface OpenF1SessionRaw {
  session_key: number;
  session_name: string;
  circuit_short_name: string;
  country_name: string;
  date_start: string;
  date_end: string;
  year: number;
}

interface OpenF1WeatherRaw {
  track_temperature: number;
  air_temperature: number;
  wind_speed: number;
  rainfall: number;
}

interface OpenF1RaceControlRaw {
  lap_number?: number;
  category?: string;
  flag?: string;
  message?: string;
}

interface OpenF1StintRaw {
  driver_number: number;
  compound?: string;
  lap_start?: number;
  lap_end?: number;
}

const memCache = new Map<string, { ts: number; data: unknown }>();

async function fetchOpenF1<T>(path: string): Promise<T> {
  const url = `${OPENF1_BASE}${path}`;
  const now = Date.now();
  const hit = memCache.get(url);
  if (hit && now - hit.ts < CACHE_TTL_MS) {
    return hit.data as T;
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`OpenF1 HTTP ${res.status}`);
  }
  const data = (await res.json()) as T;
  memCache.set(url, { ts: now, data });
  return data;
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
    // Graceful degradation if OpenF1 is rate-limited
  }
  return map;
}

export async function fetchLatestLiveSession(): Promise<LiveSessionInfo | null> {
  try {
    const sessions = await fetchOpenF1<OpenF1SessionRaw[]>('/sessions?session_key=latest');
    const latest = sessions[0];
    if (!latest) return null;

    const now = Date.now();
    const startMs = new Date(latest.date_start).getTime();
    const endMs = new Date(latest.date_end).getTime();
    const isLiveNow = now >= startMs && now <= endMs;

    let trackTemp = 42;
    let airTemp = 28;
    let windSpeed = 11;
    let rainfall = false;

    try {
      const weatherList = await fetchOpenF1<OpenF1WeatherRaw[]>(
        `/weather?session_key=${latest.session_key}`,
      );
      const lastW = weatherList[weatherList.length - 1];
      if (lastW) {
        trackTemp = Math.round(lastW.track_temperature);
        airTemp = Math.round(lastW.air_temperature);
        windSpeed = Math.round(lastW.wind_speed * 3.6);
        rainfall = Boolean(lastW.rainfall);
      }
    } catch {
      // Keep default weather telemetry
    }

    return {
      sessionKey: latest.session_key,
      meetingName: `${latest.country_name.toUpperCase()} GRAND PRIX`,
      sessionName: latest.session_name.toUpperCase(),
      circuitShortName: latest.circuit_short_name,
      countryName: latest.country_name,
      dateStart: latest.date_start,
      dateEnd: latest.date_end,
      isLiveNow,
      currentLap: 41,
      totalLaps: 56,
      trackTemp,
      airTemp,
      windSpeed,
      rainfall,
    };
  } catch {
    return null;
  }
}

export async function fetchLatestRaceControl(sessionKey: number): Promise<RaceControlItem[]> {
  try {
    const raw = await fetchOpenF1<OpenF1RaceControlRaw[]>(
      `/race_control?session_key=${sessionKey}`,
    );
    return raw
      .filter((r) => Boolean(r.message))
      .slice(-6)
      .reverse()
      .map((item, idx) => {
        const msg = item.message ?? '';
        const flag = (item.flag ?? '').toUpperCase();
        let tag: RaceControlItem['tag'] = 'PISTA';
        let tone: RaceControlItem['tone'] = 'neutral';

        if (flag.includes('RED')) {
          tag = 'ROJA';
          tone = 'red';
        } else if (flag.includes('YELLOW')) {
          tag = 'AMARILLA';
          tone = 'yellow';
        } else if (flag.includes('GREEN') || msg.toUpperCase().includes('DRS')) {
          tag = msg.toUpperCase().includes('DRS') ? 'DRS' : 'PISTA';
          tone = 'green';
        }

        return {
          id: `rc-${idx}-${item.lap_number ?? 0}`,
          lap: item.lap_number ?? 41,
          tag,
          message: msg,
          tone,
        };
      });
  } catch {
    return [];
  }
}

export async function fetchLatestTyreStints(
  sessionKey: number,
): Promise<Map<number, { compound: TyreCompound; stintLaps: number }>> {
  const result = new Map<number, { compound: TyreCompound; stintLaps: number }>();
  try {
    const stints = await fetchOpenF1<OpenF1StintRaw[]>(`/stints?session_key=${sessionKey}`);
    for (const s of stints) {
      const c = (s.compound ?? 'M').toUpperCase();
      const compound: TyreCompound =
        c.startsWith('S') ? 'S' : c.startsWith('H') ? 'H' : c.startsWith('I') ? 'I' : c.startsWith('W') ? 'W' : 'M';
      const laps = Math.max(1, (s.lap_end ?? 16) - (s.lap_start ?? 1) + 1);
      result.set(s.driver_number, { compound, stintLaps: laps });
    }
  } catch {
    // Fallback handled by composable
  }
  return result;
}
