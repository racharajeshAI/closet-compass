import { describe, it, expect } from 'vitest';
import { harmonyScore, outfitHarmony, pickColorCoordinated } from './colorCoordination';
import type { Garment } from '../../../shared/types/domain';

function g(color: string, type = 't-shirt'): Garment {
  return {
    id: Math.random().toString(36).slice(2),
    image: '', name: `${color} ${type}`, type,
    category: 'top', color, hex: '#000',
    pattern: 'solid', warmth: 'mild', formality: 'casual',
    created: Date.now(),
  };
}

describe('harmonyScore', () => {
  it('neutral + anything is high', () => {
    expect(harmonyScore(g('black'), g('red'))).toBe(0.9);
    expect(harmonyScore(g('white'), g('blue'))).toBe(0.9);
    expect(harmonyScore(g('grey'), g('orange'))).toBe(0.9);
  });

  it('same family is good', () => {
    expect(harmonyScore(g('red'), g('orange'))).toBe(0.8);
    expect(harmonyScore(g('navy'), g('blue'))).toBe(0.8);
  });

  it('earth + warm is great', () => {
    expect(harmonyScore(g('olive'), g('red'))).toBe(0.85);
  });

  it('earth + cool is great', () => {
    expect(harmonyScore(g('brown'), g('navy'))).toBe(0.85);
  });

  it('warm + cool clashes', () => {
    expect(harmonyScore(g('red'), g('blue'))).toBe(0.2);
  });

  it('navy is pseudo-neutral with warm', () => {
    expect(harmonyScore(g('navy'), g('red'))).toBe(0.8);
  });
});

describe('outfitHarmony', () => {
  it('single item = perfect', () => {
    expect(outfitHarmony([g('red')])).toBe(1);
  });

  it('neutral outfit scores high', () => {
    const items = [g('black', 't-shirt'), g('grey', 'jeans'), g('white', 'sneakers')];
    expect(outfitHarmony(items)).toBeGreaterThanOrEqual(0.9);
  });

  it('clashing outfit scores low', () => {
    const items = [g('red', 't-shirt'), g('blue', 'jeans')];
    expect(outfitHarmony(items)).toBeLessThan(0.5);
  });
});

describe('pickColorCoordinated', () => {
  it('picks from pool', () => {
    const pool = [g('red'), g('blue'), g('black')];
    const chosen = [g('red', 't-shirt')];
    const result = pickColorCoordinated(pool, chosen);
    expect(pool).toContain(result);
  });

  it('prefers neutral with bold chosen', () => {
    const pool = [g('red'), g('black')];
    const chosen = [g('orange', 't-shirt')];
    // Run multiple times — black should win more often due to higher harmony
    let blackPicks = 0;
    for (let i = 0; i < 100; i++) {
      if (pickColorCoordinated(pool, chosen)?.color === 'black') blackPicks++;
    }
    expect(blackPicks).toBeGreaterThan(50);
  });
});
