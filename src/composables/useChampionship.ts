import { computed, ref } from 'vue';
import type { CalendarRace, ConstructorStanding, DriverStanding } from '@/types/f1';
import {
  fetchCalendarRaces,
  fetchConstructorStandings,
  fetchDriverStandings,
} from '@/services/jolpica.service';
import { fetchOpenF1Headshots } from '@/services/openf1.service';
import { getDriverPortraitUrl } from '@/services/f1-registry';
import { useSeasonTheme } from './useSeasonTheme';

const SNAPSHOT_KEY = 'f1net:v2:championship-snapshot';

interface ChampionshipSnapshot {
  season: string;
  drivers: DriverStanding[];
  constructors: ConstructorStanding[];
  calendar: CalendarRace[];
}

function readSnapshot(): ChampionshipSnapshot | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ChampionshipSnapshot;
    if (
      parsed &&
      Array.isArray(parsed.drivers) &&
      parsed.drivers.length > 0 &&
      Array.isArray(parsed.calendar)
    ) {
      return parsed;
    }
  } catch {
    // Ignore corrupted snapshot
  }
  return null;
}

function writeSnapshot(snapshot: ChampionshipSnapshot): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors
  }
}

const initialSnapshot = readSnapshot();

const season = ref(initialSnapshot?.season ?? String(new Date().getFullYear()));
const drivers = ref<DriverStanding[]>(initialSnapshot?.drivers ?? []);
const constructors = ref<ConstructorStanding[]>(initialSnapshot?.constructors ?? []);
const calendar = ref<CalendarRace[]>(initialSnapshot?.calendar ?? []);
const loading = ref(!initialSnapshot);
const error = ref<string | null>(null);
const initialized = ref(false);

if (initialSnapshot?.drivers[0]) {
  useSeasonTheme().setLeaderAccent(initialSnapshot.drivers[0].teamColor);
}

export function useChampionship() {
  const { setLeaderAccent } = useSeasonTheme();

  async function loadChampionshipData(force = false) {
    if (initialized.value && !force) return;
    const hasExistingData = drivers.value.length > 0;
    if (!hasExistingData) {
      loading.value = true;
    }
    error.value = null;

    try {
      const [{ season: fetchedSeason, standings }, races] = await Promise.all([
        fetchDriverStandings(),
        fetchCalendarRaces(),
      ]);

      season.value = fetchedSeason;
      const enrichedDrivers = standings.map((d) => ({
        ...d,
        headshotUrl: getDriverPortraitUrl(d.code, d.headshotUrl),
      }));

      const fetchedConstructors = await fetchConstructorStandings(enrichedDrivers);

      drivers.value = enrichedDrivers;
      calendar.value = races;
      constructors.value = fetchedConstructors;

      if (enrichedDrivers[0]) {
        setLeaderAccent(enrichedDrivers[0].teamColor);
      }

      writeSnapshot({
        season: fetchedSeason,
        drivers: enrichedDrivers,
        constructors: fetchedConstructors,
        calendar: races,
      });

      initialized.value = true;

      // Only fetch OpenF1 headshots in background if any driver lacks a local portrait
      const hasMissingPortrait = enrichedDrivers.some((d) => !d.headshotUrl);
      if (hasMissingPortrait) {
        void fetchOpenF1Headshots().then((headshots) => {
          if (headshots.size === 0) return;
          let updated = false;
          const patched = drivers.value.map((d) => {
            if (d.headshotUrl) return d;
            const openF1Url =
              headshots.get(d.code.toUpperCase()) ?? headshots.get(d.permanentNumber) ?? null;
            const resolved = getDriverPortraitUrl(d.code, openF1Url);
            if (!resolved) return d;
            updated = true;
            return { ...d, headshotUrl: resolved };
          });
          if (updated) {
            drivers.value = patched;
            writeSnapshot({
              season: season.value,
              drivers: patched,
              constructors: constructors.value,
              calendar: calendar.value,
            });
          }
        });
      }
    } catch (err) {
      if (!hasExistingData) {
        error.value = err instanceof Error ? err.message : 'No se pudieron cargar los datos de F1.';
      }
    } finally {
      loading.value = false;
    }
  }

  const leaderDriver = computed(() => drivers.value[0] ?? null);
  const leaderConstructor = computed(() => constructors.value[0] ?? null);
  const nextRace = computed(
    () =>
      calendar.value.find((r) => r.status === 'next') ??
      calendar.value[calendar.value.length - 1] ??
      null,
  );
  const completedRacesCount = computed(
    () => calendar.value.filter((r) => r.status === 'completed').length,
  );

  return {
    season,
    drivers,
    constructors,
    calendar,
    loading,
    error,
    leaderDriver,
    leaderConstructor,
    nextRace,
    completedRacesCount,
    loadChampionshipData,
  };
}
