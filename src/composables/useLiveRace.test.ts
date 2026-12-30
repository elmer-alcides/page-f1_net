import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { clearOpenF1Cache, setOpenF1RateLimitMs } from '@/services/openf1.service';
import { useLiveRace } from './useLiveRace';

describe('useLiveRace replay synchronization', () => {
  beforeEach(() => {
    setOpenF1RateLimitMs(0);
    clearOpenF1Cache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads real OpenF1 + MultiViewer telemetry and syncs positions, stints, flags, and DNF when scrubbing laps', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes('/sessions?session_key=latest')) {
          return new Response(
            JSON.stringify([
              {
                session_key: 88001,
                meeting_key: 8801,
                session_name: 'Race',
                circuit_short_name: 'Yas Marina Circuit',
                country_name: 'United Arab Emirates',
                date_start: '2026-12-06T13:00:00+00:00',
                date_end: '2026-12-06T15:00:00+00:00',
                year: 2026,
              },
            ]),
          );
        }
        if (url.includes('/meetings?meeting_key=8801')) {
          return new Response(
            JSON.stringify([
              {
                meeting_key: 8801,
                meeting_name: 'Abu Dhabi Grand Prix',
                circuit_short_name: 'Yas Marina Circuit',
                country_name: 'United Arab Emirates',
                circuit_info_url: 'https://api.multiviewer.app/api/v1/circuits/70/2026',
              },
            ]),
          );
        }
        if (url.includes('multiviewer.app')) {
          return new Response(
            JSON.stringify({
              x: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
              y: [0, 5, 10, 15, 20, 25, 30, 25, 20, 10, 0],
              rotation: 280,
              corners: [{ number: 1, angle: 0, trackPosition: { x: 20, y: 10 } }],
              marshalSectors: [{ number: 8, trackPosition: { x: 50, y: 25 } }],
              miniSectorsIndexes: [2, 4, 6, 8, 9, 10],
            }),
          );
        }
        if (url.includes('/weather?session_key=88001')) {
          return new Response(
            JSON.stringify([
              { track_temperature: 30.2, air_temperature: 25.1, wind_speed: 2.0, rainfall: 0 },
            ]),
          );
        }
        if (url.includes('/drivers?session_key=88001')) {
          return new Response(
            JSON.stringify([
              { driver_number: 3, name_acronym: 'VER', full_name: 'Max Verstappen', team_name: 'Red Bull Racing', team_colour: '3671C6' },
              { driver_number: 81, name_acronym: 'PIA', full_name: 'Oscar Piastri', team_name: 'McLaren', team_colour: 'FF8000' },
              { driver_number: 77, name_acronym: 'BOT', full_name: 'Valtteri Bottas', team_name: 'Cadillac', team_colour: '909090' },
            ]),
          );
        }
        if (url.includes('/session_result?session_key=88001')) {
          return new Response(
            JSON.stringify([
              { position: 1, driver_number: 3, number_of_laps: 3, dnf: false, dns: false, dsq: false, gap_to_leader: 0 },
              { position: 2, driver_number: 81, number_of_laps: 3, dnf: false, dns: false, dsq: false, gap_to_leader: 1.5 },
              { position: null, driver_number: 77, number_of_laps: 1, dnf: true, dns: false, dsq: false, gap_to_leader: null },
            ]),
          );
        }
        if (url.includes('/stints?session_key=88001')) {
          return new Response(
            JSON.stringify([
              { driver_number: 3, compound: 'MEDIUM', lap_start: 1, lap_end: 2, tyre_age_at_start: 0 },
              { driver_number: 3, compound: 'SOFT', lap_start: 3, lap_end: 3, tyre_age_at_start: 0 },
              { driver_number: 81, compound: 'HARD', lap_start: 1, lap_end: 3, tyre_age_at_start: 0 },
              { driver_number: 77, compound: 'SOFT', lap_start: 1, lap_end: 1, tyre_age_at_start: 0 },
            ]),
          );
        }
        if (url.includes('/race_control?session_key=88001')) {
          return new Response(
            JSON.stringify([
              { date: '2026-12-06T13:03:05+00:00', lap_number: 1, sector: 8, flag: 'YELLOW', message: 'YELLOW IN TRACK SECTOR 8' },
              { date: '2026-12-06T13:04:40+00:00', lap_number: 2, sector: 8, flag: 'CLEAR', message: 'CLEAR IN TRACK SECTOR 8' },
            ]),
          );
        }
        if (url.includes('/laps?session_key=88001')) {
          return new Response(
            JSON.stringify([
              { driver_number: 81, lap_number: 1, date_start: '2026-12-06T13:03:00+00:00', lap_duration: 94.0, st_speed: 320 },
              { driver_number: 3, lap_number: 1, date_start: '2026-12-06T13:03:01+00:00', lap_duration: 94.5, st_speed: 325 },
              { driver_number: 77, lap_number: 1, date_start: '2026-12-06T13:03:02+00:00', lap_duration: 96.0, st_speed: 310 },
              { driver_number: 3, lap_number: 2, date_start: '2026-12-06T13:04:34+00:00', lap_duration: 87.335, st_speed: 343 },
              { driver_number: 81, lap_number: 2, date_start: '2026-12-06T13:04:35+00:00', lap_duration: 88.2, st_speed: 332 },
              { driver_number: 3, lap_number: 3, date_start: '2026-12-06T13:06:02+00:00', lap_duration: 88.1, st_speed: 339 },
              { driver_number: 81, lap_number: 3, date_start: '2026-12-06T13:06:03+00:00', lap_duration: 88.4, st_speed: 330 },
            ]),
          );
        }
        if (url.includes('/position?session_key=88001')) {
          return new Response(
            JSON.stringify([
              { date: '2026-12-06T13:03:05+00:00', driver_number: 81, position: 1 },
              { date: '2026-12-06T13:03:05+00:00', driver_number: 3, position: 2 },
              { date: '2026-12-06T13:03:05+00:00', driver_number: 77, position: 3 },
              { date: '2026-12-06T13:04:50+00:00', driver_number: 3, position: 1 },
              { date: '2026-12-06T13:04:50+00:00', driver_number: 81, position: 2 },
            ]),
          );
        }
        if (url.includes('/location?session_key=88001')) {
          return new Response(
            JSON.stringify([
              { date: '2026-12-06T13:03:00+00:00', driver_number: 3, x: 10, y: 5 },
              { date: '2026-12-06T13:04:34+00:00', driver_number: 3, x: 50, y: 25 },
            ]),
          );
        }
        if (url.includes('/intervals?session_key=88001')) {
          return new Response(
            JSON.stringify([
              { date: '2026-12-06T13:03:05+00:00', driver_number: 81, gap_to_leader: 0, interval: 0 },
              { date: '2026-12-06T13:03:05+00:00', driver_number: 3, gap_to_leader: 0.812, interval: 0.812 },
            ]),
          );
        }
        return new Response(JSON.stringify([]));
      }),
    );

    const live = useLiveRace();
    await live.initLiveSession([]);

    expect(live.session.value?.meetingName).toBe('ABU DHABI GRAND PRIX');
    expect(live.session.value?.totalLaps).toBe(3);
    expect(live.circuitGeometry.value?.corners).toHaveLength(1);
    expect(live.telemetryStats.value.fastestLap).toEqual({
      time: '1:27.335',
      driverCode: 'VER',
      lapNumber: 2,
    });
    expect(live.telemetryStats.value.topSpeed).toEqual({
      speedKmh: 343,
      driverCode: 'VER',
    });

    // Seek to Lap 1 (10 seconds into lap 1): PIA leads, BOT is still active, Sector 8 is yellow!
    live.seekReplayToMs(10_000);
    expect(live.replayCurrentLap.value).toBe(1);
    expect(live.flagStatus.value).toBe('yellow');
    expect(live.yellowSectors.value).toEqual([8]);
    expect(live.rows.value[0].code).toBe('PIA');
    const botOnLap1 = live.rows.value.find((r) => r.code === 'BOT');
    expect(botOnLap1?.status).toBe('active');
    const verOnLap1 = live.rows.value.find((r) => r.code === 'VER');
    expect(verOnLap1?.tyre).toBe('M');

    // Seek to Lap 3: VER leads on SOFT tyres, BOT is now DNF, yellow flag cleared
    live.seekToLap(3);
    expect(live.replayCurrentLap.value).toBe(3);
    expect(live.flagStatus.value).toBe('green');
    expect(live.yellowSectors.value).toEqual([]);
    expect(live.rows.value[0].code).toBe('VER');
    expect(live.rows.value[0].tyre).toBe('S');
    const botOnLap3 = live.rows.value.find((r) => r.code === 'BOT');
    expect(botOnLap3?.status).toBe('out');
    expect(botOnLap3?.statusLabel).toBe('DNF');

    // Speed cycling
    expect(live.replaySpeed.value).toBe(1);
    live.cycleReplaySpeed();
    expect(live.replaySpeed.value).toBe(2);
    live.cycleReplaySpeed();
    expect(live.replaySpeed.value).toBe(4);
    live.cycleReplaySpeed();
    expect(live.replaySpeed.value).toBe(1);
  });
});
