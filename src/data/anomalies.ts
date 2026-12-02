import type { Cents, HouseholdRates, HouseholdRating } from './types';

/**
 * Official VA cells that break VA's own table structure. They are kept EXACTLY as VA published them
 * (VeteranPay never "corrects" an official rate), and the calculator shows an advisory whenever a
 * household's amount uses one of them.
 */
export interface VaRateAnomaly {
  year: number;
  rating: HouseholdRating;
  key: keyof HouseholdRates;
  rowLabel: string;
  publishedCents: Cents;
  /** What VA's own pattern in every other row implies. Informational only — never used for payment. */
  patternCents: Cents;
  evidence: string;
}

export const KNOWN_VA_ANOMALIES: readonly VaRateAnomaly[] = [
  {
    year: 2027,
    rating: 80,
    key: 'p1',
    rowLabel: 'With 1 parent (no spouse or children)',
    publishedCents: 238383,
    patternCents: 232383,
    evidence: 'docs/evidence/va-veteran-rates-2027-retrieved-2026-12-02.html',
  },
];

export function findAnomaly(year: number, rating: number, key: keyof HouseholdRates): VaRateAnomaly | undefined {
  return KNOWN_VA_ANOMALIES.find((a) => a.year === year && a.rating === rating && a.key === key);
}
