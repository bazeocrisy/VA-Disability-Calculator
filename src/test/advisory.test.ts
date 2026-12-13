import { describe, expect, it } from 'vitest';
import { PUBLISHED_ANOMALIES } from '../data/anomalies';
import { RATES_2026 } from '../data/rates2026';
import { RATES_2027 } from '../data/rates2027';
import { PAYABLE_RATINGS } from '../data/types';
import type { RateTable } from '../data/types';
import { advisoriesFor } from '../lib/advisories';
import { calculateCompensation, type Household } from '../lib/compensation';
import { buildSummary } from '../lib/summary';
import { projectRateTable } from '../lib/projection';
import { COLA_2027 } from '../data/cola';

const base: Household = {
  rating: 80,
  hasSpouse: false,
  spouseAidAndAttendance: false,
  dependentParents: 1,
  childrenUnder18: 0,
  schoolChildren: 0,
  receivesSMC: false,
  permanentlyIncapableAdultChild: false,
};

/** The ONE household VA's anomalous cell applies to: 80%, one dependent parent, no spouse, no children. */
const isAffected = (h: Household) =>
  h.rating === 80 && !h.hasSpouse && h.dependentParents === 1 && h.childrenUnder18 === 0 && h.schoolChildren === 0;

describe('VP-002 published-anomaly advisory (VA 2027, 80%, one parent, no spouse or children)', () => {
  it('keeps VA’s published $2,383.83 — never substitutes the inferred $2,323.83', () => {
    const r = calculateCompensation(base, RATES_2027);
    expect(r.kind).toBe('ok');
    if (r.kind !== 'ok') return;
    expect(r.monthly).toBe(238383);
    expect(r.annualized).toBe(238383 * 12);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].cents).toBe(238383);
    expect(r.monthly).not.toBe(232383);
  });

  it('attaches exactly one advisory with the documented numbers', () => {
    const r = calculateCompensation(base, RATES_2027);
    if (r.kind !== 'ok') throw new Error('expected ok');
    expect(r.advisories).toHaveLength(1);
    const [a] = r.advisories;
    expect(a.id).toBe('VA-2027-80-1-PARENT-ONLY');
    expect(a.publishedMonthlyCents).toBe(238383);
    expect(a.patternMonthlyCents).toBe(232383);
    expect(a.differenceMonthlyCents).toBe(6000); // $60.00 / month
    expect(a.differenceAnnualizedCents).toBe(72000); // $720.00 annualized
    const text = a.paragraphs.join(' ');
    expect(text).toContain('$2,383.83');
    expect(text).toContain('$2,323.83');
    expect(text).toContain('$60.00');
    expect(text).toContain('$720.00 annualized');
    expect(text).toContain('$146.00'); // parent allowance in every other 80% row
    expect(text).toContain('800-827-1000');
    expect(text).toMatch(/exactly as VA published it/);
    expect(text).toMatch(/not changed VA’s number/);
  });

  it('the pattern amount really is what the rest of VA’s own 2027 table implies', () => {
    const h = RATES_2027.household[80];
    const parentAdd = h.spouse1p - h.spouse;
    for (const [a, b] of [[h.childSpouse1p, h.childSpouse], [h.child1p, h.child]] as const) expect(a - b).toBe(parentAdd);
    expect(h.alone + parentAdd).toBe(PUBLISHED_ANOMALIES[0].patternCents);
    expect(h.p1).toBe(PUBLISHED_ANOMALIES[0].publishedCents);
    expect(h.p1 - PUBLISHED_ANOMALIES[0].patternCents).toBe(6000);
  });

  it('ONLY the affected household gets an advisory — exhaustive over ratings, spouse/A&A, parents, children, school children', () => {
    let affected = 0;
    let checked = 0;
    for (const rating of PAYABLE_RATINGS) {
      for (const hasSpouse of [false, true]) {
        for (const aa of [false, true]) {
          for (const dependentParents of [0, 1, 2] as const) {
            for (let u = 0; u <= 4; u++) {
              for (let s = 0; s <= 3; s++) {
                for (const table of [RATES_2026, RATES_2027]) {
                  const h: Household = { rating, hasSpouse, spouseAidAndAttendance: aa, dependentParents, childrenUnder18: u, schoolChildren: s };
                  const r = calculateCompensation(h, table);
                  checked++;
                  if (r.kind !== 'ok') continue; // invalid / unsupported cases show no number, so no advisory
                  const expected = table.year === 2027 && isAffected(h);
                  expect(r.advisories.length, JSON.stringify({ rating, h, y: table.year })).toBe(expected ? 1 : 0);
                  if (expected) affected++;
                }
              }
            }
          }
        }
      }
    }
    expect(checked).toBe(10 * 2 * 2 * 3 * 5 * 4 * 2);
    expect(affected).toBe(1); // a single household in the whole matrix
  });

  it('never fires for 2026, for a projected table, or for neighbouring rows/ratings', () => {
    expect(calculateCompensation(base, RATES_2026)).toMatchObject({ kind: 'ok', advisories: [] });
    const projected = projectRateTable(RATES_2026, COLA_2027);
    expect(calculateCompensation(base, projected)).toMatchObject({ kind: 'ok', advisories: [] });
    for (const patch of [{ rating: 70 as const }, { rating: 90 as const }, { dependentParents: 2 as const }, { dependentParents: 0 as const }, { hasSpouse: true }, { childrenUnder18: 1 }]) {
      const r = calculateCompensation({ ...base, ...patch }, RATES_2027);
      expect(r.kind === 'ok' && r.advisories, JSON.stringify(patch)).toEqual([]);
    }
  });

  it('unsupported or invalid situations show no number and therefore no advisory', () => {
    for (const patch of [{ receivesSMC: true }, { permanentlyIncapableAdultChild: true }, { schoolChildren: 1 }]) {
      const r = calculateCompensation({ ...base, ...patch }, RATES_2027);
      expect(r.kind).toBe('unsupported');
      expect('advisories' in r).toBe(false);
    }
  });

  it('disappears by itself if VA corrects the cell (the table no longer holds the anomalous value)', () => {
    const corrected: RateTable = {
      ...RATES_2027,
      household: { ...RATES_2027.household, 80: { ...RATES_2027.household[80], p1: 232383 } },
    };
    expect(calculateCompensation(base, corrected)).toMatchObject({ kind: 'ok', monthly: 232383, advisories: [] });
    expect(advisoriesFor(corrected, 80, 'p1')).toEqual([]);
  });

  it('copied summary and printed text include the advisory for the affected household only', () => {
    const r26 = calculateCompensation(base, RATES_2026);
    const r27 = calculateCompensation(base, RATES_2027);
    const text = buildSummary(base, r26, r27);
    expect(text).toContain('ADVISORY — Check this amount');
    expect(text).toContain('$2,383.83');
    expect(text).toContain('$2,323.83');
    expect(text.indexOf('ADVISORY')).toBeGreaterThan(text.indexOf('2027 OFFICIAL'));
    const other: Household = { ...base, dependentParents: 2 };
    const t2 = buildSummary(other, calculateCompensation(other, RATES_2026), calculateCompensation(other, RATES_2027));
    expect(t2).not.toContain('ADVISORY');
  });
});
