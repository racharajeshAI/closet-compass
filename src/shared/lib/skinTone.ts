/** Skin tone extraction and undertone classification. */

export interface SkinTone {
  hex: string;
  undertone: 'warm' | 'cool' | 'neutral';
  label: string;
}

/** Extract skin tone from a face photo. Focuses on centre pixels. */
export async function extractSkinTone(dataUrl: string): Promise<SkinTone> {
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const el = new Image();
    el.onload = () => res(el);
    el.onerror = rej;
    el.src = dataUrl;
  });

  const S = 128;
  const cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d')!;
  ctx.drawImage(img, 0, 0, S, S);
  const { data } = ctx.getImageData(0, 0, S, S);

  // Sample centre oval (face region)
  const cx = S / 2, cy = S / 2;
  const rx = S * 0.25, ry = S * 0.3;
  let tr = 0, tg = 0, tb = 0, count = 0;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy > 1) continue; // outside ellipse
      const i = (y * S + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      if (a < 128) continue;
      // Filter out very dark (hair/shadow) and very light (highlight) pixels
      const brightness = (r + g + b) / 3;
      if (brightness < 50 || brightness > 240) continue;
      // Filter out highly saturated pixels (not skin)
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      if (sat > 0.55) continue;
      tr += r; tg += g; tb += b;
      count++;
    }
  }

  if (count < 50) {
    // Fallback: couldn't detect enough skin pixels
    return { hex: '#C68642', undertone: 'neutral', label: 'Medium' };
  }

  const r = Math.round(tr / count);
  const g = Math.round(tg / count);
  const b = Math.round(tb / count);
  const hex = '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');

  // Classify undertone based on RGB ratios
  const undertone = classifyUndertone(r, g, b);
  const label = classifyLightness(r, g, b);

  return { hex, undertone, label };
}

function classifyUndertone(r: number, g: number, b: number): 'warm' | 'cool' | 'neutral' {
  // Warm: more red/yellow (r > b)
  // Cool: more blue/pink (b > r or r high + b high)
  const warmth = r - b;
  const yellowCast = (r + g) / 2 - b;

  if (warmth > 20 && yellowCast > 10) return 'warm';
  if (warmth < -10 || (b > r && b > g)) return 'cool';
  return 'neutral';
}

function classifyLightness(r: number, g: number, b: number): string {
  const brightness = (r * 0.299 + g * 0.587 + b * 0.114);
  if (brightness > 200) return 'Fair';
  if (brightness > 160) return 'Light';
  if (brightness > 120) return 'Medium';
  if (brightness > 80) return 'Tan';
  return 'Deep';
}

/**
 * Colors that flatter each skin undertone.
 * Used to boost outfit color scoring.
 */
export const FLATTERING: Record<string, string[]> = {
  warm: [
    'olive', 'sage', 'mustard', 'gold', 'rust', 'brown', 'tan', 'beige',
    'orange', 'red', 'coral', 'peach', 'cream', 'warm white',
    'warm green', 'terracotta', 'camel', 'khaki',
  ],
  cool: [
    'navy', 'blue', 'sky blue', 'teal', 'purple', 'lavender',
    'pink', 'maroon', 'charcoal', 'grey', 'white', 'silver',
    'emerald', 'ruby', 'plum', 'berry', 'mint',
  ],
  neutral: [
    'black', 'white', 'grey', 'charcoal', 'navy', 'beige', 'tan',
    'olive', 'sage', 'blue', 'red', 'pink', 'green',
  ],
};

/** Score how well a garment color flatters a skin undertone (0–1). */
export function skinFlatteryScore(garmentColor: string, undertone: string): number {
  const color = garmentColor.toLowerCase();
  const flattering = FLATTERING[undertone] || FLATTERING.neutral;

  // Exact match
  if (flattering.includes(color)) return 1.0;

  // Partial match (color contains a flattering keyword)
  for (const f of flattering) {
    if (color.includes(f) || f.includes(color)) return 0.85;
  }

  // Neutrals are always decent
  if (['black', 'white', 'grey', 'charcoal', 'navy', 'beige'].some(n => color.includes(n))) return 0.7;

  // Unknown — neutral score
  return 0.5;
}

const SKIN_KEY = 'cc-skin-tone';

export function loadSkinTone(): SkinTone | null {
  try {
    const raw = localStorage.getItem(SKIN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function saveSkinTone(tone: SkinTone) {
  localStorage.setItem(SKIN_KEY, JSON.stringify(tone));
}

export function clearSkinTone() {
  localStorage.removeItem(SKIN_KEY);
}
