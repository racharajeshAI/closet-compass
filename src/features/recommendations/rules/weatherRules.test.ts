import { describe, it, expect } from 'vitest';
import { factorsFor, wantsOuter } from './weatherRules';
import type { WeatherSnapshot } from '../../../shared/types/domain';

const base: WeatherSnapshot = { temp: 70, feelsLike: 70, code: 1, precipProb: 0, windSpeed: 4, humidity: 40, uv: 2 };

describe('factorsFor', () => {
  it('flags rain by code and by probability', () => {
    expect(factorsFor({ ...base, code: 63 }).some(f => f.includes('rain'))).toBe(true);
    expect(factorsFor({ ...base, precipProb: 60 }).some(f => f.includes('rain'))).toBe(true);
  });
  it('flags strong wind and high UV', () => {
    expect(factorsFor({ ...base, windSpeed: 25 }).some(f => f.includes('wind'))).toBe(true);
    expect(factorsFor({ ...base, uv: 9 }).some(f => f.includes('UV'))).toBe(true);
  });
  it('stays quiet on a calm mild day', () => {
    expect(factorsFor(base)).toHaveLength(0);
  });
});

describe('wantsOuter', () => {
  it('wants a layer when cool, raining, or windy-and-coolish', () => {
    expect(wantsOuter({ ...base, feelsLike: 55 })).toBe(true);
    expect(wantsOuter({ ...base, code: 65 })).toBe(true);
    expect(wantsOuter({ ...base, windSpeed: 20, feelsLike: 68 })).toBe(true);
  });
  it('does NOT force a layer when hot and clear', () => {
    expect(wantsOuter({ ...base, feelsLike: 84 })).toBe(false);
  });
});
