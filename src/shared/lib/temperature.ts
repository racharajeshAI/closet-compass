import type { TempBucket, Warmth } from '../types/domain';

export function tempColor(t: number): string {
  if (t == null) return '#9a8f7a';
  if (t < 32) return '#7BA3B8';  // pastel blue
  if (t < 46) return '#8AB5C4';  // soft teal
  if (t < 60) return '#8FA87A';  // sage
  if (t < 72) return '#A8B88A';  // light sage
  if (t < 82) return '#D4A85B';  // soft gold
  return '#C4796B';              // pastel clay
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
