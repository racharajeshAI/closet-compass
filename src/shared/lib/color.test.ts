import { describe, it, expect } from 'vitest';
import { nearestColorName } from './color';

describe('nearestColorName', () => {
  it('names a navy pixel navy, not ivory', () => {
    expect(nearestColorName(31, 42, 68)).toBe('navy');
  });
  it('names olive and rust', () => {
    expect(nearestColorName(107, 111, 58)).toBe('olive');
    expect(nearestColorName(158, 84, 54)).toBe('rust');
  });
  it('names near-white white', () => {
    expect(nearestColorName(244, 244, 244)).toBe('white');
  });
});
