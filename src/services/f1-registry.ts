import type { TeamMeta, TeamSlug } from '@/types/f1';

export const TEAM_REGISTRY: Record<TeamSlug, TeamMeta> = {
  mercedes: {
    slug: 'mercedes',
    displayName: 'Mercedes',
    color: '#00D7B6',
    gradientStart: '#062622',
    gradientEnd: '#00D7B6',
    country: 'Alemania',
    countryCode: 'DE',
    carUrl: '/assets/cars/mercedes.webp',
    logoUrl: '/assets/logos/mercedes.webp',
    logoScaleClass: 'standard',
  },
  ferrari: {
    slug: 'ferrari',
    displayName: 'Ferrari',
    color: '#ED1131',
    gradientStart: '#3D020B',
    gradientEnd: '#ED1131',
    country: 'Italia',
    countryCode: 'IT',
    carUrl: '/assets/cars/ferrari.webp',
    logoUrl: '/assets/logos/ferrari.webp',
    logoScaleClass: 'tall',
  },
  redbullracing: {
    slug: 'redbullracing',
    displayName: 'Red Bull Racing',
    color: '#4781D7',
    gradientStart: '#0D1C3A',
    gradientEnd: '#4781D7',
    country: 'Austria',
    countryCode: 'AT',
    carUrl: '/assets/cars/redbullracing.webp',
    logoUrl: '/assets/logos/redbullracing.webp',
    logoScaleClass: 'wide',
  },
  mclaren: {
    slug: 'mclaren',
    displayName: 'McLaren',
    color: '#F47600',
    gradientStart: '#3D1D00',
    gradientEnd: '#F47600',
    country: 'Reino Unido',
    countryCode: 'GB',
    carUrl: '/assets/cars/mclaren.webp',
    logoUrl: '/assets/logos/mclaren.webp',
    logoScaleClass: 'wide',
  },
  astonmartin: {
    slug: 'astonmartin',
    displayName: 'Aston Martin',
    color: '#229971',
    gradientStart: '#07261C',
    gradientEnd: '#229971',
    country: 'Reino Unido',
    countryCode: 'GB',
    carUrl: '/assets/cars/astonmartin.webp',
    logoUrl: '/assets/logos/astonmartin.webp',
    logoScaleClass: 'wide',
  },
  alpine: {
    slug: 'alpine',
    displayName: 'Alpine F1 Team',
    color: '#00A1E8',
    gradientStart: '#00253B',
    gradientEnd: '#00A1E8',
    country: 'Francia',
    countryCode: 'FR',
    carUrl: '/assets/cars/alpine.webp',
    logoUrl: '/assets/logos/alpine.webp',
    logoScaleClass: 'standard',
  },
  haasf1team: {
    slug: 'haasf1team',
    displayName: 'Haas F1 Team',
    color: '#9C9FA2',
    gradientStart: '#1D2024',
    gradientEnd: '#7B8086',
    country: 'Estados Unidos',
    countryCode: 'US',
    carUrl: '/assets/cars/haasf1team.webp',
    logoUrl: '/assets/logos/haasf1team.webp',
    logoScaleClass: 'standard',
  },
  williams: {
    slug: 'williams',
    displayName: 'Williams',
    color: '#1868DB',
    gradientStart: '#071B3B',
    gradientEnd: '#1868DB',
    country: 'Reino Unido',
    countryCode: 'GB',
    carUrl: '/assets/cars/williams.webp',
    logoUrl: '/assets/logos/williams.webp',
    logoScaleClass: 'standard',
  },
  racingbulls: {
    slug: 'racingbulls',
    displayName: 'RB F1 Team',
    color: '#6C98FF',
    gradientStart: '#0E1D4A',
    gradientEnd: '#6C98FF',
    country: 'Italia',
    countryCode: 'IT',
    carUrl: '/assets/cars/racingbulls.webp',
    logoUrl: '/assets/logos/racingbulls.webp',
    logoScaleClass: 'wide',
  },
  audi: {
    slug: 'audi',
    displayName: 'Audi',
    color: '#F50537',
    gradientStart: '#3A020E',
    gradientEnd: '#F50537',
    country: 'Alemania',
    countryCode: 'DE',
    carUrl: '/assets/cars/audi.webp',
    logoUrl: '/assets/logos/audi.webp',
    logoScaleClass: 'wide',
  },
  cadillac: {
    slug: 'cadillac',
    displayName: 'Cadillac F1 Team',
    color: '#909090',
    gradientStart: '#16181C',
    gradientEnd: '#5D6169',
    country: 'Estados Unidos',
    countryCode: 'US',
    carUrl: '/assets/cars/cadillac.webp',
    logoUrl: '/assets/logos/cadillac.webp',
    logoScaleClass: 'wide',
  },
};

export function resolveTeamSlug(teamName: string): TeamSlug {
  const normalized = teamName.toLowerCase().trim();
  if (normalized.includes('mercedes')) return 'mercedes';
  if (normalized.includes('ferrari')) return 'ferrari';
  if (normalized.includes('red bull')) return 'redbullracing';
  if (normalized.includes('mclaren')) return 'mclaren';
  if (normalized.includes('aston')) return 'astonmartin';
  if (normalized.includes('alpine')) return 'alpine';
  if (normalized.includes('haas')) return 'haasf1team';
  if (normalized.includes('williams')) return 'williams';
  if (normalized.includes('rb') || normalized.includes('racing bulls') || normalized.includes('visa')) {
    return 'racingbulls';
  }
  if (normalized.includes('audi') || normalized.includes('sauber') || normalized.includes('kick')) {
    return 'audi';
  }
  if (normalized.includes('cadillac')) return 'cadillac';
  return 'mercedes';
}

export function getTeamMeta(teamName: string): TeamMeta {
  return TEAM_REGISTRY[resolveTeamSlug(teamName)];
}

const NATIONALITY_TO_CODE: Record<string, string> = {
  Italian: 'IT',
  Dutch: 'NL',
  British: 'GB',
  Monegasque: 'MC',
  Australian: 'AU',
  French: 'FR',
  'New Zealander': 'NZ',
  Argentine: 'AR',
  Spanish: 'ES',
  German: 'DE',
  Brazilian: 'BR',
  Thai: 'TH',
  Finnish: 'FI',
  Canadian: 'CA',
  Mexican: 'MX',
  Japanese: 'JP',
  American: 'US',
  Austrian: 'AT',
  Swiss: 'CH',
  Danish: 'DK',
  Chinese: 'CN',
  Swedish: 'SE',
};

const COUNTRY_TO_CODE: Record<string, string> = {
  Australia: 'AU',
  China: 'CN',
  Japan: 'JP',
  Bahrain: 'BH',
  'Saudi Arabia': 'SA',
  USA: 'US',
  'United States': 'US',
  Canada: 'CA',
  Monaco: 'MC',
  Spain: 'ES',
  Austria: 'AT',
  UK: 'GB',
  'United Kingdom': 'GB',
  Belgium: 'BE',
  Hungary: 'HU',
  Netherlands: 'NL',
  Italy: 'IT',
  Azerbaijan: 'AZ',
  Malaysia: 'MY',
  Singapore: 'SG',
  Mexico: 'MX',
  Brazil: 'BR',
  Qatar: 'QA',
  UAE: 'AE',
  'United Arab Emirates': 'AE',
};

const NATIONALITY_ES: Record<string, string> = {
  Italian: 'Italia',
  Dutch: 'Países Bajos',
  British: 'Reino Unido',
  Monegasque: 'Mónaco',
  Australian: 'Australia',
  French: 'Francia',
  'New Zealander': 'Nueva Zelanda',
  Argentine: 'Argentina',
  Spanish: 'España',
  German: 'Alemania',
  Brazilian: 'Brasil',
  Thai: 'Tailandia',
  Finnish: 'Finlandia',
  Canadian: 'Canadá',
  Mexican: 'México',
  Japanese: 'Japón',
  American: 'Estados Unidos',
  Austrian: 'Austria',
  Swiss: 'Suiza',
  Danish: 'Dinamarca',
  Chinese: 'China',
  Swedish: 'Suecia',
};

export function getCountryNameEs(nationality: string): string {
  return NATIONALITY_ES[nationality] || nationality;
}

export function getCountryCodeFromNationality(nationality: string): string {
  return NATIONALITY_TO_CODE[nationality] || 'UN';
}

export function getCountryCodeFromCountry(country: string): string {
  return COUNTRY_TO_CODE[country] || 'UN';
}

const LOCAL_2026_TRACKS = new Set([
  'albert_park', 'shanghai', 'suzuka', 'miami', 'villeneuve', 'monaco',
  'catalunya', 'red_bull_ring', 'silverstone', 'spa', 'hungaroring', 'zandvoort',
  'monza', 'madring', 'baku', 'sepang', 'marina_bay', 'americas',
  'rodriguez', 'interlagos', 'vegas', 'losail', 'yas_marina', 'bahrain', 'jeddah',
]);

export function getCircuitTrackAsset(circuitId: string, country: string): { url: string; invert: boolean } {
  if (LOCAL_2026_TRACKS.has(circuitId)) {
    return {
      url: `/assets/tracks/${circuitId}.svg`,
      invert: false,
    };
  }
  const slug = encodeURIComponent(country.toLowerCase().replace(/\s+/g, ''));
  return {
    url: `https://media.formula1.com/image/upload/c_fit,h_704/q_auto/v1740000000/common/f1/2026/track/2026track${slug}whiteoutline.svg`,
    invert: false,
  };
}

const LOCAL_2026_DRIVERS = new Set([
  'ANT', 'RUS', 'VER', 'HAD', 'NOR', 'PIA', 'HAM', 'LEC',
  'LAW', 'LIN', 'GAS', 'COL', 'BEA', 'OCO', 'BOR', 'HUL',
  'SAI', 'ALB', 'ALO', 'STR', 'BOT', 'PER', 'TSU', 'HIR', 'CAM',
]);

export function getDriverPortraitUrl(code: string, openF1Fallback: string | null): string | null {
  const upper = code.toUpperCase();
  if (LOCAL_2026_DRIVERS.has(upper)) {
    return `/assets/drivers/${upper.toLowerCase()}.webp`;
  }
  if (openF1Fallback) {
    return openF1Fallback.replace('1col/image.png', '4col/image.png');
  }
  return null;
}
