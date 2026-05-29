import { describe, it, expect } from 'vitest';
import { effCat, Rotator, planTrip } from './engine';
import type { Garment, DayForecast, WeatherSnapshot } from '../../../shared/types/domain';

function g(partial: Partial<Garment>): Garment {
  return { id: Math.random().toString(36).slice(2), image: '', name: 'x', type: 'unknown', category: 'top', color: 'grey', hex: '#888', pattern: 'solid', warmth: 'mild', formality: 'casual', created: Date.now(), ...partial };
}
const tee1 = g({ id: 'tee1', type: 't-shirt', category: 'top', warmth: 'warm' });
const tee2 = g({ id: 'tee2', type: 't-shirt', category: 'top', warmth: 'mild' });
const pant1 = g({ id: 'p1', type: 'trousers', category: 'bottom', warmth: 'mild' });
const pant2 = g({ id: 'p2', type: 'jeans', category: 'bottom', warmth: 'cool' });
// jacket mis-tagged as a "top" — effCat must still treat it as outerwear
const jacket = g({ id: 'j1', type: 'jacket', category: 'top', warmth: 'cool' });
const wardrobe = [tee1, tee2, pant1, pant2, jacket];

const snap = (feelsLike: number): WeatherSnapshot => ({ temp: feelsLike, feelsLike, code: 1, precipProb: 0, windSpeed: 5, humidity: 40, uv: 3 });
function day(date: string, feels: number[]): DayForecast {
  const names = ['Morning', 'Afternoon', 'Evening'];
  return { date, label: date, sessions: feels.map((f, i) => ({ ...snap(f), session: names[i], emoji: '*', hour: 8 + i })) };
}

describe('effCat', () => {
  it('infers outerwear from type even when category says top', () => {
    expect(effCat(jacket)).toBe('outerwear');
  });
});

describe('Rotator', () => {
  it('returns least-used first, so it alternates', () => {
    const r = new Rotator();
    const a = r.pick([tee1, tee2]);
    const b = r.pick([tee1, tee2]);
    expect(a!.id).not.toBe(b!.id);
  });
});

describe('planTrip', () => {
  it('adds a jacket when cold but not when hot', () => {
    const cold = planTrip(wardrobe, [day('2026-01-01', [40, 42, 38])], 'Ohio', 'Wyoming');
    const hot = planTrip(wardrobe, [day('2026-07-01', [85, 88, 84])], 'Ohio', 'Texas');
    const coldIds = cold.days[0].sessions[0].itemIds;
    const hotIds = hot.days[0].sessions[0].itemIds;
    expect(coldIds).toContain('j1');     // jacket appears in the cold outfit
    expect(hotIds).not.toContain('j1');  // never forced when hot
  });

  it('varies tops/bottoms across sessions (no all-identical outfits)', () => {
    const plan = planTrip(wardrobe, [day('2026-05-01', [60, 64, 58])], 'Ohio', 'Wyoming');
    const tops = plan.days[0].sessions.map(s => s.itemIds.find(id => id.startsWith('tee')));
    expect(new Set(tops).size).toBeGreaterThan(1);
  });

  it('suggests adding footwear when none exists', () => {
    const plan = planTrip(wardrobe, [day('2026-05-01', [60, 64, 58])], 'Ohio', 'Wyoming');
    expect(plan.days[0].sessions[0].suggestion.toLowerCase()).toContain('footwear');
  });

  it('produces an overview mentioning the destination', () => {
    const plan = planTrip(wardrobe, [day('2026-05-01', [60, 64, 58])], 'Ohio', 'Wyoming');
    expect(plan.overview).toContain('Wyoming');
  });
});
