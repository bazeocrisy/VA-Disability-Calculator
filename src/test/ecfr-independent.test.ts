import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyBilateralFactor, calculateCombinedRating, combinePair, roundToNearestTen, type Condition } from '../lib/combined';

// audit/ecfr-table-I.csv is produced by audit/ecfr_oracle.py straight from the saved eCFR HTML
// (docs/evidence/ecfr-38cfr4.25-retrieved-2026-11-18.html); it is not generated from app code.
const cells = readFileSync(resolve(__dirname, '../../audit/ecfr-table-I.csv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split(',').map(Number));
const c = (rating: number, extremity?: 'arm' | 'leg', side?: 'left' | 'right', id = `${rating}${extremity ?? ''}${side ?? ''}${Math.random()}`): Condition => ({ id, rating, extremity, side });

describe('38 CFR 4.25 Table I vs the saved eCFR text (independent)', () => {
  it('has all 684 printed cells', () => expect(cells).toHaveLength(684));
  it('combinePair equals every printed cell, in both argument orders', () => {
    for (const [a, b, v] of cells) {
      expect(combinePair(a, b)).toEqual({ value: v, viaTable: true });
      expect(combinePair(b, a).value).toBe(v);
    }
  });
});

describe('4.25 / 4.26 rules stated in the saved eCFR text', () => {
  it('50 + 30 + 20 => 70 in every order', () => {
    const orders = [[50, 30, 20], [50, 20, 30], [30, 50, 20], [30, 20, 50], [20, 50, 30], [20, 30, 50]];
    for (const o of orders) expect(calculateCombinedRating(o.map((r) => c(r))).finalRating).toBe(70);
    expect(calculateCombinedRating([c(50), c(30), c(20)]).combinedValue).toBe(72); // 50+30=65, 65+20=72
  });
  it('rounds to the nearest 10 with 5s adjusted upward', () => {
    const cases: Array<[number, number]> = [[14, 10], [15, 20], [16, 20], [24, 20], [25, 30], [94, 90], [95, 100], [100, 100], [4, 0], [5, 10]];
    for (const [v, want] of cases) expect(roundToNearestTen(v)).toBe(want);
  });
  it('4.26 example: 60, 20, 10, 10 (the two 10s bilateral) → 21, 68, 74 → 70', () => {
    const r = calculateCombinedRating([c(60), c(20), c(10, 'arm', 'left', 'a'), c(10, 'arm', 'right', 'b')]);
    expect(r.bilateralApplied).toBe(true);
    expect(r.bilateralValue).toBe(21);
    expect(r.combinedValue).toBe(74);
    expect(r.finalRating).toBe(70);
  });
  it('bilateral factor = combined pool + 10% added, half-up', () => {
    expect(applyBilateralFactor(19)).toBe(21); // 19 + 1.9 = 20.9 → 21
    expect(applyBilateralFactor(50)).toBe(55);
    expect(applyBilateralFactor(95)).toBe(100); // capped
  });
  it('bilateral needs a compensable disability on each paired side and the same extremity type', () => {
    expect(calculateCombinedRating([c(30, 'arm', 'left'), c(30, 'leg', 'right')]).bilateralApplied).toBe(false);
    expect(calculateCombinedRating([c(30, 'arm', 'left'), c(30, 'arm', 'left')]).bilateralApplied).toBe(false);
    expect(calculateCombinedRating([c(30, 'arm', 'left'), c(30, 'arm', 'right')]).bilateralApplied).toBe(true);
  });
  it('4.26(d): bilateral conditions are dropped from the factor when that is more favourable', () => {
    // 90 overall with a tiny bilateral pair: adding 10% of the pair can be worse than combining separately
    const withPair = calculateCombinedRating([c(90), c(10, 'leg', 'left'), c(10, 'leg', 'right')]);
    const separately = calculateCombinedRating([c(90), c(10), c(10)]);
    expect(withPair.combinedValue).toBeGreaterThanOrEqual(separately.combinedValue);
  });
});
