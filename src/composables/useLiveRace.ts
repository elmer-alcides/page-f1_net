import { computed, ref } from 'vue';
import type {
  DriverStanding,
  FlagStatus,
  LiveDriverRow,
  LiveSessionInfo,
  RaceControlItem,
  TyreCompound,
} from '@/types/f1';
import {
  fetchLatestLiveSession,
  fetchLatestRaceControl,
  fetchLatestTyreStints,
} from '@/services/openf1.service';

const session = ref<LiveSessionInfo | null>(null);
const rows = ref<LiveDriverRow[]>([]);
const raceControl = ref<RaceControlItem[]>([]);
const flagStatus = ref<FlagStatus>('green');
const replayActive = ref(false);
const selectedDriverCode = ref<string | null>(null);
const gapMode = ref<'int' | 'leader'>('int');

const DEFAULT_TYRES: TyreCompound[] = ['M', 'H', 'M', 'H', 'M', 'H', 'S', 'H', 'M', 'S'];

function formatLapTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const rem = (seconds % 60).toFixed(3).padStart(6, '0');
  return `${mins}:${rem}`;
}

export function useLiveRace() {
  async function initLiveSession(drivers: DriverStanding[]) {
    const latest = await fetchLatestLiveSession();
    session.value = latest ?? {
      sessionKey: 0,
      meetingName: 'UNITED STATES GRAND PRIX',
      sessionName: 'CARRERA',
      circuitShortName: 'Austin',
      countryName: 'Estados Unidos',
      dateStart: new Date().toISOString(),
      dateEnd: new Date().toISOString(),
      isLiveNow: false,
      currentLap: 41,
      totalLaps: 56,
      trackTemp: 42,
      airTemp: 28,
      windSpeed: 11,
      rainfall: false,
    };

    const stintsMap = latest ? await fetchLatestTyreStints(latest.sessionKey) : new Map();
    const rcList = latest ? await fetchLatestRaceControl(latest.sessionKey) : [];

    raceControl.value =
      rcList.length > 0
        ? rcList.slice(0, 4)
        : [
            {
              id: 'rc-init-1',
              lap: 41,
              tag: 'DRS',
              message: 'DRS habilitado en rectas principales',
              tone: 'green',
            },
            {
              id: 'rc-init-2',
              lap: 39,
              tag: 'RÁPIDA',
              message: `${drivers[0]?.givenName ?? 'Kimi'} ${drivers[0]?.familyName ?? 'Antonelli'} marcó 1:34.812`,
              tone: 'purple',
            },
            {
              id: 'rc-init-3',
              lap: 36,
              tag: 'BOXES',
              message: `${drivers[6]?.givenName ?? 'Oscar'} ${drivers[6]?.familyName ?? 'Piastri'} monta neumáticos Blandos (S)`,
              tone: 'neutral',
            },
            {
              id: 'rc-init-4',
              lap: 28,
              tag: 'OUT',
              message: `${drivers[drivers.length - 1]?.givenName ?? 'Sergio'} ${drivers[drivers.length - 1]?.familyName ?? 'Pérez'} abandona por fallo mecánico`,
              tone: 'red',
            },
          ];

    const gridDrivers = drivers.slice(0, 22);
    let cumulativeGap = 0;

    rows.value = gridDrivers.map((d, idx) => {
      const isLastOut = idx === gridDrivers.length - 1 && gridDrivers.length >= 20;
      const interval = idx === 0 ? 0 : Number((1.1 + ((idx * 37) % 21) * 0.12).toFixed(3));
      cumulativeGap = idx === 0 ? 0 : Number((cumulativeGap + interval).toFixed(3));
      const num = Number(d.permanentNumber) || idx + 1;
      const stint = stintsMap.get(num);

      return {
        position: idx + 1,
        driverNumber: num,
        code: d.code,
        fullName: `${d.givenName} ${d.familyName}`,
        teamSlug: d.teamSlug,
        teamColor: d.teamColor,
        gapToLeader: isLastOut ? 999 : cumulativeGap,
        interval: isLastOut ? 999 : interval,
        tyre: stint?.compound ?? DEFAULT_TYRES[idx % DEFAULT_TYRES.length],
        stintLaps: stint?.stintLaps ?? 10 + (idx % 14),
        lastLap: isLastOut ? 'ABANDONO' : formatLapTime(94.812 + idx * 0.145),
        lapHighlight: idx === 0 ? 'purple' : idx === 6 ? 'green' : 'none',
        status: isLastOut ? 'out' : 'active',
        trackProgress: (0.65 - idx * 0.043 + 10) % 1,
        speedFactor: isLastOut ? 0 : 0.0442 - idx * 0.00014,
        delta: null,
      };
    });
  }

  function setFlag(next: FlagStatus) {
    flagStatus.value = next;
    const lap = session.value?.currentLap ?? 41;
    if (next === 'green') {
      pushEvent(lap, 'PISTA', 'Bandera verde en todos los sectores', 'green');
    } else if (next === 'yellow') {
      pushEvent(lap, 'AMARILLA', 'Bandera amarilla en Sector 2 — Reducir velocidad', 'yellow');
    } else {
      pushEvent(lap, 'ROJA', 'Sesión detenida — Todos los autos regresan a boxes', 'red');
    }
  }

  function pushEvent(
    lap: number,
    tag: RaceControlItem['tag'],
    message: string,
    tone: RaceControlItem['tone'],
  ) {
    raceControl.value = [
      { id: `ev-${Date.now()}-${Math.random()}`, lap, tag, message, tone },
      ...raceControl.value,
    ].slice(0, 5);
  }

  function triggerOvertake() {
    if (flagStatus.value !== 'green') flagStatus.value = 'green';
    const active = rows.value.filter((r) => r.status === 'active');
    if (active.length < 3) return;
    const idx = Math.floor(Math.random() * Math.min(7, active.length - 1)) + 1;

    const list = [...rows.value];
    const overtaker = { ...list[idx], delta: 'up' as const };
    const overtaken = { ...list[idx - 1], delta: 'down' as const };

    const tmpGap = overtaken.gapToLeader;
    overtaken.gapToLeader = overtaker.gapToLeader;
    overtaker.gapToLeader = tmpGap;

    list[idx - 1] = overtaker;
    list[idx] = overtaken;

    recomputePositions(list);
    rows.value = list;

    pushEvent(
      session.value?.currentLap ?? 41,
      'REBASE',
      `${overtaker.fullName} supera a ${overtaken.fullName} por P${idx}`,
      'green',
    );

    setTimeout(() => {
      rows.value = rows.value.map((r) => ({ ...r, delta: null }));
    }, 1800);
  }

  function triggerAbandonment() {
    const active = rows.value.filter((r) => r.status === 'active');
    if (active.length < 4) return;
    const victimIdx = Math.min(active.length - 1, 8);
    const list = [...rows.value];
    const [victim] = list.splice(victimIdx, 1);
    victim.status = 'out';
    victim.lastLap = 'ABANDONO';
    victim.speedFactor = 0;
    victim.gapToLeader = 999;
    victim.interval = 999;
    list.push(victim);
    recomputePositions(list);
    rows.value = list;
    flagStatus.value = 'yellow';
    pushEvent(
      session.value?.currentLap ?? 41,
      'OUT',
      `${victim.fullName} fuera de pista en Sector 2 — Abandono`,
      'red',
    );
  }

  function recomputePositions(list: LiveDriverRow[]) {
    let prev = 0;
    list.forEach((r, idx) => {
      r.position = idx + 1;
      if (r.status === 'out') {
        r.interval = 999;
      } else if (idx === 0) {
        r.gapToLeader = 0;
        r.interval = 0;
        prev = 0;
      } else {
        r.interval = Number(Math.max(0.11, r.gapToLeader - prev).toFixed(3));
        prev = r.gapToLeader;
      }
    });
  }

  const isStreamingOrReplay = computed(() => Boolean(session.value?.isLiveNow || replayActive.value));
  const duelSummary = computed(() => {
    const active = rows.value.filter((r) => r.status === 'active');
    if (active.length < 2) return { gap: '+0.000 s', pair: 'P1 vs P2' };
    return {
      gap: `+${active[1].gapToLeader.toFixed(3)} s`,
      pair: `${active[0].code} vs ${active[1].code}`,
    };
  });

  return {
    session,
    rows,
    raceControl,
    flagStatus,
    replayActive,
    selectedDriverCode,
    gapMode,
    isStreamingOrReplay,
    duelSummary,
    initLiveSession,
    setFlag,
    triggerOvertake,
    triggerAbandonment,
  };
}
