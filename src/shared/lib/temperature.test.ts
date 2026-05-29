import { describe, it, expect } from 'vitest';
import { bucketFor, tempBand, SUITABLE } from './temperature';

describe('bucketFor (feels-like buckets)', () => {
  it('maps each band at boundaries', () => {
    expect(bucketFor(20)).toBe('freezing');
    expect(bucketFor(31)).toBe('freezing');
    expect(bucketFor(32)).toBe('cold');
    expect(bucketFor(45)).toBe('cold');
    expect(bucketFor(46)).toBe('cool');
    expect(bucketFor(59)).toBe('cool');
    expect(bucketFor(60)).toBe('mild');
    expect(bucketFor(71)).toBe('mild');
    expect(bucketFor(72)).toBe('warm');
    expect(bucketFor(81)).toBe('warm');
    expect(bucketFor(82)).toBe('hot');
    expect(bucketFor(100)).toBe('hot');
  });
});

describe('SUITABLE warmth sets', () => {
  it('hot weather never suits cold garments', () => {
    expect(SUITABLE.hot).not.toContain('cold');
    expect(SUITABLE.freezing).not.toContain('hot');
  });
});

describe('tempBand (coarse grid band)', () => {
  it('classifies typical temps', () => {
    expect(tempBand(30)).toBe('cold');
    expect(tempBand(55)).toBe('mild');
    expect(tempBand(85)).toBe('hot');
  });
});
