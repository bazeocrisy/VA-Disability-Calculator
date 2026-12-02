import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RATES_2027 } from '../data/rates2027';
import { RATES_2026 } from '../data/rates2026';
import { HOUSEHOLD_RATINGS, type HouseholdRates } from '../data/types';
import { calculateCompensation, type Household } from '../lib/compensation';
import { dollarsToCents } from './snapshot';
import { KNOWN_VA_ANOMALIES as SHARED_ANOMALIES } from '../data/anomalies';

/**
 * Official 2027 table vs the secondary transcribed record, plus structural checks. The PRIMARY byte-snapshot
 * comparison (docs/evidence/va-veteran-rates-2027-retrieved-2026-12-02.html) is in official-snapshots.test.ts.
 */
const evidence = readFileSync('docs/evidence/va-veteran-rates-2027-transcribed-2026-12-02.md', 'utf8');
// Exact string-to-cents conversion (no floating point).
const toCents = (s: string) => dollarsToCents(s);
const KEYS: (keyof HouseholdRates)[] = ['alone', 'spouse', 'spouse1p', 'spouse2p', 'p1', 'p2', 'child', 'childSpouse', 'childSpouse1p', 'childSpouse2p', 'child1p', 'child2p', 'additionalChildUnder18', 'additionalSchoolChild', 'spouseAidAndAttendance'];

/** Shared definition (src/data/anomalies.ts) — the same list drives the in-app advisory. */
const KNOWN_VA_ANOMALIES = SHARED_ANOMALIES.filter((a) => a.year === 2027).map((a) => ({
  rating: a.rating,
  key: a.key,
  published: a.publishedCents,
  patternValue: a.patternCents,
}));

describe('RATES_2027 (official, effective 2026-12-01)', () => {
  const rows = evidence.split('\n').filter((l) => /^\| (Veteran|With|Each|Spouse)/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
  it('evidence has all 15 rows × 8 ratings = 120 cells plus 10%/20%', () => {
    expect(rows).toHaveLength(15);
    for (const r of rows) expect(r).toHaveLength(9);
    expect(evidence).toContain('| 186.92 | 369.50 |');
  });
  it('every one of the 122 populated cells equals the evidence file', () => {
    expect(RATES_2027.low).toEqual({ 10: toCents('186.92'), 20: toCents('369.50') });
    rows.forEach((row, i) => {
      HOUSEHOLD_RATINGS.forEach((rating, j) => {
        expect(RATES_2027.household[rating][KEYS[i]], `${row[0]} @ ${rating}%`).toBe(toCents(row[j + 1]));
      });
    });
  });
  it('is labeled official, effective 2026-12-01, with integer cents everywhere', () => {
    expect(RATES_2027.status).toBe('official');
    expect(RATES_2027.year).toBe(2027);
    expect(RATES_2027.effectiveDate).toBe('2026-12-01');
    expect(RATES_2027.projection).toBeUndefined();
    for (const r of HOUSEHOLD_RATINGS) for (const k of KEYS) expect(Number.isSafeInteger(RATES_2027.household[r][k])).toBe(true);
  });
  it('row structure: a parent / two parents add the same amount in every household row (except documented VA anomalies)', () => {
    const anomalous = (rating: number, key: string) => KNOWN_VA_ANOMALIES.some((a) => a.rating === rating && a.key === key);
    for (const r of HOUSEHOLD_RATINGS) {
      const h = RATES_2027.household[r];
      const add1 = h.spouse1p - h.spouse;
      const add2 = h.spouse2p - h.spouse;
      expect(h.childSpouse1p - h.childSpouse, `${r}% child+spouse 1 parent`).toBe(add1);
      expect(h.child1p - h.child, `${r}% child 1 parent`).toBe(add1);
      expect(h.childSpouse2p - h.childSpouse, `${r}% child+spouse 2 parents`).toBe(add2);
      expect(h.child2p - h.child, `${r}% child 2 parents`).toBe(add2);
      expect(h.p2 - h.alone, `${r}% 2 parents`).toBe(add2);
      if (!anomalous(r, 'p1')) expect(h.p1 - h.alone, `${r}% 1 parent`).toBe(add1);
    }
  });
  it('KNOWN VA ANOMALY is exactly the one documented cell, stored as published', () => {
    for (const a of KNOWN_VA_ANOMALIES) {
      const h = RATES_2027.household[a.rating as 80];
      expect(h[a.key]).toBe(a.published);
      expect(h[a.key] - a.patternValue).toBe(6000); // $60.00 above the pattern — confirm on the live VA page
    }
    expect(KNOWN_VA_ANOMALIES).toHaveLength(1);
  });
  it('2027 is above 2026 in every cell and near the 3.6% COLA (sanity, within $3 except the documented anomaly)', () => {
    for (const r of HOUSEHOLD_RATINGS) {
      for (const k of KEYS) {
        const now = RATES_2027.household[r][k];
        const was = RATES_2026.household[r][k];
        expect(now).toBeGreaterThan(was);
        const projected = Math.floor((was * 1036 + 500) / 1000);
        if (!KNOWN_VA_ANOMALIES.some((a) => a.rating === r && a.key === k)) {
          expect(Math.abs(now - projected), `${k} @ ${r}%`).toBeLessThanOrEqual(300);
        }
      }
    }
    expect(RATES_2027.low[10]).toBeGreaterThan(RATES_2026.low[10]);
    expect(RATES_2027.low[20]).toBeGreaterThan(RATES_2026.low[20]);
  });
});

describe('2027 household payments use the official rows', () => {
  const base: Household = { rating: 70, hasSpouse: false, spouseAidAndAttendance: false, dependentParents: 0, childrenUnder18: 0, schoolChildren: 0, receivesSMC: false, permanentlyIncapableAdultChild: false };
  const monthly = (h: Partial<Household>) => {
    const r = calculateCompensation({ ...base, ...h }, RATES_2027);
    if (r.kind !== 'ok') throw new Error(`expected ok, got ${r.kind}`);
    expect(r.status).toBe('official');
    return r.monthly;
  };
  it('veteran alone and with spouse', () => {
    expect(monthly({})).toBe(187355);
    expect(monthly({ rating: 100 })).toBe(408037);
    expect(monthly({ rating: 30, hasSpouse: true })).toBe(64036);
  });
  it('70% + spouse + 3 children under 18 + spouse A&A = 2,148.55 + 2 × 79.00 + 146.00', () => {
    expect(monthly({ hasSpouse: true, spouseAidAndAttendance: true, childrenUnder18: 3 })).toBe(214855 + 2 * 7900 + 14600);
  });
  it('10% and 20% never change with dependents', () => {
    for (const [rating, cents] of [[10, 18692], [20, 36950]] as const) {
      expect(monthly({ rating })).toBe(cents);
      expect(monthly({ rating, hasSpouse: true, spouseAidAndAttendance: true, dependentParents: 2, childrenUnder18: 4, schoolChildren: 2 })).toBe(cents);
    }
  });
});
