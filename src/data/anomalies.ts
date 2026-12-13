import type { HouseholdRates } from './types';

/**
 * A value VA PUBLISHES that breaks the pattern of VA's own table. The calculator always shows VA's published
 * figure (never a substitute) and attaches an advisory for exactly the households that use that cell.
 * If VA corrects the page: update the table cell and delete the entry — the advisory disappears by itself
 * (advisoriesFor also requires the table cell to equal `publishedCents`).
 */
export interface PublishedAnomaly {
  id: string;
  year: 2027;
  rating: 80;
  /** Row of the rate table that holds the cell. */
  rowKey: keyof HouseholdRates;
  /** Exactly what VA's page shows (integer cents). */
  publishedCents: number;
  /** What the rest of VA's own table implies (alone + the parent allowance used in every other 80% row). */
  patternCents: number;
  sourceUrl: string;
  /** Times we read the cell on the live VA page. */
  observations: { at: string; by: string; value: string }[];
}

export const PUBLISHED_ANOMALIES: PublishedAnomaly[] = [
  {
    id: 'VA-2027-80-1-PARENT-ONLY',
    year: 2027,
    rating: 80,
    rowKey: 'p1',
    publishedCents: 238383,
    patternCents: 232383,
    sourceUrl: 'https://www.va.gov/disability/compensation-rates/veteran-rates/',
    observations: [
      { at: '2026-12-02', by: 'text-extraction fetch (twice)', value: '2,383.83' },
      { at: '2026-12-02T21:22Z', by: 'Chrome, rendered page (3 readings)', value: '2,383.83' },
      { at: '2026-12-02', by: 'independent auditor', value: '2,383.83' },
    ],
  },
];
