import { describe, expect, it } from 'vite-plus/test';
import {
  getCircuitTrackAsset,
  getCountryCodeFromNationality,
  getTeamMeta,
  resolveTeamSlug,
  TEAM_REGISTRY,
} from './f1-registry';

describe('f1-registry', () => {
  it('resolves all 11 2026 F1 teams including Audi and Cadillac', () => {
    expect(resolveTeamSlug('Mercedes')).toBe('mercedes');
    expect(resolveTeamSlug('Red Bull')).toBe('redbullracing');
    expect(resolveTeamSlug('Red Bull Racing')).toBe('redbullracing');
    expect(resolveTeamSlug('Alpine F1 Team')).toBe('alpine');
    expect(resolveTeamSlug('RB F1 Team')).toBe('racingbulls');
    expect(resolveTeamSlug('Audi')).toBe('audi');
    expect(resolveTeamSlug('Cadillac F1 Team')).toBe('cadillac');
    expect(Object.keys(TEAM_REGISTRY)).toHaveLength(11);
  });

  it('returns local 2026 car and white logo paths for every team', () => {
    const audi = getTeamMeta('Audi');
    expect(audi.carUrl).toBe('/assets/cars/audi.webp');
    expect(audi.logoUrl).toBe('/assets/logos/audi.webp');

    const cadillac = getTeamMeta('Cadillac F1 Team');
    expect(cadillac.carUrl).toBe('/assets/cars/cadillac.webp');
    expect(cadillac.logoUrl).toBe('/assets/logos/cadillac.webp');
  });

  it('maps nationalities to ISO country codes', () => {
    expect(getCountryCodeFromNationality('Italian')).toBe('IT');
    expect(getCountryCodeFromNationality('Argentine')).toBe('AR');
    expect(getCountryCodeFromNationality('British')).toBe('GB');
  });

  it('returns local 2026 pure white SVG track outlines with no inversion needed', () => {
    expect(getCircuitTrackAsset('monaco', 'Monaco')).toEqual({
      url: '/assets/tracks/monaco.svg',
      invert: false,
    });
    expect(getCircuitTrackAsset('madring', 'Spain')).toEqual({
      url: '/assets/tracks/madring.svg',
      invert: false,
    });
    expect(getCircuitTrackAsset('americas', 'USA')).toEqual({
      url: '/assets/tracks/americas.svg',
      invert: false,
    });
  });
});
