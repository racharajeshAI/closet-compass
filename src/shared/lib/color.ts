const NAMED: [string, number, number, number][] = [
  ['black', 26, 26, 26], ['charcoal', 54, 69, 79], ['grey', 128, 128, 128], ['white', 245, 245, 245],
  ['ivory', 239, 232, 216], ['beige', 217, 199, 163], ['tan', 200, 161, 101], ['brown', 111, 78, 55],
  ['navy', 31, 42, 68], ['blue', 47, 95, 160], ['sky blue', 135, 180, 216], ['teal', 42, 138, 138],
  ['green', 74, 122, 58], ['olive', 107, 111, 58], ['sage', 138, 154, 106], ['mustard', 217, 183, 58],
  ['gold', 194, 155, 69], ['orange', 210, 105, 30], ['rust', 158, 84, 54], ['red', 178, 34, 52],
  ['maroon', 107, 34, 48], ['pink', 217, 138, 160], ['purple', 106, 74, 138], ['lavender', 176, 164, 204],
];
export function nearestColorName(r: number, g: number, b: number): string {
  let best = 'neutral', d = Infinity;
  for (const [n, nr, ng, nb] of NAMED) {
    const dd = (r - nr) ** 2 + (g - ng) ** 2 + (b - nb) ** 2;
    if (dd < d) { d = dd; best = n; }
  }
  return best;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

/** Centre-weighted, background-rejecting dominant-colour extraction (offline). */
export async function extractColor(dataUrl: string): Promise<{ name: string; hex: string }> {
  const img = await loadImage(dataUrl);
  const S = 64;
  const cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d')!;
  ctx.drawImage(img, 0, 0, S, S);
  const { data } = ctx.getImageData(0, 0, S, S);
  const cx = S / 2, cy = S / 2, sigma = S * 0.36;
  const buckets = new Map<string, { w: number; r: number; g: number; b: number }>();
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
      if (a < 128) continue;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      let w = Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * sigma * sigma));
      if (min > 224) w *= 0.04;
      else if (max < 24) w *= 0.3;
      if (sat < 0.12 && max > 200) w *= 0.12;
      if (w < 1e-4) continue;
      const key = `${r >> 4},${g >> 4},${b >> 4}`;
      const e = buckets.get(key) || { w: 0, r: 0, g: 0, b: 0 };
      e.w += w; e.r += r * w; e.g += g * w; e.b += b * w;
      buckets.set(key, e);
    }
  }
  let best = { w: 1, r: 128, g: 128, b: 128 }, top = -1;
  for (const e of buckets.values()) if (e.w > top) { top = e.w; best = e; }
  const r = Math.round(best.r / best.w), g = Math.round(best.g / best.w), b = Math.round(best.b / best.w);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const hex = '#' + [r, g, b].map(v => clamp(v).toString(16).padStart(2, '0')).join('');
  return { name: nearestColorName(r, g, b), hex };
}
