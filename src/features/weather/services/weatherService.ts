import { STATES, SESSIONS } from '../../../shared/lib/usStates';
import type { WeatherNow, DayForecast, SessionForecast } from '../../../shared/types/domain';

const BASE = 'https://api.open-meteo.com/v1/forecast';

/** Batched current weather for all 50 state capitals. */
export async function fetchAllStates(): Promise<Record<string, WeatherNow>> {
  const lat = STATES.map(s => s.lat).join(',');
  const lon = STATES.map(s => s.lon).join(',');
  const url = `${BASE}?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&temperature_unit=fahrenheit&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('weather ' + res.status);
  const data = await res.json();
  const arr = Array.isArray(data) ? data : [data];
  const out: Record<string, WeatherNow> = {};
  arr.forEach((o: any, i: number) => {
    const s = STATES[i];
    if (s && o.current) out[s.name] = { temp: Math.round(o.current.temperature_2m), code: o.current.weather_code, city: s.city };
  });
  return out;
}

interface RawForecast {
  hourly?: {
    time: string[]; temperature_2m: number[]; apparent_temperature: number[];
    weather_code: number[]; precipitation_probability: number[];
    wind_speed_10m: number[]; relative_humidity_2m: number[]; uv_index: number[];
  };
  daily?: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; weather_code: number[] };
}

export async function fetchForecast(lat: number, lon: number, start: string, end: string): Promise<RawForecast> {
  const hourly = 'temperature_2m,apparent_temperature,weather_code,precipitation_probability,wind_speed_10m,relative_humidity_2m,uv_index';
  const url = `${BASE}?latitude=${lat}&longitude=${lon}` +
    `&hourly=${hourly}&daily=temperature_2m_max,temperature_2m_min,weather_code` +
    `&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&start_date=${start}&end_date=${end}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('forecast ' + res.status);
  return res.json();
}

function fmtLabel(dateStr: string): string {
  return new Date(dateStr + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
const num = (a: number[] | undefined, i: number, d = 0) => (a && a[i] != null ? a[i] : d);

/** Normalize a raw forecast into morning/afternoon/evening snapshots per day. */
export function toDays(fc: RawForecast): DayForecast[] {
  const dates = fc.daily?.time || [];
  const H = fc.hourly;
  return dates.map(dt => {
    const sessions: SessionForecast[] = SESSIONS.map(({ name, emoji, hour }) => {
      const hh = String(hour).padStart(2, '0') + ':00';
      const i = (H?.time || []).findIndex(t => t.startsWith(dt) && t.endsWith(hh));
      if (i >= 0 && H) {
        const t = Math.round(H.temperature_2m[i]);
        return {
          session: name, emoji, hour, temp: t,
          feelsLike: Math.round(num(H.apparent_temperature, i, t)),
          code: H.weather_code[i],
          precipProb: Math.round(num(H.precipitation_probability, i)),
          windSpeed: Math.round(num(H.wind_speed_10m, i)),
          humidity: Math.round(num(H.relative_humidity_2m, i)),
          uv: Math.round(num(H.uv_index, i)),
        };
      }
      // fall back to the daily mean
      const di = dates.indexOf(dt);
      const t = Math.round((fc.daily!.temperature_2m_max[di] + fc.daily!.temperature_2m_min[di]) / 2);
      return { session: name, emoji, hour, temp: t, feelsLike: t, code: fc.daily!.weather_code[di], precipProb: 0, windSpeed: 0, humidity: 0, uv: 0 };
    });
    return { date: dt, label: fmtLabel(dt), sessions };
  });
}

export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
