import type { TempBucket, Warmth } from '../types/domain';

export function tempColor(t: number): string {
  if (t == null) return '#888';
  if (t < 32) return '#111';    // freezing — near black
  if (t < 46) return '#333';    // cold
  if (t < 60) return '#555';    // cool
  if (t < 72) return '#888';    // mild
  if (t < 82) return '#aaa';    // warm
  return '#ccc';                // hot — light gray
}

/** Six-level bucket on the feels-like temperature (°F). */
export function bucketFor(feelsLike: number): TempBucket {
  if (feelsLike < 32) return 'freezing';
  if (feelsLike < 46) return 'cold';
  if (feelsLike < 60) return 'cool';
  if (feelsLike < 72) return 'mild';
  if (feelsLike < 82) return 'warm';
  return 'hot';
}

/** Map a weather bucket to the garment-warmth levels that suit it. */
export const SUITABLE: Record<TempBucket, Warmth[]> = {
  freezing: ['cold', 'cool'],
  cold: ['cold', 'cool', 'mild'],
  cool: ['cool', 'cold', 'mild'],
  mild: ['mild', 'cool', 'warm'],
  warm: ['warm', 'mild', 'hot'],
  hot: ['hot', 'warm'],
};

// coarse band for the 50-state grid which only has a current temp
export function tempBand(t: number): Warmth {
  if (t < 35) return 'cold';
  if (t < 50) return 'cool';
  if (t < 68) return 'mild';
  if (t < 80) return 'warm';
  return 'hot';
}
