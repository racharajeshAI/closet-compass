import { describe, it, expect } from 'vitest';
import { toDays } from './weatherService';

describe('toDays (forecast normalization)', () => {
  const raw = {
    daily: { time: ['2026-05-01'], temperature_2m_max: [70], temperature_2m_min: [50], weather_code: [3] },
    hourly: {
      time: ['2026-05-01T08:00', '2026-05-01T14:00', '2026-05-01T19:00'],
      temperature_2m: [52, 68, 60],
      apparent_temperature: [49, 70, 58],
      weather_code: [3, 1, 2],
      precipitation_probability: [20, 0, 10],
      wind_speed_10m: [8, 12, 6],
      relative_humidity_2m: [70, 45, 60],
      uv_index: [2, 6, 1],
    },
  };
  it('builds three sessions with feels-like and factors data', () => {
    const days = toDays(raw as any);
    expect(days).toHaveLength(1);
    expect(days[0].sessions.map(s => s.session)).toEqual(['Morning', 'Afternoon', 'Evening']);
    expect(days[0].sessions[0].feelsLike).toBe(49);
    expect(days[0].sessions[1].uv).toBe(6);
  });
  it('falls back to the daily mean when an hour is missing', () => {
    const sparse = { daily: raw.daily, hourly: { ...raw.hourly, time: [] } };
    const days = toDays(sparse as any);
    expect(days[0].sessions[0].feelsLike).toBe(60); // (70+50)/2
  });
});
