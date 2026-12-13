import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RATES_2026 } from '../data/rates2026';
import { RATES_2027 } from '../data/rates2027';
import { RATE_SOURCES } from '../data/provenance';
import { HOUSEHOLD_RATINGS, type HouseholdRates, type RateTable } from '../data/types';
import { calculateCompensation } from '../lib/compensation';
import { dollarsToCents, loadVaSnapshot, VA_SNAPSHOTS, type SnapshotTable } from './snapshot';

/**
 * Byte-snapshot verification: every official table is compared, cell by cell, with a saved copy of the VA.gov
 * page (docs/evidence/*.html, sha256 pinned in evidence-manifest.test.ts). The parser reads VA's own
 * <va-table> markup independently of src/data.
 */
const NO_CHILD: (keyof HouseholdRates)[] = ['alone', 'spouse', 'spouse1p', 'spouse2p', 'p1', 'p2'];
const WITH_CHILD: (keyof HouseholdRates)[] = ['child', 'childSpouse', 'childSpouse1p', 'childSpouse2p', 'child1p', 'child2p'];
const ADDED: Record<string, keyof HouseholdRates> = {
  'Each additional child under age 18': 'additionalChildUnder18',
  'Each additional child over age 18 in a qualifying school program': 'additionalSchoolChild',
  'Spouse receiving Aid and Attendance': 'spouseAidAndAttendance',
};
const ratingCols = (t: SnapshotTable) => t.rows[0].slice(1).map((h) => Number(/^(\d+)%/.exec(h)![1]));

/** Returns the number of populated official cells compared (must be 122). Throws on any mismatch. */
function compareTable(table: RateTable, tables: SnapshotTable[]): number {
  let n = 0;
  const eq = (got: number, cell: string, where: string) => {
    expect(got, where).toBe(dollarsToCents(cell));
    n++;
  };
  expect(tables).toHaveLength(9);
  eq(table.low[10], tables[0].rows[1][1], '10%');
  eq(table.low[20], tables[0].rows[2][1], '20%');
  for (const [idx, keys] of [[1, NO_CHILD], [3, NO_CHILD], [5, WITH_CHILD], [7, WITH_CHILD]] as const) {
    const t = tables[idx];
    expect(t.rows).toHaveLength(7);
    t.rows.slice(1).forEach((row, i) =>
      ratingCols(t).forEach((r, j) => eq(table.household[r as 30][keys[i]], row[j + 1], `${r}% ${row[0]}`)),
    );
  }
  for (const idx of [6, 8]) {
    const t = tables[idx];
    t.rows.slice(1).forEach((row) => {
      const key = ADDED[row[0]];
      expect(key, `unknown added-amount row "${row[0]}"`).toBeDefined();
      ratingCols(t).forEach((r, j) => eq(table.household[r as 30][key], row[j + 1], `${r}% ${row[0]}`));
    });
  }
  // The A&A row repeated in the no-children "Added amounts" tables must agree (not counted twice).
  for (const idx of [2, 4]) {
    ratingCols(tables[idx]).forEach((r, j) =>
      expect(table.household[r as 30].spouseAidAndAttendance).toBe(dollarsToCents(tables[idx].rows[1][j + 1])),
    );
  }
  return n;
}

describe('2027 official rates vs saved VA.gov page (retrieved 2026-12-02)', () => {
  const { tables, text } = loadVaSnapshot(VA_SNAPSHOTS.rates2027);
  it('page shows 2027 tables only; its "Last updated" line is recorded in the provenance note', () => {
    expect(text.match(/Effective December 1, 2026/g)).toHaveLength(4);
    expect(text).not.toMatch(/Effective December 1, 2025/);
    expect(text).toContain('Last updated: December 2, 2026');
    expect(RATE_SOURCES[2027].sourcePageLastUpdatedNote).toMatch(/byte snapshots .* contain "Last updated: December 2, 2026"/);
    expect(RATE_SOURCES[2027].evidence[0]).toBe('docs/evidence/' + VA_SNAPSHOTS.rates2027);
    expect(RATES_2027.effectiveDate).toBe('2026-12-01');
  });
  it('all 122 populated cells equal the snapshot', () => {
    expect(compareTable(RATES_2027, tables)).toBe(122);
  });
  it("VA's own worked example on the page ($2,452.55) is reproduced by the calculator", () => {
    expect(text).toContain('2,452.55');
    const r = calculateCompensation(
      { rating: 70, hasSpouse: true, spouseAidAndAttendance: true, dependentParents: 0, childrenUnder18: 3, schoolChildren: 0 },
      RATES_2027,
    );
    expect(r.kind === 'ok' && r.monthly).toBe(245255);
  });
  it('the 80% one-parent anomaly is exactly what VA publishes', () => {
    const row = tables[3].rows.find((r) => r[0] === 'With 1 parent (no spouse or children)')!;
    expect(row[ratingCols(tables[3]).indexOf(80) + 1]).toBe('2,383.83');
  });
});

describe('2026 official rates vs VA historical page (past-rates-2026, retrieved 2026-12-02)', () => {
  const { tables, text } = loadVaSnapshot(VA_SNAPSHOTS.rates2026_pastRates);
  it('historical page shows the 2026 tables', () => {
    expect(text.match(/Effective December 1, 2025/g)).toHaveLength(4);
    expect(text).not.toMatch(/Effective December 1, 2026/);
    expect(RATES_2026.sourceUrl).toBe('https://www.va.gov/disability/compensation-rates/veteran-rates/past-rates-2026/');
    expect(RATE_SOURCES[2026].evidence).toContain('docs/evidence/' + VA_SNAPSHOTS.rates2026_pastRates);
  });
  it('all 122 populated cells equal the historical page (unchanged since 2026-11-18)', () => {
    expect(compareTable(RATES_2026, tables)).toBe(122);
  });
  it('the original 2026-11-18 snapshot still matches too', () => {
    expect(compareTable(RATES_2026, loadVaSnapshot(VA_SNAPSHOTS.rates2026_original).tables)).toBe(122);
  });
});

describe('secondary transcription agrees with the byte snapshot', () => {
  it('every money value in the transcribed 2027 record appears in the snapshot table cells', () => {
    const md = readFileSync(resolve(__dirname, '../../docs/evidence/va-veteran-rates-2027-transcribed-2026-12-02.md'), 'utf8');
    const cells = new Set(loadVaSnapshot(VA_SNAPSHOTS.rates2027).tables.flatMap((t) => t.rows.slice(1).flatMap((r) => r.slice(1))));
    const rows = md.split('\n').filter((l) => /^\| (Veteran|With|Each|Spouse|\d)/.test(l));
    const values = rows.flatMap((l) => l.split('|').slice(1, -1).map((c) => c.trim()).filter((c) => /^[\d,]+\.\d{2}$/.test(c)));
    expect(values.length).toBe(122);
    for (const v of values) expect(cells.has(v), v).toBe(true);
    for (const r of HOUSEHOLD_RATINGS) expect(RATES_2027.household[r]).toBeDefined();
  });
});
