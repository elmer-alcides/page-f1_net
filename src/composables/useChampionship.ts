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

const season = ref('2026');
const drivers = ref<DriverStanding[]>([]);
const constructors = ref<ConstructorStanding[]>([]);
const calendar = ref<CalendarRace[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const initialized = ref(false);

export function useChampionship() {
  const { setLeaderAccent } = useSeasonTheme();

  async function loadChampionshipData(force = false) {
    if (initialized.value && !force) return;
    loading.value = true;
    error.value = null;

    try {
      const [{ season: fetchedSeason, standings }, headshots, races] = await Promise.all([
        fetchDriverStandings(),
        fetchOpenF1Headshots(),
        fetchCalendarRaces(),
      ]);

      season.value = fetchedSeason;
      const enrichedDrivers = standings.map((d) => {
        const openF1Url =
          headshots.get(d.code.toUpperCase()) ?? headshots.get(d.permanentNumber) ?? null;
        return {
          ...d,
          headshotUrl: getDriverPortraitUrl(d.code, openF1Url),
        };
      });

      drivers.value = enrichedDrivers;
      calendar.value = races;
      constructors.value = await fetchConstructorStandings(enrichedDrivers);

      if (enrichedDrivers[0]) {
        setLeaderAccent(enrichedDrivers[0].teamColor);
      }

      initialized.value = true;
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'No se pudieron cargar los datos de F1.';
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
