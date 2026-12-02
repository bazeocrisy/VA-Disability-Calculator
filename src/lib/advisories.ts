import { PUBLISHED_ANOMALIES } from '../data/anomalies';
import type { Cents, HouseholdRates, RateTable } from '../data/types';
import { formatCents } from './money';

/** An accessible, plain-language notice attached to a result. It never changes the amount. */
export interface Advisory {
  id: string;
  title: string;
  /** Plain-text paragraphs; shown in the UI, the copied summary and the printed page. */
  paragraphs: string[];
  publishedMonthlyCents: Cents;
  patternMonthlyCents: Cents;
  differenceMonthlyCents: Cents;
  differenceAnnualizedCents: Cents;
  sourceUrl: string;
}

/**
 * Advisories for the table row that produced a payable amount. Only OFFICIAL tables get advisories, and only
 * when the table cell still holds the anomalous published value (so a VA correction removes the advisory).
 */
export function advisoriesFor(table: RateTable, rating: number, rowKey: keyof HouseholdRates): Advisory[] {
  if (table.status !== 'official') return [];
  const out: Advisory[] = [];
  for (const a of PUBLISHED_ANOMALIES) {
    if (a.year !== table.year || a.rating !== rating || a.rowKey !== rowKey) continue;
    const cell = (table.household as Record<number, HouseholdRates>)[rating]?.[rowKey];
    if (cell !== a.publishedCents) continue;
    const diff = a.publishedCents - a.patternCents;
    const parentAdd = a.patternCents - table.household[80].alone;
    out.push({
      id: a.id,
      title: 'Check this amount: VA’s published figure looks inconsistent',
      paragraphs: [
        `VA’s ${a.year} table lists ${formatCents(a.publishedCents)} per month for a Veteran rated ${a.rating}% with one dependent parent and no spouse or children. That is the amount shown here, exactly as VA published it.`,
        `In every other ${a.rating}% row of the same table, one parent adds ${formatCents(parentAdd)}. Applying that pattern here would give ${formatCents(a.patternCents)} — ${formatCents(diff)} less per month (${formatCents(diff * 12)} annualized). We have not changed VA’s number, and we cannot tell whether it is intended or an error on VA’s page.`,
        'Before you rely on this figure, check your VA award letter or call VA at 800-827-1000. If VA corrects its page, this calculator will be updated.',
      ],
      publishedMonthlyCents: a.publishedCents,
      patternMonthlyCents: a.patternCents,
      differenceMonthlyCents: diff,
      differenceAnnualizedCents: diff * 12,
      sourceUrl: a.sourceUrl,
    });
  }
  return out;
}
