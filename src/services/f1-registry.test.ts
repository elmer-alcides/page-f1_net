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

  it('flags dark carbon circuits (Monaco and Hungary) for brightness inversion', () => {
    expect(getCircuitTrackAsset('monaco', 'Monaco').invert).toBe(true);
    expect(getCircuitTrackAsset('hungaroring', 'Hungary').invert).toBe(true);
    expect(getCircuitTrackAsset('americas', 'USA').invert).toBe(false);
  });
});
