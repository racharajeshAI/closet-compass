import type { TempBucket, WeatherSnapshot } from '../../../shared/types/domain';
import { isRain, isSnow } from '../../../shared/lib/weatherCodes';

export const COLOR_TIP: Record<TempBucket, string> = {
  freezing: 'Dark, heat-holding layers — black, charcoal, deep navy under a warm shell.',
  cold: 'Deep, warm tones — espresso, oxblood, forest green hold heat and read seasonal.',
  cool: 'Grounded mid-tones — denim, olive, rust and camel layer well here.',
  mild: 'Balanced neutrals with one warm accent — stone, cream, terracotta.',
  warm: 'Light and breathable — sand, sky blue, sage and soft white.',
  hot: 'Pale and reflective — white, linen, pastel blue to bounce the sun off you.',
};
export const PALETTE: Record<TempBucket, string[]> = {
  freezing: ['#1f2127', '#2b3340', '#3a2b2b'],
  cold: ['#2b2b33', '#4a3a36', '#5c2a22'],
  cool: ['#3a5a78', '#6f6a3a', '#9e5436'],
  mild: ['#6E7C5B', '#C29B45', '#e8e0d2'],
  warm: ['#d9c9a3', '#9fb6c4', '#aebfa0'],
  hot: ['#f4efe6', '#cfe0e6', '#e7d3b8'],
};

/** Human-readable weather factors that influence the outfit. */
export function factorsFor(w: WeatherSnapshot): string[] {
  const f: string[] = [];
  if (isSnow(w.code)) f.push('snow likely');
  else if (isRain(w.code) || w.precipProb >= 50) f.push(`rain ${w.precipProb >= 50 ? `${w.precipProb}%` : 'likely'}`);
  else if (w.precipProb >= 30) f.push(`${w.precipProb}% chance of rain`);
  if (w.windSpeed >= 22) f.push(`strong wind ${w.windSpeed} mph`);
  else if (w.windSpeed >= 14) f.push(`breezy ${w.windSpeed} mph`);
  if (w.humidity >= 75 && w.feelsLike >= 70) f.push(`humid ${w.humidity}%`);
  if (w.uv >= 8) f.push(`very high UV ${w.uv}`);
  else if (w.uv >= 6) f.push(`high UV ${w.uv}`);
  if (Math.abs(w.feelsLike - w.temp) >= 6) f.push(`feels like ${w.feelsLike}°`);
  return f;
}

/** Should the outfit include an outer layer? Cool enough, OR wind/rain driven. */
export function wantsOuter(w: WeatherSnapshot): boolean {
  if (w.feelsLike < 62) return true;
  if (isRain(w.code) || w.precipProb >= 50) return true;
  if (w.windSpeed >= 18 && w.feelsLike < 72) return true;
  return false;
}
