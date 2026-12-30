import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import {
  clearOpenF1Cache,
  deriveActiveYellowSectors,
  deriveFlagStatusFromRaceControl,
  fetchCircuitGeometry,
  fetchLatestLiveSession,
  fetchLatestRaceControl,
  fetchLatestTyreStints,
  fetchSessionDrivers,
  setOpenF1RateLimitMs,
} from './openf1.service';
import {
  buildDriverLocationTracks,
  buildReplayLapRanges,
  formatLapTime,
  formatReplayClock,
  interpolateCarLocations,
} from '@/composables/useLiveRace';

describe('openf1.service real telemetry parsing', () => {
  beforeEach(() => {
    setOpenF1RateLimitMs(0);
    clearOpenF1Cache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('derives flag status and active FIA marshal yellow sectors from race control events', () => {
    expect(
      deriveFlagStatusFromRaceControl([
        { flag: 'GREEN', message: 'GREEN LIGHT' },
        { flag: 'YELLOW', sector: 8, message: 'YELLOW IN TRACK SECTOR 8' },
      ]),
    ).toBe('yellow');

    expect(
      deriveActiveYellowSectors([
        { flag: 'YELLOW', sector: 8, message: 'YELLOW IN TRACK SECTOR 8' },
        { flag: 'YELLOW', sector: 14, message: 'YELLOW IN TRACK SECTOR 14' },
        { flag: 'CLEAR', sector: 8, message: 'CLEAR IN TRACK SECTOR 8' },
      ]),
    ).toEqual([14]);

    expect(
      deriveFlagStatusFromRaceControl([
        { flag: 'YELLOW', message: 'YELLOW' },
        { flag: 'RED', message: 'RED FLAG' },
      ]),
    ).toBe('red');

    expect(
      deriveFlagStatusFromRaceControl([
        { flag: 'RED', message: 'RED FLAG' },
        { flag: 'CLEAR', message: 'TRACK CLEAR' },
      ]),
    ).toBe('green');
  });

  it('returns null weather and lap counts instead of invented defaults when OpenF1 weather is empty', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes('/sessions?session_key=latest')) {
          return new Response(
            JSON.stringify([
              {
                session_key: 99901,
                meeting_key: 9901,
                session_name: 'Race',
                circuit_short_name: 'Yas Marina',
                country_name: 'United Arab Emirates',
                date_start: '2026-12-06T13:00:00+00:00',
                date_end: '2026-12-06T15:00:00+00:00',
                year: 2026,
              },
            ]),
          );
        }
        if (url.includes('/meetings?meeting_key=9901')) {
          return new Response(
            JSON.stringify([
              {
                meeting_key: 9901,
                meeting_name: 'Abu Dhabi Grand Prix',
                circuit_short_name: 'Yas Marina Circuit',
                country_name: 'United Arab Emirates',
                circuit_info_url: 'https://api.multiviewer.app/api/v1/circuits/70/2026',
              },
            ]),
          );
        }
        return new Response(JSON.stringify([]));
      }),
    );

    const session = await fetchLatestLiveSession();
    expect(session).not.toBeNull();
    expect(session?.meetingName).toBe('ABU DHABI GRAND PRIX');
    expect(session?.currentLap).toBeNull();
    expect(session?.totalLaps).toBeNull();
    expect(session?.trackTemp).toBeNull();
    expect(session?.airTemp).toBeNull();
    expect(session?.windSpeed).toBeNull();
    expect(session?.rainfall).toBeNull();
  });

  it('parses real MultiViewer circuit corners, marshal sectors, and mini-sector indexes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            x: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
            y: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
            rotation: 280,
            corners: [{ number: 1, angle: -35, trackPosition: { x: 42, y: 26 } }],
            marshalSectors: [{ number: 14, trackPosition: { x: 75, y: 80 } }],
            miniSectorsIndexes: [2, 4, 6, 8, 9, 10],
          }),
        ),
      ),
    );

    const geo = await fetchCircuitGeometry('https://api.multiviewer.app/api/v1/circuits/70/2026');
    expect(geo).not.toBeNull();
    expect(geo?.rotation).toBe(280);
    expect(geo?.corners).toEqual([{ number: 1, x: 42, y: 26, angle: -35 }]);
    expect(geo?.marshalSectors).toEqual([{ number: 14, x: 75, y: 80 }]);
    expect(geo?.miniSectorsIndexes).toEqual([2, 4, 6, 8, 9, 10]);
  });

  it('preserves null lap numbers in race control and null compound/lapEnd in stints', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes('/race_control?session_key=99902')) {
          return new Response(
            JSON.stringify([
              { date: '2026-12-06T13:00:00Z', lap_number: null, flag: 'GREEN', message: 'GREEN LIGHT' },
            ]),
          );
        }
        if (url.includes('/stints?session_key=99902')) {
          return new Response(
            JSON.stringify([
              { driver_number: 1, compound: null, lap_start: 1, lap_end: null, tyre_age_at_start: 0 },
            ]),
          );
        }
        return new Response(JSON.stringify([]));
      }),
    );

    const rc = await fetchLatestRaceControl(99902);
    expect(rc.items).toHaveLength(1);
    expect(rc.items[0].lap).toBeNull();

    const stints = await fetchLatestTyreStints(99902);
    expect(stints.get(1)).toEqual({
      compound: null,
      lapStart: 1,
      lapEnd: null,
      tyreAgeAtStart: 0,
    });
  });

  it('formats lap times and replay clocks accurately', () => {
    expect(formatLapTime(88.84)).toBe('1:28.840');
    expect(formatLapTime(94.812)).toBe('1:34.812');
    expect(formatReplayClock(92_000)).toBe('01:32');
    expect(formatReplayClock(5_162_000)).toBe('1:26:02');
  });

  it('interpolates real OpenF1 location samples smoothly and builds replay lap ranges', () => {
    const { tracks, durationMs, minMs } = buildDriverLocationTracks([
      { driverNumber: 3, x: 100, y: 200, date: '2026-12-06T14:25:00.000Z' },
      { driverNumber: 3, x: 200, y: 400, date: '2026-12-06T14:25:01.000Z' },
    ]);

    expect(durationMs).toBe(1000);
    const mid = interpolateCarLocations(tracks, minMs + 500).get(3);
    expect(mid).toEqual({ x: 150, y: 300 });

    const ranges = buildReplayLapRanges([
      { driver_number: 3, lap_number: 1, date_start: '2026-12-06T13:03:00.000Z', lap_duration: 94 },
      { driver_number: 3, lap_number: 2, date_start: '2026-12-06T13:04:34.000Z', lap_duration: 90 },
    ]);
    expect(ranges).toHaveLength(2);
    expect(ranges[0].lapNumber).toBe(1);
    expect(ranges[0].endMs).toBe(ranges[1].startMs);
    expect(ranges[1].endMs - ranges[1].startMs).toBe(90_000);
  });

  it('retries automatically on HTTP 429 and deduplicates concurrent identical requests', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        calls += 1;
        if (calls === 1) {
          return new Response('Too Many Requests', { status: 429 });
        }
        return new Response(
          JSON.stringify([{ driver_number: 3, name_acronym: 'VER', full_name: 'Max Verstappen' }]),
        );
      }),
    );

    const [a, b] = await Promise.all([fetchSessionDrivers(77777), fetchSessionDrivers(77777)]);
    expect(calls).toBe(2);
    expect(a).toHaveLength(1);
    expect(b).toEqual(a);
  });
});
