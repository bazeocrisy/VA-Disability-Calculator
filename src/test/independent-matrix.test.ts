import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RATES_2026 } from '../data/rates2026';
import { RATES_2027 } from '../data/rates2027';
import type { PayableRating } from '../data/types';
import { calculateCompensation } from '../lib/compensation';

// Expected values come from audit/independent_oracle.py, which reads only the raw VA.gov
// table text (docs/evidence/va-live-readings-2026-12-02.json) and imports nothing from src/.
const rows = readFileSync(resolve(__dirname, '../../audit/independent-household-matrix.csv'), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((l) => l.split(','));

describe('independent 30,720-scenario household matrix (per year)', () => {
  it('has the expected shape', () => {
    expect(rows).toHaveLength(61440);
  });
  for (const [year, table] of [[2026, RATES_2026], [2027, RATES_2027]] as const) {
    it(`${year}: engine equals the oracle for every scenario (ok / invalid / unsupported, exact cents)`, () => {
      const counts = { ok: 0, invalid: 0, unsupported: 0 };
      const bad: string[] = [];
      let n = 0;
      for (const r of rows) {
        if (Number(r[0]) !== year) continue;
        n++;
        const res = calculateCompensation(
          {
            rating: Number(r[1]) as PayableRating,
            hasSpouse: r[2] === '1',
            spouseAidAndAttendance: r[3] === '1',
            dependentParents: Number(r[4]) as 0 | 1 | 2,
            childrenUnder18: Number(r[5]),
            schoolChildren: Number(r[6]),
          },
          table,
        );
        counts[res.kind as keyof typeof counts]++;
        const ok =
          res.kind === r[7] &&
          (res.kind !== 'ok' || (res.monthly === Number(r[8]) && res.annualized === Number(r[8]) * 12 && Number.isInteger(res.monthly)));
        if (!ok && bad.length < 5) bad.push(r.join(','));
      }
      expect(n).toBe(30720);
      expect(bad).toEqual([]);
      expect(counts).toEqual({ ok: 21960, invalid: 7680, unsupported: 1080 });
    });
  }
  it('VA’s worked example (70% + spouse + 3 children + spouse A&A) is $2,452.55 in 2027', () => {
    const r = calculateCompensation(
      { rating: 70, hasSpouse: true, spouseAidAndAttendance: true, dependentParents: 0, childrenUnder18: 3, schoolChildren: 0 },
      RATES_2027,
    );
    expect(r).toMatchObject({ kind: 'ok', monthly: 245255 });
  });
});
