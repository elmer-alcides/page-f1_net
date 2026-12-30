import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import {
  clearJolpicaCache,
  fetchCalendarRaces,
  fetchConstructorStandings,
  fetchDriverSeasonResults,
  fetchDriverStandings,
} from './jolpica.service';

describe('jolpica.service', () => {
  beforeEach(() => {
    clearJolpicaCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('parses driver standings without fabricating a fallback constructor name', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            MRData: {
              StandingsTable: {
                season: '2026',
                StandingsLists: [
                  {
                    DriverStandings: [
                      {
                        position: '1',
                        points: '412',
                        wins: '9',
                        Driver: {
                          driverId: 'max_verstappen',
                          permanentNumber: '3',
                          code: 'VER',
                          givenName: 'Max',
                          familyName: 'Verstappen',
                          dateOfBirth: '1997-09-30',
                          nationality: 'Dutch',
                        },
                        Constructors: [
                          { constructorId: 'red_bull', name: 'Red Bull', nationality: 'Austrian' },
                        ],
                      },
                      {
                        position: '2',
                        points: '10',
                        wins: '0',
                        Driver: {
                          driverId: 'rookie_driver',
                          givenName: 'Test',
                          familyName: 'Rookie',
                          dateOfBirth: '2005-01-01',
                          nationality: 'British',
                        },
                        Constructors: [],
                      },
                    ],
                  },
                ],
              },
            },
          }),
        ),
      ),
    );

    const { season, standings } = await fetchDriverStandings();
    expect(season).toBe('2026');
    expect(standings).toHaveLength(2);
    expect(standings[0]).toMatchObject({
      position: 1,
      points: 412,
      wins: 9,
      code: 'VER',
      teamName: 'Red Bull',
      teamSlug: 'redbullracing',
      countryCode: 'NL',
    });
    expect(standings[1].teamName).toBe('');
    expect(standings[1].code).toBe('ROO');
  });

  it('maps constructor standings and links drivers belonging to each constructor', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            MRData: {
              StandingsTable: {
                StandingsLists: [
                  {
                    ConstructorStandings: [
                      {
                        position: '1',
                        points: '650',
                        wins: '12',
                        Constructor: {
                          constructorId: 'mclaren',
                          name: 'McLaren',
                          nationality: 'British',
                        },
                      },
                    ],
                  },
                ],
              },
            },
          }),
        ),
      ),
    );

    const mockDrivers = [
      {
        position: 2,
        points: 340,
        wins: 6,
        driverId: 'piastri',
        code: 'PIA',
        permanentNumber: '81',
        givenName: 'Oscar',
        familyName: 'Piastri',
        dateOfBirth: '2001-04-06',
        nationality: 'Australian',
        countryCode: 'AU',
        teamName: 'McLaren',
        teamSlug: 'mclaren' as const,
        teamColor: '#FF8000',
        headshotUrl: null,
      },
    ];

    const constructors = await fetchConstructorStandings(mockDrivers);
    expect(constructors).toHaveLength(1);
    expect(constructors[0].teamSlug).toBe('mclaren');
    expect(constructors[0].drivers).toHaveLength(1);
    expect(constructors[0].drivers[0].code).toBe('PIA');
  });

  it('classifies calendar rounds into completed, next, and upcoming without inventing missing times', async () => {
    const futureYear = new Date().getFullYear() + 2;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        if (url.includes('/results/1.json')) {
          return new Response(
            JSON.stringify({
              MRData: {
                RaceTable: {
                  Races: [
                    {
                      round: '1',
                      raceName: 'Australian Grand Prix',
                      date: '2026-03-08',
                      Circuit: {
                        circuitId: 'albert_park',
                        circuitName: 'Albert Park',
                        Location: { locality: 'Melbourne', country: 'Australia' },
                      },
                      Results: [
                        {
                          grid: '1',
                          position: '1',
                          positionText: '1',
                          points: '25',
                          status: 'Finished',
                          Driver: { driverId: 'antonelli', familyName: 'Antonelli', code: 'ANT' },
                          Constructor: { name: 'Mercedes' },
                        },
                      ],
                    },
                  ],
                },
              },
            }),
          );
        }

        return new Response(
          JSON.stringify({
            MRData: {
              RaceTable: {
                Races: [
                  {
                    round: '1',
                    raceName: 'Australian Grand Prix',
                    date: '2026-03-08',
                    time: '04:00:00Z',
                    Circuit: {
                      circuitId: 'albert_park',
                      circuitName: 'Albert Park',
                      Location: { locality: 'Melbourne', country: 'Australia' },
                    },
                  },
                  {
                    round: '2',
                    raceName: 'Future Next GP',
                    date: `${futureYear}-05-10`,
                    Circuit: {
                      circuitId: 'monaco',
                      circuitName: 'Circuit de Monaco',
                      Location: { locality: 'Monte-Carlo', country: 'Monaco' },
                    },
                  },
                  {
                    round: '3',
                    raceName: 'Future Upcoming GP',
                    date: `${futureYear}-06-15`,
                    time: '13:00:00Z',
                    Circuit: {
                      circuitId: 'monza',
                      circuitName: 'Autodromo Nazionale Monza',
                      Location: { locality: 'Monza', country: 'Italy' },
                    },
                  },
                ],
              },
            },
          }),
        );
      }),
    );

    const races = await fetchCalendarRaces();
    expect(races).toHaveLength(3);
    expect(races[0].status).toBe('completed');
    expect(races[0].winner?.code).toBe('ANT');
    expect(races[1].status).toBe('next');
    expect(races[1].time).toBe(''); // No fabricated 14:00:00Z
    expect(races[2].status).toBe('upcoming');
    expect(races[2].time).toBe('13:00:00Z');
  });

  it('parses driver season results including retirements', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            MRData: {
              RaceTable: {
                Races: [
                  {
                    round: '1',
                    raceName: 'Australian Grand Prix',
                    date: '2026-03-08',
                    Circuit: {
                      circuitId: 'albert_park',
                      circuitName: 'Albert Park',
                      Location: { locality: 'Melbourne', country: 'Australia' },
                    },
                    Results: [
                      {
                        grid: '3',
                        position: '1',
                        positionText: '1',
                        points: '25',
                        status: 'Finished',
                        Driver: { driverId: 'verstappen', familyName: 'Verstappen', code: 'VER' },
                        Constructor: { name: 'Red Bull' },
                      },
                    ],
                  },
                  {
                    round: '2',
                    raceName: 'Chinese Grand Prix',
                    date: '2026-03-15',
                    Circuit: {
                      circuitId: 'shanghai',
                      circuitName: 'Shanghai International Circuit',
                      Location: { locality: 'Shanghai', country: 'China' },
                    },
                    Results: [
                      {
                        grid: '2',
                        positionText: 'R',
                        points: '0',
                        status: 'Retired',
                        Driver: { driverId: 'verstappen', familyName: 'Verstappen', code: 'VER' },
                        Constructor: { name: 'Red Bull' },
                      },
                    ],
                  },
                ],
              },
            },
          }),
        ),
      ),
    );

    const results = await fetchDriverSeasonResults('verstappen');
    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({ round: 1, position: 1, points: 25 });
    expect(results[1]).toMatchObject({ round: 2, position: null, positionText: 'R', points: 0 });
  });
});
