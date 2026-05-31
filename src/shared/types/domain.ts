// Core runtime domain types shared across features.
export type Category =
  | 'top' | 'bottom' | 'outerwear' | 'footwear' | 'headwear' | 'accessory' | 'dress';
export type Warmth = 'hot' | 'warm' | 'mild' | 'cool' | 'cold';
export type TempBucket = 'freezing' | 'cold' | 'cool' | 'mild' | 'warm' | 'hot';

export interface Garment {
  id: string;
  image: string;          // compressed JPEG data URL (EXIF stripped via canvas re-encode)
  name: string;
  type: string;
  category: Category;
  color: string;
  hex: string;
  pattern: string;
  warmth: Warmth;
  formality: string;
  aiConfidence?: number;  // 0..1 when set by a vision model; undefined when user-tagged
  created: number;
}

export interface USState { name: string; city: string; lat: number; lon: number; abbr?: string; }

/** Rich, normalized weather used by the recommendation engine. */
export interface WeatherSnapshot {
  temp: number;
  feelsLike: number;
  code: number;
  precipProb: number;   // %
  windSpeed: number;    // mph
  humidity: number;     // %
  uv: number;           // index
}

export interface SessionForecast extends WeatherSnapshot {
  session: string;
  emoji: string;
  hour: number;
}
export interface DayForecast { date: string; label: string; sessions: SessionForecast[]; }

export interface WeatherNow { temp: number; code: number; city: string; }
