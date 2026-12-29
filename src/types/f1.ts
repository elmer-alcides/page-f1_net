export type TeamSlug =
  | 'mercedes'
  | 'ferrari'
  | 'redbullracing'
  | 'mclaren'
  | 'astonmartin'
  | 'alpine'
  | 'haasf1team'
  | 'williams'
  | 'racingbulls'
  | 'audi'
  | 'cadillac';

export interface TeamMeta {
  slug: TeamSlug;
  displayName: string;
  color: string;
  gradientStart: string;
  gradientEnd: string;
  country: string;
  countryCode: string;
  carUrl: string;
  logoUrl: string;
  logoScaleClass?: 'wide' | 'tall' | 'standard';
}

export interface DriverStanding {
  position: number;
  points: number;
  wins: number;
  driverId: string;
  code: string;
  permanentNumber: string;
  givenName: string;
  familyName: string;
  dateOfBirth: string;
  nationality: string;
  countryCode: string;
  teamName: string;
  teamSlug: TeamSlug;
  teamColor: string;
  headshotUrl: string | null;
}

export interface ConstructorStanding {
  position: number;
  points: number;
  wins: number;
  constructorId: string;
  name: string;
  nationality: string;
  countryCode: string;
  teamSlug: TeamSlug;
  meta: TeamMeta;
  drivers: DriverStanding[];
}

export interface DriverRaceResult {
  round: number;
  raceName: string;
  circuitName: string;
  locality: string;
  country: string;
  date: string;
  grid: number;
  position: number | null;
  positionText: string;
  points: number;
  status: string;
}

export type RoundStatus = 'completed' | 'next' | 'upcoming';

export interface CalendarRace {
  round: number;
  raceName: string;
  circuitId: string;
  circuitName: string;
  locality: string;
  country: string;
  countryCode: string;
  date: string;
  time: string;
  circuitImageUrl: string;
  invertCircuit?: boolean;
  status: RoundStatus;
  winner?: {
    driverId: string;
    familyName: string;
    code: string;
    teamName: string;
    teamSlug: TeamSlug;
    teamColor: string;
  };
}

export type FlagStatus = 'green' | 'yellow' | 'red';
export type TyreCompound = 'S' | 'M' | 'H' | 'I' | 'W';

export interface LiveDriverRow {
  position: number;
  driverNumber: number;
  code: string;
  fullName: string;
  teamSlug: TeamSlug;
  teamColor: string;
  gapToLeader: number;
  interval: number;
  tyre: TyreCompound;
  stintLaps: number;
  lastLap: string;
  lapHighlight: 'purple' | 'green' | 'none';
  status: 'active' | 'out';
  trackProgress: number;
  speedFactor: number;
  delta?: 'up' | 'down' | null;
}

export interface RaceControlItem {
  id: string;
  lap: number;
  tag: 'DRS' | 'RÁPIDA' | 'BOXES' | 'PISTA' | 'AMARILLA' | 'ROJA' | 'REBASE' | 'OUT';
  message: string;
  tone: 'green' | 'purple' | 'neutral' | 'yellow' | 'red';
}

export interface LiveSessionInfo {
  sessionKey: number;
  meetingName: string;
  sessionName: string;
  circuitShortName: string;
  countryName: string;
  dateStart: string;
  dateEnd: string;
  isLiveNow: boolean;
  currentLap: number;
  totalLaps: number;
  trackTemp: number;
  airTemp: number;
  windSpeed: number;
  rainfall: boolean;
}
