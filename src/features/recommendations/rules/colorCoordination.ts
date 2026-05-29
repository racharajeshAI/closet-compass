// Color coordination rules for outfit matching.
// Groups colors into families and defines which families pair well.

import type { Garment } from '../../../shared/types/domain';
import { skinFlatteryScore, type SkinTone } from '../../../shared/lib/skinTone';

/** Color families — each named color belongs to one. */
type Family = 'neutral' | 'earth' | 'warm' | 'cool' | 'pastel' | 'bold';

const FAMILY_MAP: Record<string, Family> = {
  // Neutrals — go with everything
  black: 'neutral', charcoal: 'neutral', grey: 'neutral', white: 'neutral',
  ivory: 'neutral', beige: 'neutral', tan: 'neutral',
  // Earth tones
  brown: 'earth', olive: 'earth', sage: 'earth', rust: 'earth', mustard: 'earth', gold: 'earth',
  // Warm tones
  red: 'warm', maroon: 'warm', orange: 'warm', pink: 'warm',
  // Cool tones
  navy: 'cool', blue: 'cool', 'sky blue': 'cool', teal: 'cool', green: 'cool', purple: 'cool', lavender: 'cool',
};

function familyOf(color: string): Family {
  return FAMILY_MAP[(color || '').toLowerCase()] || 'neutral';
}

/**
 * Harmony score between two garments (0–1).
 * Higher = better match.
 *
 * Rules:
 *  - Neutral + anything = great (0.9)
 *  - Same family = good (0.8)
 *  - Earth + warm = great (0.85)
 *  - Earth + cool = great (0.85)
 *  - Warm + cool = clashing (0.2) — but warm + navy is fine
 *  - Pastel/bold fallback = decent (0.6)
 */
export function harmonyScore(a: Garment, b: Garment): number {
  const fa = familyOf(a.color);
  const fb = familyOf(b.color);

  // Neutral goes with everything
  if (fa === 'neutral' || fb === 'neutral') return 0.9;

  // Same family
  if (fa === fb) return 0.8;

  // Earth pairs well with warm and cool
  if ((fa === 'earth' && fb === 'warm') || (fa === 'warm' && fb === 'earth')) return 0.85;
  if ((fa === 'earth' && fb === 'cool') || (fa === 'cool' && fb === 'earth')) return 0.85;

  // Warm + cool = clash (except navy which is basically neutral)
  if ((fa === 'warm' && fb === 'cool') || (fa === 'cool' && fb === 'warm')) {
    // Navy is a pseudo-neutral
    if (a.color.toLowerCase() === 'navy' || b.color.toLowerCase() === 'navy') return 0.8;
    return 0.2;
  }

  return 0.6;
}

/**
 * Score an outfit (array of garments) by color harmony.
 * Average of all pairwise scores.
 */
export function outfitHarmony(items: Garment[]): number {
  if (items.length < 2) return 1;
  let total = 0, pairs = 0;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      total += harmonyScore(items[i], items[j]);
      pairs++;
    }
  }
  return pairs ? total / pairs : 1;
}

/**
 * Suggest a color to add to the wardrobe that would improve harmony.
 * Looks at what's clashing and suggests a neutral or complementary color.
 */
export function suggestColorFor(chosen: Garment[]): string {
  const families = chosen.map(c => familyOf(c.color));
  const hasWarm = families.includes('warm');
  const hasCool = families.includes('cool');
  const hasNeutral = families.includes('neutral');
  const hasEarth = families.includes('earth');

  // If warm + cool clash, suggest a neutral to bridge
  if (hasWarm && hasCool) return 'neutral (black, white, grey, navy, or beige)';
  // If all warm, suggest cool or neutral for variety
  if (hasWarm && !hasCool && !hasNeutral) return 'neutral or cool-toned (navy, grey, olive)';
  // If all cool, suggest warm or neutral
  if (hasCool && !hasWarm && !hasNeutral) return 'neutral or warm-toned (tan, rust, cream)';
  // If earth-heavy, suggest a neutral
  if (hasEarth && !hasNeutral) return 'neutral (black, white, grey, or beige)';
  // Default
  return 'neutral (black, white, grey, or navy)';
}

/**
 * Pick the best color-matching item from a pool, given already-chosen items.
 * Falls back to the original pick if no good match found.
 * Uses soft scoring — doesn't enforce strict rules, just prefers harmony.
 */
export function pickColorCoordinated(
  pool: Garment[],
  chosen: Garment[],
  fallback?: Garment,
  skinTone?: SkinTone | null,
): Garment | null {
  if (!pool.length) return null;
  if (!chosen.length) return fallback || pool[0];

  // Score each candidate against already-chosen items
  let best = pool[0];
  let bestScore = -1;

  for (const candidate of pool) {
    let score = 0;
    for (const c of chosen) {
      score += harmonyScore(candidate, c);
    }
    score /= chosen.length; // average harmony with chosen items

    // Boost score if colour flatters skin tone
    if (skinTone) {
      score = score * 0.7 + skinFlatteryScore(candidate.color, skinTone.undertone) * 0.3;
    }

    // Add small random factor so outfits aren't always identical
    score += Math.random() * 0.08;

    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return best;
}
