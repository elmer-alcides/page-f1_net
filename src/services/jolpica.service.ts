import type {
  CalendarRace,
  ConstructorStanding,
  DriverRaceResult,
  DriverStanding,
} from '@/types/f1';
import {
  getCircuitTrackAsset,
  getCountryCodeFromCountry,
  getCountryCodeFromNationality,
  getTeamMeta,
  resolveTeamSlug,
} from './f1-registry';

const JOLPICA_BASE = 'https://api.jolpi.ca/ergast/f1/current';
const CACHE_TTL_MS = 5 * 60 * 1000;

interface CacheEntry<T> {
  timestamp: number;
  data: T;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

async function cachedFetchJson<T>(url: string): Promise<T> {
  const now = Date.now();
  const memHit = memoryCache.get(url) as CacheEntry<T> | undefined;
  if (memHit && now - memHit.timestamp < CACHE_TTL_MS) {
    return memHit.data;
  }

  if (typeof sessionStorage !== 'undefined') {
    const raw = sessionStorage.getItem(`f1net:${url}`);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as CacheEntry<T>;
        if (now - parsed.timestamp < CACHE_TTL_MS) {
          memoryCache.set(url, parsed);
          return parsed.data;
        }
      } catch {
        // Ignore corrupted sessionStorage cache
      }
    }
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Jolpica API error ${res.status} for ${url}`);
  }
  const data = (await res.json()) as T;
  const entry: CacheEntry<T> = { timestamp: now, data };
  memoryCache.set(url, entry);
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(`f1net:${url}`, JSON.stringify(entry));
    } catch {
      // Ignore quota errors
    }
  }
  return data;
}

interface JolpicaDriverStandingRaw {
  position?: string;
  points: string;
  wins: string;
  Driver: {
    driverId: string;
    permanentNumber?: string;
    code?: string;
    givenName: string;
    familyName: string;
    dateOfBirth: string;
    nationality: string;
  };
  Constructors: Array<{ constructorId: string; name: string; nationality: string }>;
}

interface JolpicaConstructorStandingRaw {
  position?: string;
  points: string;
  wins: string;
  Constructor: {
    constructorId: string;
    name: string;
    nationality: string;
  };
}

interface JolpicaRaceRaw {
  round: string;
  raceName: string;
  date: string;
  time?: string;
  Circuit: {
    circuitId: string;
    circuitName: string;
    Location: { locality: string; country: string };
  };
  Results?: Array<{
    grid: string;
    position?: string;
    positionText: string;
    points: string;
    status: string;
    Driver: { driverId: string; familyName: string; code?: string };
    Constructor: { name: string };
  }>;
}

export async function fetchDriverStandings(): Promise<{ season: string; standings: DriverStanding[] }> {
  const json = await cachedFetchJson<{
    MRData: {
      StandingsTable: {
        season: string;
        StandingsLists: Array<{ DriverStandings: JolpicaDriverStandingRaw[] }>;
      };
    };
  }>(`${JOLPICA_BASE}/driverStandings.json`);

  const list = json.MRData.StandingsTable.StandingsLists[0]?.DriverStandings ?? [];
  const standings: DriverStanding[] = list.map((item, idx) => {
    const teamName = item.Constructors[0]?.name ?? 'Mercedes';
    const meta = getTeamMeta(teamName);
    const code = item.Driver.code || item.Driver.familyName.slice(0, 3).toUpperCase();
    return {
      position: Number(item.position ?? idx + 1),
      points: Number(item.points),
      wins: Number(item.wins),
      driverId: item.Driver.driverId,
      code,
      permanentNumber: item.Driver.permanentNumber ?? '',
      givenName: item.Driver.givenName,
      familyName: item.Driver.familyName,
      dateOfBirth: item.Driver.dateOfBirth,
      nationality: item.Driver.nationality,
      countryCode: getCountryCodeFromNationality(item.Driver.nationality),
      teamName,
      teamSlug: meta.slug,
      teamColor: meta.color,
      headshotUrl: null,
    };
  });

  return {
    season: json.MRData.StandingsTable.season || String(new Date().getFullYear()),
    standings,
  };
}

export async function fetchConstructorStandings(drivers: DriverStanding[]): Promise<ConstructorStanding[]> {
  const json = await cachedFetchJson<{
    MRData: {
      StandingsTable: {
        StandingsLists: Array<{ ConstructorStandings: JolpicaConstructorStandingRaw[] }>;
      };
    };
  }>(`${JOLPICA_BASE}/constructorStandings.json`);

  const list = json.MRData.StandingsTable.StandingsLists[0]?.ConstructorStandings ?? [];
  return list.map((item, idx) => {
    const slug = resolveTeamSlug(item.Constructor.name);
    const meta = getTeamMeta(item.Constructor.name);
    return {
      position: Number(item.position ?? idx + 1),
      points: Number(item.points),
      wins: Number(item.wins),
      constructorId: item.Constructor.constructorId,
      name: item.Constructor.name,
      nationality: item.Constructor.nationality,
      countryCode: getCountryCodeFromNationality(item.Constructor.nationality),
      teamSlug: slug,
      meta,
      drivers: drivers.filter((d) => d.teamSlug === slug).slice(0, 2),
    };
  });
}

export async function fetchCalendarRaces(): Promise<CalendarRace[]> {
  const [calendarRes, winnersRes] = await Promise.all([
    cachedFetchJson<{ MRData: { RaceTable: { Races: JolpicaRaceRaw[] } } }>(`${JOLPICA_BASE}.json`),
    cachedFetchJson<{ MRData: { RaceTable: { Races: JolpicaRaceRaw[] } } }>(`${JOLPICA_BASE}/results/1.json`).catch(
      () => ({ MRData: { RaceTable: { Races: [] } } }),
    ),
  ]);

  const winnersByRound = new Map<number, CalendarRace['winner']>();
  for (const race of winnersRes.MRData.RaceTable.Races) {
    const win = race.Results?.[0];
    if (!win) continue;
    const meta = getTeamMeta(win.Constructor.name);
    winnersByRound.set(Number(race.round), {
      driverId: win.Driver.driverId,
      familyName: win.Driver.familyName,
      code: win.Driver.code || win.Driver.familyName.slice(0, 3).toUpperCase(),
      teamName: win.Constructor.name,
      teamSlug: meta.slug,
      teamColor: meta.color,
    });
  }

  const now = Date.now();
  let assignedNext = false;

  return calendarRes.MRData.RaceTable.Races.map((race) => {
    const round = Number(race.round);
    const winner = winnersByRound.get(round);
    const raceTimeMs = new Date(`${race.date}T${race.time || '14:00:00Z'}`).getTime();
    let status: CalendarRace['status'] = 'upcoming';

    if (winner) {
      status = 'completed';
    } else if (!assignedNext && raceTimeMs >= now) {
      status = 'next';
      assignedNext = true;
    }

    const trackAsset = getCircuitTrackAsset(race.Circuit.circuitId, race.Circuit.Location.country);
    return {
      round,
      raceName: race.raceName,
      circuitId: race.Circuit.circuitId,
      circuitName: race.Circuit.circuitName,
      locality: race.Circuit.Location.locality,
      country: race.Circuit.Location.country,
      countryCode: getCountryCodeFromCountry(race.Circuit.Location.country),
      date: race.date,
      time: race.time || '14:00:00Z',
      circuitImageUrl: trackAsset.url,
      invertCircuit: trackAsset.invert,
      status,
      winner,
    };
  });
}

export async function fetchDriverSeasonResults(driverId: string): Promise<DriverRaceResult[]> {
  const json = await cachedFetchJson<{ MRData: { RaceTable: { Races: JolpicaRaceRaw[] } } }>(
    `${JOLPICA_BASE}/drivers/${encodeURIComponent(driverId)}/results.json`,
  );

  return json.MRData.RaceTable.Races.map((race) => {
    const res = race.Results?.[0];
    return {
      round: Number(race.round),
      raceName: race.raceName,
      circuitName: race.Circuit.circuitName,
      locality: race.Circuit.Location.locality,
      country: race.Circuit.Location.country,
      date: race.date,
      grid: Number(res?.grid ?? 0),
      position: res?.position ? Number(res.position) : null,
      positionText: res?.positionText ?? '—',
      points: Number(res?.points ?? 0),
      status: res?.status ?? '',
    };
  });
}
