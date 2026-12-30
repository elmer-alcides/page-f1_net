import { computed, ref } from 'vue';
import type {
  CarTrackLocation,
  CircuitGeometry,
  DriverStanding,
  FlagStatus,
  LiveDriverRow,
  LiveSessionInfo,
  RaceControlItem,
  ReplayLapRange,
  SessionTelemetryStats,
} from '@/types/f1';
import {
  deriveActiveYellowSectors,
  deriveFlagStatusFromRaceControl,
  fetchCircuitGeometry,
  fetchIntervalsWindow,
  fetchLatestIntervals,
  fetchLatestLiveSession,
  fetchLocationSamples,
  fetchSessionDrivers,
  fetchSessionLaps,
  fetchSessionPositionsTimeline,
  fetchSessionRaceControlTimeline,
  fetchSessionResult,
  fetchSessionStintsTimeline,
  mapRaceControlItem,
  type OpenF1DriverRaw,
  type OpenF1IntervalRaw,
  type OpenF1LapRaw,
  type OpenF1RaceControlRaw,
  type OpenF1SessionResultRaw,
  type OpenF1StintSummary,
} from '@/services/openf1.service';
import { getTeamMeta, resolveTeamSlug } from '@/services/f1-registry';

export interface TimedPoint {
  t: number; // absolute epoch ms
  x: number;
  y: number;
}

export type DriverLocationTracks = Map<number, TimedPoint[]>;

interface LapChunkData {
  lapNumber: number;
  tracks: DriverLocationTracks;
  intervals: OpenF1IntervalRaw[];
}

const session = ref<LiveSessionInfo | null>(null);
const rows = ref<LiveDriverRow[]>([]);
const raceControl = ref<RaceControlItem[]>([]);
const flagStatus = ref<FlagStatus>('green');
const yellowSectors = ref<number[]>([]);
const replayActive = ref(false);
const selectedDriverCode = ref<string | null>(null);
const gapMode = ref<'int' | 'leader'>('int');
const loadingLive = ref(false);
const liveError = ref<string | null>(null);
const circuitGeometry = ref<CircuitGeometry | null>(null);
const telemetryStats = ref<SessionTelemetryStats>({ fastestLap: null, topSpeed: null });

// Video-style replay state
const replayLaps = ref<ReplayLapRange[]>([]);
const replayTimeMs = ref(0); // relative to raceStartMs
const replayTotalDurationMs = ref(0);
const replaySpeed = ref<1 | 2 | 4>(1);
const replayPlaying = ref(false);
const replayChunkLoading = ref(false);
const currentCarLocations = ref<Map<number, { x: number; y: number }>>(new Map());

// Internal session timelines (non-reactive raw stores for fast 60fps lookup)
let raceStartMs = 0;
let cachedOpenDrivers = new Map<number, OpenF1DriverRaw>();
let cachedChampDrivers = new Map<number, DriverStanding>();
let cachedSessionResults: OpenF1SessionResultRaw[] = [];
let cachedLaps: OpenF1LapRaw[] = [];
let cachedPositions: Array<{ ms: number; driverNumber: number; position: number }> = [];
let cachedStints = new Map<number, OpenF1StintSummary[]>();
let cachedRaceControl: Array<{ ms: number; raw: OpenF1RaceControlRaw }> = [];
let overallFastestDriverNum: number | null = null;

// Per-lap loaded location & interval chunks
const loadedChunks = new Map<number, LapChunkData>();
const loadingChunkLaps = new Set<number>();

let replayRafId = 0;
let replayLastFrameTs = 0;
let lastSyncUiMs = 0;
let livePollTimer = 0;
let statusChecked = false;
let inFlightInit: Promise<void> | null = null;

export function formatLapTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const rem = (seconds % 60).toFixed(3).padStart(6, '0');
  return `${mins}:${rem}`;
}

export function formatReplayClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function normalizeGapValue(
  raw: number | string | Array<number | string | null> | null | undefined,
): { numeric: number | null; text: string } {
  const val = Array.isArray(raw) ? raw[raw.length - 1] : raw;
  if (val === null || val === undefined || val === '') {
    return { numeric: null, text: '—' };
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { numeric: null, text: '—' };
    return { numeric: val, text: val === 0 ? 'LÍDER' : `+${val.toFixed(3)}` };
  }
  const trimmed = String(val).trim();
  const asNum = Number(trimmed);
  if (trimmed !== '' && Number.isFinite(asNum)) {
    return { numeric: asNum, text: asNum === 0 ? 'LÍDER' : `+${asNum.toFixed(3)}` };
  }
  const lapMatch = trimmed.match(/^\+?(\d+)\s*LAPS?$/i);
  if (lapMatch) {
    const count = Number(lapMatch[1]);
    return { numeric: null, text: `+${count} ${count === 1 ? 'VTA' : 'VTAS'}` };
  }
  return { numeric: null, text: trimmed };
}

export function buildDriverLocationTracks(samples: CarTrackLocation[]): {
  tracks: DriverLocationTracks;
  durationMs: number;
  minMs: number;
} {
  if (samples.length === 0) {
    return { tracks: new Map(), durationMs: 0, minMs: 0 };
  }

  let minMs = Infinity;
  let maxMs = -Infinity;
  const tracks: DriverLocationTracks = new Map();

  for (const s of samples) {
    const ms = new Date(s.date).getTime();
    if (!Number.isFinite(ms)) continue;
    if (ms < minMs) minMs = ms;
    if (ms > maxMs) maxMs = ms;
    let list = tracks.get(s.driverNumber);
    if (!list) {
      list = [];
      tracks.set(s.driverNumber, list);
    }
    list.push({ t: ms, x: s.x, y: s.y });
  }

  if (!Number.isFinite(minMs)) {
    return { tracks: new Map(), durationMs: 0, minMs: 0 };
  }

  for (const list of tracks.values()) {
    list.sort((a, b) => a.t - b.t);
  }

  return { tracks, durationMs: Math.max(0, maxMs - minMs), minMs };
}

export function interpolateCarLocations(
  tracks: DriverLocationTracks,
  absTimeMs: number,
): Map<number, { x: number; y: number }> {
  const result = new Map<number, { x: number; y: number }>();

  for (const [driverNumber, points] of tracks.entries()) {
    if (points.length === 0) continue;
    if (points.length === 1 || absTimeMs <= points[0].t) {
      result.set(driverNumber, { x: points[0].x, y: points[0].y });
      continue;
    }
    const last = points[points.length - 1];
    if (absTimeMs >= last.t) {
      result.set(driverNumber, { x: last.x, y: last.y });
      continue;
    }

    let lo = 0;
    let hi = points.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (points[mid].t <= absTimeMs) {
        lo = mid;
      } else {
        hi = mid;
      }
    }

    const p0 = points[lo];
    const p1 = points[hi];
    const span = p1.t - p0.t;

    if (span <= 0 || span > 5000) {
      result.set(driverNumber, { x: p0.x, y: p0.y });
      continue;
    }

    const alpha = (absTimeMs - p0.t) / span;
    result.set(driverNumber, {
      x: p0.x + (p1.x - p0.x) * alpha,
      y: p0.y + (p1.y - p0.y) * alpha,
    });
  }

  return result;
}

export function buildReplayLapRanges(laps: OpenF1LapRaw[]): ReplayLapRange[] {
  const earliestByLap = new Map<number, number>();
  const durationByLap = new Map<number, number>();

  for (const l of laps) {
    if (!l.date_start || l.lap_number < 1) continue;
    const ms = new Date(l.date_start).getTime();
    if (!Number.isFinite(ms)) continue;
    const prev = earliestByLap.get(l.lap_number);
    if (prev === undefined || ms < prev) {
      earliestByLap.set(l.lap_number, ms);
      if (typeof l.lap_duration === 'number' && l.lap_duration > 0) {
        durationByLap.set(l.lap_number, l.lap_duration * 1000);
      }
    }
  }

  const lapNumbers = [...earliestByLap.keys()].sort((a, b) => a - b);
  const ranges: ReplayLapRange[] = [];

  for (let i = 0; i < lapNumbers.length; i += 1) {
    const lapNumber = lapNumbers[i];
    const startMs = earliestByLap.get(lapNumber)!;
    const nextStart = i + 1 < lapNumbers.length ? earliestByLap.get(lapNumbers[i + 1])! : null;
    const fallbackDur = durationByLap.get(lapNumber) ?? 95_000;
    const endMs = nextStart && nextStart > startMs ? nextStart : startMs + fallbackDur;
    ranges.push({ lapNumber, startMs, endMs });
  }

  return ranges;
}

function findLapForAbsTime(absMs: number): ReplayLapRange | null {
  const list = replayLaps.value;
  if (list.length === 0) return null;
  if (absMs <= list[0].startMs) return list[0];
  for (let i = 0; i < list.length; i += 1) {
    if (absMs < list[i].endMs) return list[i];
  }
  return list[list.length - 1];
}

function resolveDriverCode(driverNum: number): string {
  const od = cachedOpenDrivers.get(driverNum);
  if (od?.name_acronym) return od.name_acronym.toUpperCase();
  const cd = cachedChampDrivers.get(driverNum);
  if (cd?.code) return cd.code.toUpperCase();
  return `#${driverNum}`;
}

function resolveDriverMeta(driverNum: number) {
  const od = cachedOpenDrivers.get(driverNum);
  const cd = cachedChampDrivers.get(driverNum);
  const teamName = od?.team_name || cd?.teamName || '';
  const teamSlug = resolveTeamSlug(teamName);
  const teamMeta = getTeamMeta(teamName);
  const teamColor = od?.team_colour ? `#${od.team_colour}` : teamMeta.color;
  const fullName =
    od?.full_name || (cd ? `${cd.givenName} ${cd.familyName}` : `Piloto #${driverNum}`);
  return { teamSlug, teamColor, fullName, code: resolveDriverCode(driverNum) };
}

function findStintForLap(
  driverNum: number,
  lapNumber: number | null,
): { compound: OpenF1StintSummary['compound']; stintLaps: number | null } {
  const list = cachedStints.get(driverNum);
  if (!list || list.length === 0) return { compound: null, stintLaps: null };

  let chosen = list[list.length - 1];
  if (lapNumber !== null) {
    for (const s of list) {
      const start = s.lapStart ?? 1;
      const end = s.lapEnd ?? 999;
      if (lapNumber >= start && lapNumber <= end) {
        chosen = s;
        break;
      }
      if (lapNumber >= start) {
        chosen = s;
      }
    }
  }

  let stintLaps: number | null = null;
  if (chosen.lapStart !== null) {
    const refLap = lapNumber ?? chosen.lapEnd;
    if (refLap !== null && refLap >= chosen.lapStart) {
      stintLaps = refLap - chosen.lapStart + 1 + chosen.tyreAgeAtStart;
    }
  }
  return { compound: chosen.compound, stintLaps };
}

function syncReplayTelemetryAt(absMs: number) {
  const sess = session.value;
  if (!sess) return;

  const lapRange = findLapForAbsTime(absMs);
  const currentLapNum = lapRange?.lapNumber ?? sess.totalLaps ?? null;
  const isFinalLap =
    currentLapNum !== null && sess.totalLaps !== null && currentLapNum >= sess.totalLaps;

  if (currentLapNum !== null && sess.currentLap !== currentLapNum) {
    session.value = { ...sess, currentLap: currentLapNum };
  }

  // 1. Sync Race Control, Flag Status & Active Yellow Marshal Sectors up to absMs
  if (cachedRaceControl.length > 0) {
    const upToNow = cachedRaceControl.filter((e) => e.ms <= absMs).map((e) => e.raw);
    flagStatus.value = deriveFlagStatusFromRaceControl(upToNow);
    yellowSectors.value = deriveActiveYellowSectors(upToNow);
    raceControl.value = upToNow
      .filter((r) => Boolean(r.message))
      .slice(-8)
      .reverse()
      .map((item, idx) => mapRaceControlItem(item, sess.sessionKey, idx));
  }

  // 2. Sync Timing Tower Positions, Gaps, Tyres & Last Laps up to absMs
  const chunk = lapRange ? loadedChunks.get(lapRange.lapNumber) : undefined;
  const intervalByDriver = new Map<number, { gapToLeader: number | string | null; interval: number | string | null }>();
  if (chunk) {
    for (const iv of chunk.intervals) {
      const ivMs = new Date(iv.date).getTime();
      if (Number.isFinite(ivMs) && ivMs <= absMs) {
        intervalByDriver.set(iv.driver_number, {
          gapToLeader: iv.gap_to_leader,
          interval: iv.interval,
        });
      }
    }
  }

  const posByDriver = new Map<number, number>();
  for (const p of cachedPositions) {
    if (p.ms <= absMs) {
      posByDriver.set(p.driverNumber, p.position);
    } else {
      break;
    }
  }

  // Per-driver lap info up to currentLapNum
  const driverLastLap = new Map<number, { lapNumber: number; duration: number | null }>();
  const driverBestLap = new Map<number, number>();
  const driverMaxCompletedLap = new Map<number, number>();

  for (const lap of cachedLaps) {
    const prevMax = driverMaxCompletedLap.get(lap.driver_number) ?? 0;
    if (lap.lap_number > prevMax) driverMaxCompletedLap.set(lap.driver_number, lap.lap_number);

    if (currentLapNum !== null && lap.lap_number > currentLapNum) continue;
    const existing = driverLastLap.get(lap.driver_number);
    if (!existing || lap.lap_number >= existing.lapNumber) {
      driverLastLap.set(lap.driver_number, {
        lapNumber: lap.lap_number,
        duration:
          typeof lap.lap_duration === 'number' && lap.lap_duration > 0
            ? lap.lap_duration
            : (existing?.duration ?? null),
      });
    }
    if (typeof lap.lap_duration === 'number' && lap.lap_duration > 0) {
      const prevBest = driverBestLap.get(lap.driver_number);
      if (prevBest === undefined || lap.lap_duration < prevBest) {
        driverBestLap.set(lap.driver_number, lap.lap_duration);
      }
    }
  }

  const resultByDriver = new Map(cachedSessionResults.map((r) => [r.driver_number, r]));
  const allDriverNums = new Set<number>([
    ...posByDriver.keys(),
    ...resultByDriver.keys(),
    ...cachedOpenDrivers.keys(),
  ]);

  const sortedDriverNums = [...allDriverNums].sort((a, b) => {
    const resA = resultByDriver.get(a);
    const resB = resultByDriver.get(b);
    const maxLapA = driverMaxCompletedLap.get(a) ?? resA?.number_of_laps ?? 999;
    const maxLapB = driverMaxCompletedLap.get(b) ?? resB?.number_of_laps ?? 999;
    const outA = Boolean(
      (resA?.dns || resA?.dsq) ||
        (resA?.dnf && currentLapNum !== null && currentLapNum > maxLapA),
    );
    const outB = Boolean(
      (resB?.dns || resB?.dsq) ||
        (resB?.dnf && currentLapNum !== null && currentLapNum > maxLapB),
    );
    if (outA !== outB) return outA ? 1 : -1;

    const pA = isFinalLap ? (resA?.position ?? posByDriver.get(a) ?? 999) : (posByDriver.get(a) ?? resA?.position ?? 999);
    const pB = isFinalLap ? (resB?.position ?? posByDriver.get(b) ?? 999) : (posByDriver.get(b) ?? resB?.position ?? 999);
    return pA - pB;
  });

  const built: LiveDriverRow[] = [];
  let prevNumericGap = 0;

  for (let idx = 0; idx < sortedDriverNums.length; idx += 1) {
    const driverNum = sortedDriverNums[idx];
    const meta = resolveDriverMeta(driverNum);
    const res = resultByDriver.get(driverNum);
    const maxCompleted = driverMaxCompletedLap.get(driverNum) ?? res?.number_of_laps ?? 999;

    const isOut = Boolean(
      res?.dns ||
        res?.dsq ||
        (res?.dnf && (currentLapNum === null || currentLapNum > maxCompleted)),
    );
    const statusLabel: LiveDriverRow['statusLabel'] = res?.dsq
      ? 'DSQ'
      : res?.dns
        ? 'DNS'
        : isOut
          ? 'DNF'
          : undefined;

    const iv = intervalByDriver.get(driverNum);
    let gapInfo: { numeric: number | null; text: string };
    let intInfo: { numeric: number | null; text: string };

    if (isOut) {
      gapInfo = { numeric: null, text: statusLabel ?? 'OUT' };
      intInfo = gapInfo;
    } else if (idx === 0) {
      gapInfo = { numeric: 0, text: 'LÍDER' };
      intInfo = { numeric: 0, text: 'LÍDER' };
      prevNumericGap = 0;
    } else if (iv && (iv.gapToLeader !== null || iv.interval !== null)) {
      gapInfo = normalizeGapValue(iv.gapToLeader);
      intInfo = normalizeGapValue(iv.interval);
    } else if (isFinalLap && res) {
      gapInfo = normalizeGapValue(res.gap_to_leader);
      if (gapInfo.numeric !== null) {
        const diff = Math.max(0, Number((gapInfo.numeric - prevNumericGap).toFixed(3)));
        intInfo = { numeric: diff, text: `+${diff.toFixed(3)}` };
        prevNumericGap = gapInfo.numeric;
      } else {
        intInfo = gapInfo;
      }
    } else {
      gapInfo = { numeric: null, text: '—' };
      intInfo = { numeric: null, text: '—' };
    }

    const effectiveLap = currentLapNum ?? res?.number_of_laps ?? null;
    const { compound, stintLaps } = findStintForLap(driverNum, effectiveLap);
    const lastLapInfo = driverLastLap.get(driverNum);
    const personalBest = driverBestLap.get(driverNum);
    const lastLapDuration = lastLapInfo?.duration ?? null;

    const lapHighlight: LiveDriverRow['lapHighlight'] =
      overallFastestDriverNum === driverNum
        ? 'purple'
        : lastLapDuration !== null &&
            personalBest !== undefined &&
            Math.abs(lastLapDuration - personalBest) < 0.001
          ? 'green'
          : 'none';

    built.push({
      position: idx + 1,
      driverNumber: driverNum,
      code: meta.code,
      fullName: meta.fullName,
      teamSlug: meta.teamSlug,
      teamColor: meta.teamColor,
      gapToLeader: gapInfo.numeric,
      gapText: gapInfo.text,
      interval: intInfo.numeric,
      intervalText: intInfo.text,
      tyre: compound,
      stintLaps,
      lastLap: isOut
        ? (statusLabel ?? 'OUT')
        : lastLapDuration !== null
          ? formatLapTime(lastLapDuration)
          : '—',
      lapHighlight,
      status: isOut ? 'out' : 'active',
      statusLabel,
      delta: null,
    });
  }

  rows.value = built;
}

async function ensureLapChunkLoaded(lapNumber: number, isBackgroundPrefetch = false): Promise<void> {
  const sess = session.value;
  if (!sess) return;
  if (loadedChunks.has(lapNumber) || loadingChunkLaps.has(lapNumber)) return;

  const range = replayLaps.value.find((r) => r.lapNumber === lapNumber);
  if (!range) return;

  loadingChunkLaps.add(lapNumber);
  if (!isBackgroundPrefetch) {
    replayChunkLoading.value = true;
  }

  try {
    const startIso = new Date(range.startMs - 2000).toISOString();
    const endIso = new Date(range.endMs + 2000).toISOString();

    const [samples, intervals] = await Promise.all([
      fetchLocationSamples(sess.sessionKey, startIso, endIso, sess.isLiveNow),
      fetchIntervalsWindow(sess.sessionKey, startIso, endIso, sess.isLiveNow),
    ]);

    const { tracks } = buildDriverLocationTracks(samples);
    loadedChunks.set(lapNumber, { lapNumber, tracks, intervals });

    // Immediately paint if user is currently on this lap
    const absMs = raceStartMs + replayTimeMs.value;
    const activeLap = findLapForAbsTime(absMs);
    if (activeLap?.lapNumber === lapNumber) {
      currentCarLocations.value = interpolateCarLocations(tracks, absMs);
      syncReplayTelemetryAt(absMs);
    }
  } finally {
    loadingChunkLaps.delete(lapNumber);
    if (!isBackgroundPrefetch) {
      replayChunkLoading.value = loadingChunkLaps.size > 0;
    }
  }
}

function stopReplayPlayback() {
  if (replayRafId && typeof cancelAnimationFrame !== 'undefined') {
    cancelAnimationFrame(replayRafId);
    replayRafId = 0;
  }
  replayLastFrameTs = 0;
  replayPlaying.value = false;
}

function stepReplayFrame(nowTs: number) {
  if (!replayPlaying.value || replayTotalDurationMs.value <= 0) {
    replayRafId = 0;
    return;
  }

  if (replayLastFrameTs > 0) {
    const dt = Math.min(100, nowTs - replayLastFrameTs) * replaySpeed.value;
    const nextCursor = replayTimeMs.value + dt;
    if (nextCursor >= replayTotalDurationMs.value) {
      replayTimeMs.value = replayTotalDurationMs.value;
      stopReplayPlayback();
      return;
    }
    replayTimeMs.value = nextCursor;
  }
  replayLastFrameTs = nowTs;

  const absMs = raceStartMs + replayTimeMs.value;
  const lapRange = findLapForAbsTime(absMs);

  if (lapRange) {
    const chunk = loadedChunks.get(lapRange.lapNumber);
    if (chunk) {
      currentCarLocations.value = interpolateCarLocations(chunk.tracks, absMs);
    } else if (!loadingChunkLaps.has(lapRange.lapNumber)) {
      void ensureLapChunkLoaded(lapRange.lapNumber, false);
    }

    // Prefetch next lap seamlessly when within 15 seconds of lap end
    if (lapRange.endMs - absMs < 15_000) {
      const nextLapNum = lapRange.lapNumber + 1;
      if (
        replayLaps.value.some((r) => r.lapNumber === nextLapNum) &&
        !loadedChunks.has(nextLapNum) &&
        !loadingChunkLaps.has(nextLapNum)
      ) {
        void ensureLapChunkLoaded(nextLapNum, true);
      }
    }
  }

  // Sync timing tower & race control ~2x per second (cheap, keeps 60fps map silky smooth)
  if (nowTs - lastSyncUiMs > 500) {
    lastSyncUiMs = nowTs;
    syncReplayTelemetryAt(absMs);
  }

  replayRafId = requestAnimationFrame(stepReplayFrame);
}

function startReplayPlayback() {
  stopReplayPlayback();
  if (replayTotalDurationMs.value <= 0 || typeof requestAnimationFrame === 'undefined') return;
  if (replayTimeMs.value >= replayTotalDurationMs.value - 500) {
    replayTimeMs.value = 0;
  }
  replayPlaying.value = true;
  replayLastFrameTs = 0;
  lastSyncUiMs = 0;
  replayRafId = requestAnimationFrame(stepReplayFrame);
}

export function useLiveRace() {
  async function checkLiveSessionStatus() {
    if (statusChecked && session.value) return;
    statusChecked = true;
    const latest = await fetchLatestLiveSession();
    if (latest) {
      session.value = latest;
    }
  }

  async function initLiveSession(championshipDrivers: DriverStanding[] = []) {
    if (inFlightInit) {
      return inFlightInit;
    }

    inFlightInit = (async () => {
      loadingLive.value = true;
      liveError.value = null;

      try {
        const latest = await fetchLatestLiveSession();
        statusChecked = true;
        session.value = latest;

        if (!latest) {
          rows.value = [];
          raceControl.value = [];
          yellowSectors.value = [];
          circuitGeometry.value = null;
          replayLaps.value = [];
          currentCarLocations.value = new Map();
          telemetryStats.value = { fastestLap: null, topSpeed: null };
          liveError.value = 'No se pudo obtener la última sesión desde OpenF1.';
          return;
        }

        loadedChunks.clear();
        loadingChunkLaps.clear();

        cachedChampDrivers = new Map(
          championshipDrivers
            .filter((d) => Number(d.permanentNumber) > 0)
            .map((d) => [Number(d.permanentNumber), d]),
        );

        // PHASE 1: Fast essentials (MultiViewer geometry + drivers + results + stints + race control)
        const [geometry, openDrivers, sessionResult, stintsMap, rawRaceControl] = await Promise.all([
          latest.circuitInfoUrl ? fetchCircuitGeometry(latest.circuitInfoUrl) : Promise.resolve(null),
          fetchSessionDrivers(latest.sessionKey),
          fetchSessionResult(latest.sessionKey, latest.isLiveNow),
          fetchSessionStintsTimeline(latest.sessionKey, latest.isLiveNow),
          fetchSessionRaceControlTimeline(latest.sessionKey, latest.isLiveNow),
        ]);

        circuitGeometry.value = geometry;
        cachedOpenDrivers = new Map(openDrivers.map((d) => [d.driver_number, d]));
        cachedSessionResults = sessionResult;
        cachedStints = stintsMap;
        cachedRaceControl = rawRaceControl
          .map((raw) => ({ ms: raw.date ? new Date(raw.date).getTime() : 0, raw }))
          .filter((item) => Number.isFinite(item.ms))
          .sort((a, b) => a.ms - b.ms);

        flagStatus.value = deriveFlagStatusFromRaceControl(rawRaceControl);
        yellowSectors.value = deriveActiveYellowSectors(rawRaceControl);
        raceControl.value = rawRaceControl
          .filter((r) => Boolean(r.message))
          .slice(-8)
          .reverse()
          .map((item, idx) => mapRaceControlItem(item, latest.sessionKey, idx));

        const maxResultLaps = sessionResult.reduce(
          (acc, r) =>
            typeof r.number_of_laps === 'number' && r.number_of_laps > acc ? r.number_of_laps : acc,
          0,
        );

        session.value = {
          ...latest,
          currentLap: maxResultLaps > 0 ? maxResultLaps : null,
          totalLaps: maxResultLaps > 0 ? maxResultLaps : null,
        };

        // Paint initial classification immediately before heavier /laps finishes
        if (sessionResult.length > 0 && !latest.isLiveNow) {
          syncReplayTelemetryAt(Number.MAX_SAFE_INTEGER);
        }

        // PHASE 2: Laps + Positions timeline (cached in IndexedDB for instant subsequent loads)
        const [laps, positionsTimeline] = await Promise.all([
          fetchSessionLaps(latest.sessionKey, latest.isLiveNow),
          fetchSessionPositionsTimeline(latest.sessionKey, latest.isLiveNow),
        ]);

        cachedLaps = laps;
        cachedPositions = positionsTimeline
          .map((p) => ({
            ms: new Date(p.date).getTime(),
            driverNumber: p.driver_number,
            position: p.position,
          }))
          .filter((p) => Number.isFinite(p.ms))
          .sort((a, b) => a.ms - b.ms);

        // Compute real session telemetry stats (fastest lap & top speed)
        let maxLap = 0;
        let fastestLapDuration = Infinity;
        let fastestLapDriverNum: number | null = null;
        let fastestLapNumber = 0;
        let bestSpeed = 0;
        let bestSpeedDriverNum: number | null = null;

        for (const lap of laps) {
          if (lap.lap_number > maxLap) maxLap = lap.lap_number;
          if (typeof lap.lap_duration === 'number' && lap.lap_duration > 0) {
            if (lap.lap_duration < fastestLapDuration) {
              fastestLapDuration = lap.lap_duration;
              fastestLapDriverNum = lap.driver_number;
              fastestLapNumber = lap.lap_number;
            }
          }
          const speedCandidate = Math.max(
            lap.st_speed ?? 0,
            lap.i2_speed ?? 0,
            lap.i1_speed ?? 0,
          );
          if (speedCandidate > bestSpeed) {
            bestSpeed = speedCandidate;
            bestSpeedDriverNum = lap.driver_number;
          }
        }

        overallFastestDriverNum = fastestLapDriverNum;

        session.value = {
          ...latest,
          currentLap: maxLap > 0 ? maxLap : (maxResultLaps > 0 ? maxResultLaps : null),
          totalLaps: maxResultLaps > 0 ? maxResultLaps : (maxLap > 0 ? maxLap : null),
        };

        telemetryStats.value = {
          fastestLap:
            fastestLapDriverNum !== null && Number.isFinite(fastestLapDuration)
              ? {
                  time: formatLapTime(fastestLapDuration),
                  driverCode: resolveDriverCode(fastestLapDriverNum),
                  lapNumber: fastestLapNumber,
                }
              : null,
          topSpeed:
            bestSpeedDriverNum !== null && bestSpeed > 0
              ? {
                  speedKmh: Math.round(bestSpeed),
                  driverCode: resolveDriverCode(bestSpeedDriverNum),
                }
              : null,
        };

        if (latest.isLiveNow) {
          // Live session: fetch latest intervals & recent 15s location snapshot
          const nowIso = new Date().toISOString();
          const startIso = new Date(Date.now() - 15_000).toISOString();
          const [liveIntervals, liveSamples] = await Promise.all([
            fetchLatestIntervals(latest.sessionKey, true),
            fetchLocationSamples(latest.sessionKey, startIso, nowIso, true),
          ]);
          const { tracks, minMs, durationMs } = buildDriverLocationTracks(liveSamples);
          currentCarLocations.value = interpolateCarLocations(tracks, minMs + durationMs);
          syncReplayTelemetryAt(Date.now());
          // Apply live intervals directly if present
          if (liveIntervals.size > 0) {
            rows.value = rows.value.map((r, idx) => {
              if (idx === 0 || r.status === 'out') return r;
              const iv = liveIntervals.get(r.driverNumber);
              if (!iv) return r;
              const gapInfo = normalizeGapValue(iv.gapToLeader);
              const intInfo = normalizeGapValue(iv.interval);
              return {
                ...r,
                gapToLeader: gapInfo.numeric,
                gapText: gapInfo.text,
                interval: intInfo.numeric,
                intervalText: intInfo.text,
              };
            });
          }
          return;
        }

        // Completed session -> build full video-style lap timeline
        const ranges = buildReplayLapRanges(laps);
        replayLaps.value = ranges;

        if (ranges.length > 0) {
          raceStartMs = ranges[0].startMs;
          replayTotalDurationMs.value = Math.max(
            0,
            ranges[ranges.length - 1].endMs - raceStartMs,
          );

          // Start replay near the end (penultimate lap) so late-race action is immediately alive
          const initialLap = ranges[Math.max(0, ranges.length - 2)];
          replayTimeMs.value = Math.max(0, initialLap.startMs - raceStartMs);
          syncReplayTelemetryAt(raceStartMs + replayTimeMs.value);

          await ensureLapChunkLoaded(initialLap.lapNumber, false);
          if (replayActive.value) {
            startReplayPlayback();
          }
        }
      } catch (err) {
        liveError.value =
          err instanceof Error ? err.message : 'Error al consultar la telemetría de OpenF1.';
      } finally {
        loadingLive.value = false;
        inFlightInit = null;
      }
    })();

    return inFlightInit;
  }

  function seekReplayToMs(relativeMs: number) {
    if (replayTotalDurationMs.value <= 0) return;
    const clamped = Math.max(0, Math.min(replayTotalDurationMs.value, relativeMs));
    replayTimeMs.value = clamped;
    const absMs = raceStartMs + clamped;
    const lapRange = findLapForAbsTime(absMs);
    syncReplayTelemetryAt(absMs);

    if (lapRange) {
      const chunk = loadedChunks.get(lapRange.lapNumber);
      if (chunk) {
        currentCarLocations.value = interpolateCarLocations(chunk.tracks, absMs);
      } else {
        void ensureLapChunkLoaded(lapRange.lapNumber, false);
      }
    }
  }

  function seekToLap(lapNumber: number) {
    const range = replayLaps.value.find((r) => r.lapNumber === lapNumber);
    if (!range) return;
    seekReplayToMs(range.startMs - raceStartMs);
  }

  function cycleReplaySpeed() {
    replaySpeed.value = replaySpeed.value === 1 ? 2 : replaySpeed.value === 2 ? 4 : 1;
  }

  function startLivePolling(championshipDrivers: DriverStanding[] = []) {
    stopLivePolling();
    livePollTimer = window.setInterval(() => {
      if (session.value?.isLiveNow) {
        void initLiveSession(championshipDrivers);
      }
    }, 10_000);
  }

  function stopLivePolling() {
    if (livePollTimer) {
      window.clearInterval(livePollTimer);
      livePollTimer = 0;
    }
  }

  function toggleReplayPlayback() {
    if (replayPlaying.value) {
      stopReplayPlayback();
    } else {
      startReplayPlayback();
    }
  }

  const replayCurrentLap = computed(() => {
    if (replayLaps.value.length === 0) return session.value?.currentLap ?? null;
    const range = findLapForAbsTime(raceStartMs + replayTimeMs.value);
    return range?.lapNumber ?? session.value?.currentLap ?? null;
  });

  const isStreamingOrReplay = computed(() => Boolean(session.value?.isLiveNow || replayActive.value));

  const duelSummary = computed(() => {
    const p1 = rows.value[0];
    const p2 = rows.value[1];
    if (!p1 || !p2) return { gap: '—', pair: 'Sin datos' };
    return {
      gap: p2.intervalText !== '—' ? p2.intervalText : p2.gapText,
      pair: `${p1.code} vs ${p2.code}`,
    };
  });

  return {
    session,
    rows,
    raceControl,
    flagStatus,
    yellowSectors,
    replayActive,
    replayPlaying,
    replayLaps,
    replayTimeMs,
    replayTotalDurationMs,
    replayCurrentLap,
    replaySpeed,
    replayChunkLoading,
    selectedDriverCode,
    gapMode,
    loadingLive,
    liveError,
    circuitGeometry,
    currentCarLocations,
    hasReplayTimeline: computed(() => replayTotalDurationMs.value > 0),
    telemetryStats,
    isStreamingOrReplay,
    duelSummary,
    checkLiveSessionStatus,
    initLiveSession,
    seekReplayToMs,
    seekToLap,
    cycleReplaySpeed,
    startLivePolling,
    stopLivePolling,
    startReplayPlayback,
    toggleReplayPlayback,
    stopReplayPlayback,
  };
}
