// Deterministic outfit engine. The engine ALWAYS decides the outfit; AI is only
// used elsewhere to label garments or phrase explanations — never to choose here.
import type { Garment, Category, DayForecast, WeatherSnapshot, TempBucket } from '../../../shared/types/domain';
import { codeInfo, isRain, isSnow } from '../../../shared/lib/weatherCodes';
import { bucketFor, SUITABLE } from '../../../shared/lib/temperature';
import { COLOR_TIP, PALETTE, factorsFor, wantsOuter } from './weatherRules';
import { pickColorCoordinated, outfitHarmony, suggestColorFor } from './colorCoordination';
import type { OutfitSession, PlanDay, TripPlan, PackItem, Occasion } from '../types';
import type { SkinTone } from '../../../shared/lib/skinTone';

/** Infer the real slot from TYPE, falling back to stored category — robust to mis-tagging. */
export function effCat(g: Garment): Category {
  const t = (g.type || '').toLowerCase();
  if (['jacket', 'blazer', 'coat', 'puffer', 'cardigan'].includes(t)) return 'outerwear';
  if (['t-shirt', 'shirt', 'blouse', 'polo', 'sweater', 'hoodie'].includes(t)) return 'top';
  if (['shorts', 'trousers', 'jeans', 'chinos', 'skirt', 'leggings'].includes(t)) return 'bottom';
  if (['sneakers', 'boots', 'sandals', 'loafers'].includes(t)) return 'footwear';
  if (t === 'dress') return 'dress';
  if (['hat', 'beanie'].includes(t)) return 'headwear';
  if (['scarf', 'gloves', 'accessory'].includes(t)) return 'accessory';
  return g.category;
}

/** Round-robin chooser: least-used item first, so looks vary and repeat only when exhausted. */
export class Rotator {
  private used = new Map<string, number>();
  pick(poolItems: Garment[]): Garment | null {
    if (!poolItems.length) return null;
    let best = poolItems[0], least = Infinity;
    for (const g of poolItems) {
      const u = this.used.get(g.id) || 0;
      if (u < least) { least = u; best = g; }
    }
    this.used.set(best.id, least + 1);
    return best;
  }
  /** Get usage count for a garment id. */
  count(id: string): number { return this.used.get(id) || 0; }
  /** Get all usage counts. */
  allCounts(): Map<string, number> { return this.used; }
}

export interface Pools { tops: Garment[]; bottoms: Garment[]; outers: Garment[]; foots: Garment[]; }
export interface Rotators { top: Rotator; bottom: Rotator; outer: Rotator; foot: Rotator; }

export function buildPools(wardrobe: Garment[]): Pools {
  const inCat = (c: Category) => wardrobe.filter(g => effCat(g) === c);
  return {
    tops: [...inCat('top'), ...inCat('dress')],
    bottoms: inCat('bottom'),
    outers: inCat('outerwear'),
    foots: inCat('footwear'),
  };
}
const suitable = (items: Garment[], b: TempBucket, relax = true) => {
  const ok = items.filter(g => SUITABLE[b].includes(g.warmth));
  return ok.length ? ok : (relax ? items : []);
};

function whyText(b: TempBucket, w: WeatherSnapshot, hasOuter: boolean, wantedOuter: boolean, occasion?: Occasion): string {
  const sky = codeInfo(w.code)[0].toLowerCase();
  const base: Record<TempBucket, string> = {
    freezing: `<b>${w.feelsLike}°F</b> feels-like under ${sky} — full cover: warm base, insulating layer and a proper coat.`,
    cold: `At <b>${w.feelsLike}°F</b> with ${sky}, layer up — a tee, a warm bottom and a jacket.`,
    cool: `<b>${w.feelsLike}°F</b> and ${sky} is layering weather: tee plus a jacket you can shed as it warms.`,
    mild: `A comfortable <b>${w.feelsLike}°F</b> and ${sky} — tee and trousers, a light layer optional.`,
    warm: `<b>${w.feelsLike}°F</b> and ${sky} calls for a breathable tee and lighter bottoms; skip the jacket.`,
    hot: `It's <b>${w.feelsLike}°F</b> with ${sky} — a loose tee and light trousers, nothing heavy.`,
  };
  let s = base[b];
  if (hasOuter) s += ' The jacket gives you a layer to peel off as the day opens up.';
  else if (wantedOuter) s += ' A light layer helps if the wind picks up.';
  if (isRain(w.code) || w.precipProb >= 50) s += ' Rain is likely, so something water-resistant earns its place.';
  if (isSnow(w.code)) s += ' Snow likely — keep your core warm and your feet dry.';
  // Occasion-specific tail
  if (occasion === 'work') s += ' Kept polished enough for a work setting.';
  if (occasion === 'date') s += ' A sharper cut for the evening.';
  if (occasion === 'gym') s += ' Built for movement and breathability.';
  if (occasion === 'rain') s += ' Practical layers that handle the wet.';
  if (occasion === 'travel') s += ' Easy layers for long hours on the move.';
  if (occasion === 'trek') s += ' Grip and weather protection for the trail.';
  return s;
}

function suggestion(chosen: Garment[], w: WeatherSnapshot, wantedOuter: boolean, harmony: number, occasion?: Occasion): string {
  const cats = chosen.map(effCat);
  if (!cats.includes('footwear')) return 'No footwear on your rail yet — add a pair so the look is complete.';
  if (wantedOuter && !cats.includes('outerwear')) return 'Cool/wet enough for a layer, but no suitable jacket on your rail — pack one.';
  if (isSnow(w.code) && !chosen.some(g => g.type === 'boots')) return 'Snow likely — bring waterproof boots.';
  if ((isRain(w.code) || w.precipProb >= 50) && !chosen.some(g => /coat|jacket|shell|puffer/.test(g.type))) return 'Add a packable rain shell — none of your outerwear reads as water-resistant.';
  if (w.uv >= 6) return 'High UV — a cap and sunglasses are worth packing.';
  if (w.windSpeed >= 22) return 'Strong wind — a fitted windbreaker beats anything loose or flowing.';
  if (w.feelsLike >= 80) return 'Hot — the lightest, palest fabrics you own will help most.';
  // Occasion-specific avoid tips
  if (occasion === 'rain' && chosen.some(g => /suede|canvas/.test(g.type))) return 'Avoid suede or canvas shoes in the rain — swap for leather or waterproof.';
  if (occasion === 'trek' && chosen.some(g => /jeans|chinos/.test(g.type))) return 'Avoid jeans or heavy cotton on the trail — swap for quick-dry or trek pants.';
  if (occasion === 'trek' && chosen.some(g => g.type === 'sneakers' && !/trail|hiking/.test(g.name))) return 'Regular sneakers lack trail grip — trail shoes or hiking boots are safer.';
  if (occasion === 'work' && chosen.some(g => g.formality === 'loungewear')) return 'Loungewear reads too casual for work — swap for a cleaner piece.';
  if (occasion === 'date' && chosen.some(g => g.formality === 'loungewear')) return 'A sharper piece would work better for the evening.';
  if (harmony < 50) {
    const needed = suggestColorFor(chosen);
    return `These colours clash a bit. Adding a ${needed} piece to your wardrobe would open up cleaner combos.`;
  }
  return 'Set as-is. Adding one more top or bottom would widen the rotation for the trip.';
}

/** Build a single session outfit from the wardrobe for one weather snapshot. */
export function recommendSession(w: WeatherSnapshot, session: string, emoji: string, pools: Pools, rot: Rotators, skinTone?: SkinTone | null, occasion?: Occasion): OutfitSession {
  const b = bucketFor(w.feelsLike);
  const chosen: Garment[] = [];

  // Pick top first (sets the color direction)
  const top = rot.top.pick(suitable(pools.tops, b));
  if (top) chosen.push(top);
  const isDress = top ? effCat(top) === 'dress' : false;
  if (!isDress) {
    // Color-coordinate bottom with chosen top
    const bottomPool = suitable(pools.bottoms, b);
    const bottom = pickColorCoordinated(bottomPool, chosen, rot.bottom.pick(bottomPool), skinTone);
    if (bottom) { chosen.push(bottom); rot.bottom.pick([bottom]); } // mark as used
  }
  const wantedOuter = wantsOuter(w);
  let hasOuter = false;
  if (wantedOuter) {
    const outerPool = suitable(pools.outers, b, false);
    const outer = pickColorCoordinated(outerPool, chosen, rot.outer.pick(outerPool), skinTone);
    if (outer) { chosen.push(outer); hasOuter = true; rot.outer.pick([outer]); }
  }
  // Color-coordinate footwear with the full outfit
  const footPool = suitable(pools.foots, b);
  const foot = pickColorCoordinated(footPool, chosen, rot.foot.pick(footPool), skinTone);
  if (foot) { chosen.push(foot); rot.foot.pick([foot]); }

  const harmony = outfitHarmony(chosen);

  // Track reuse — items appearing 3+ times across the trip
  const reuse: { id: string; name: string; count: number }[] = [];
  for (const g of chosen) {
    const count = [
      rot.top.count(g.id),
      rot.bottom.count(g.id),
      rot.outer.count(g.id),
      rot.foot.count(g.id),
    ].reduce((a, b) => a + b, 0);
    if (count >= 3) reuse.push({ id: g.id, name: g.name, count });
  }

  return {
    session, emoji, temp: w.temp, feelsLike: w.feelsLike, code: w.code,
    itemIds: chosen.map(g => g.id),
    why: whyText(b, w, hasOuter, wantedOuter, occasion),
    colors: COLOR_TIP[b],
    palette: PALETTE[b],
    factors: factorsFor(w),
    suggestion: suggestion(chosen, w, wantedOuter, harmony, occasion),
    harmony: Math.round(harmony * 100),
    reuse: reuse.length ? reuse : undefined,
  };
}

export function planTrip(wardrobe: Garment[], days: DayForecast[], _from: string, to: string, skinTone?: SkinTone | null, occasion?: Occasion): TripPlan {
  const pools = buildPools(wardrobe);
  const rot: Rotators = { top: new Rotator(), bottom: new Rotator(), outer: new Rotator(), foot: new Rotator() };
  const usedNames = new Set<string>();
  const byId = new Map(wardrobe.map(g => [g.id, g] as const));

  // Track garment usage across all sessions
  const usage = new Map<string, { days: Set<string>; sessions: number }>();

  const planDays: PlanDay[] = days.map(day => ({
    date: day.date,
    label: day.label,
    sessions: day.sessions.map(fs => {
      const out = recommendSession(fs, fs.session, fs.emoji, pools, rot, skinTone, occasion);
      out.itemIds.forEach(id => {
        const g = byId.get(id);
        if (g) usedNames.add(g.name);
        const u = usage.get(id) || { days: new Set(), sessions: 0 };
        u.days.add(day.date);
        u.sessions++;
        usage.set(id, u);
      });
      return out;
    }),
  }));

  const feels = days.flatMap(d => d.sessions.map(s => s.feelsLike));
  const lo = Math.min(...feels), hi = Math.max(...feels);
  const codes = days.flatMap(d => d.sessions.map(s => s.code));
  const wet = codes.some(isRain), snow = codes.some(isSnow);
  let mood = `${to} feels like ${lo}–${hi}°F across your dates.`;
  if (snow) mood += ' Expect snow — pack for the cold end and layer up.';
  else if (wet) mood += ' Rain is in the mix, so weatherproofing matters.';
  else if (hi - lo > 18) mood += ' Cool mornings, warmer afternoons — a jacket you can shed is the move.';
  else mood += ' Conditions are fairly steady — one solid capsule covers it.';

  // Build detailed pack items sorted by usage
  const packItems: PackItem[] = [...usage.entries()]
    .map(([id, u]) => {
      const g = byId.get(id)!;
      return {
        id: g.id, name: g.name, type: g.type, category: g.category,
        color: g.color, hex: g.hex, image: g.image, warmth: g.warmth,
        daysUsed: u.days.size, totalSessions: u.sessions,
      };
    })
    .sort((a, b) => b.totalSessions - a.totalSessions);

  // Weather-based extras
  const extras: string[] = [];
  if (wet) extras.push('a packable rain shell');
  if (snow) extras.push('waterproof boots', 'warm socks');
  if (hi >= 80) extras.push('sunglasses', 'sunscreen');
  if (lo < 40) extras.push('a warm beanie', 'gloves');
  if (wet || snow) extras.push('an umbrella');
  extras.push('comfortable footwear for walking');
  if (!wet && !snow) extras.push('a light packable layer, just in case');

  const packingList = [...new Set(usedNames)].slice(0, 7).concat(extras);
  return { overview: mood, packingList, packItems, extras: [...new Set(extras)], days: planDays, occasion };
}
