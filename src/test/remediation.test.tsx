import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import { RATES_2026 } from '../data/rates2026';
import { RATES_2027 } from '../data/rates2027';
import { COLA_2027, COLA_LAW_2026 } from '../data/cola';
import { KNOWN_VA_ANOMALIES } from '../data/anomalies';
import { HOUSEHOLD_RATINGS, type PayableRating } from '../data/types';
import { calculateCompensation, type Household } from '../lib/compensation';
import { buildSummary } from '../lib/summary';

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

const base: Household = {
  rating: 80,
  hasSpouse: false,
  spouseAidAndAttendance: false,
  dependentParents: 1,
  childrenUnder18: 0,
  schoolChildren: 0,
};

describe('VA rate anomaly advisory', () => {
  it('the only known anomaly is 2027 / 80% / one parent, published $2,383.83 vs pattern $2,323.83', () => {
    expect(KNOWN_VA_ANOMALIES).toEqual([
      expect.objectContaining({ year: 2027, rating: 80, key: 'p1', publishedCents: 238383, patternCents: 232383 }),
    ]);
    expect(RATES_2027.household[80].p1).toBe(238383); // stored exactly as VA published
  });
  it('the calculator pays the published amount and attaches an advisory only when that cell is used', () => {
    const r = calculateCompensation(base, RATES_2027);
    expect(r.kind === 'ok' && r.monthly).toBe(238383);
    expect(r.kind === 'ok' && r.advisories.join(' ')).toMatch(/\$2,383\.83 for an 80% rating.*\$60\.00 more.*\$2,323\.83/);
    // every other 2027 household and every 2026 household: no advisory
    let checked = 0;
    for (const table of [RATES_2026, RATES_2027]) {
      for (const rating of HOUSEHOLD_RATINGS)
        for (const hasSpouse of [false, true])
          for (const parents of [0, 1, 2] as const)
            for (const minors of [0, 1, 2]) {
              const h: Household = { ...base, rating, hasSpouse, dependentParents: parents, childrenUnder18: minors };
              const res = calculateCompensation(h, table);
              if (res.kind !== 'ok') continue;
              const isAnomaly = table.year === 2027 && rating === 80 && !hasSpouse && parents === 1 && minors === 0;
              expect(res.advisories.length, JSON.stringify(h) + table.year).toBe(isAnomaly ? 1 : 0);
              checked++;
            }
    }
    expect(checked).toBe(2 * 8 * 2 * 3 * 3);
  });
  it('UI: the advisory appears in the 2027 card only, and the copy summary carries it', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('80%'));
    fireEvent.click(screen.getByRole('radio', { name: '1' }));
    const cards = document.querySelectorAll('.result-card');
    expect(cards[0].querySelector('.advisory')).toBeNull();
    expect(cards[1].querySelector('.advisory')!.textContent).toMatch(/VA rate table advisory/);
    expect(screen.getAllByText('$2,383.83').length).toBeGreaterThan(0);
    const s = buildSummary(base, calculateCompensation(base, RATES_2026), calculateCompensation(base, RATES_2027));
    expect(s).toMatch(/ADVISORY: VA’s published 2027 table lists \$2,383\.83/);
  });
});

describe('annualized compensation terminology', () => {
  it('UI never calls monthly × 12 an annual or yearly amount', () => {
    render(<App />);
    const text = document.body.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('annualized (monthly × 12)');
    expect(text).toContain('Annualized (× 12)');
    expect(text).toMatch(/Annualized amounts are the monthly amount × 12\. They are not calendar-year totals/);
    expect(text).not.toMatch(/per year|Annual \(× 12\)|\/year/);
    fireEvent.click(document.querySelector('details.breakdown summary')!);
    expect(screen.getAllByText('Annualized (monthly × 12)').length).toBeGreaterThan(0);
  });
  it('copy summary uses the same term and the value is exactly monthly × 12', () => {
    const h: Household = { ...base, rating: 70, dependentParents: 0 };
    const r26 = calculateCompensation(h, RATES_2026);
    const r27 = calculateCompensation(h, RATES_2027);
    const s = buildSummary(h, r26, r27);
    expect(s).not.toMatch(/\/year/);
    expect(s).toContain('$1,873.55/month · $22,482.60 annualized (monthly × 12)');
    expect(r27.kind === 'ok' && r27.annualized).toBe(187355 * 12);
  });
});

describe('legislative and verification metadata', () => {
  it('records H.R. 8552 as Public Law 119-149, enacted 2026-11-23, with official sources and saved act text', () => {
    expect(COLA_LAW_2026).toMatchObject({ bill: 'H.R. 8552', publicLawNumber: '119-149', enactedDate: '2026-11-23', effectiveDate: '2026-12-01' });
    expect(COLA_LAW_2026.sources.every((u) => /^https:\/\/www\.(congress|whitehouse|govinfo)\.gov\//.test(u))).toBe(true);
    expect(COLA_LAW_2026.evidence).toContain('docs/evidence/HR8552-enrolled-retrieved-2026-12-02.htm');
  });
  it('UI cites the public law wherever the act is named', () => {
    render(<App />);
    expect(document.body.textContent).toMatch(/H\.R\. 8552, Public Law 119-149, signed November 23, 2026/);
    fireEvent.click(screen.getByRole('tab', { name: 'How It Works' }));
    expect(document.body.textContent).toMatch(/Public Law 119-149, signed November 23, 2026/);
    fireEvent.click(screen.getByRole('tab', { name: 'Sources' }));
    expect(screen.getByRole('link', { name: /H\.R\. 8552.*Public Law 119-149/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Past rates: 2026/ }).getAttribute('href')).toBe(RATES_2026.sourceUrl);
  });
  it('rate tables carry corrected verification metadata', () => {
    expect(RATES_2026).toMatchObject({ sourceUrl: expect.stringMatching(/past-rates-2026\/$/), retrievedDate: '2026-12-02', status: 'official' });
    expect(RATES_2027).toMatchObject({ sourcePageLastUpdated: '2026-12-02', retrievedDate: '2026-12-02', effectiveDate: '2026-12-01' });
    expect(COLA_2027).toMatchObject({ basisPoints: 360, vaTablesPublished: true, lastVerified: '2026-12-02' });
  });
});

describe('PR #2 safeguards are preserved', () => {
  it('SMC label says "not estimated here" and SMC withholds both totals', () => {
    render(<App />);
    const smc = screen.getByLabelText(/Special Monthly Compensation \(SMC\)/);
    expect(smc.closest('label')!.textContent).toMatch(/not estimated here/);
    fireEvent.click(smc);
    expect(screen.getAllByText('No estimate shown.')).toHaveLength(2);
    expect(document.querySelectorAll('.result-card__amount')).toHaveLength(0);
  });
  it('TDIU guidance is prominent and never changes the selected rating', () => {
    render(<App />);
    expect(document.querySelector('.tdiu-note')!.textContent).toMatch(/VA pays at the\s+100% rate/);
    expect(document.querySelector('.calc__results .tdiu-inline')!.textContent).toMatch(/Granted TDIU\? VA pays it at the 100% rate/);
    for (const rating of [30, 70] as PayableRating[]) {
      fireEvent.click(screen.getByLabelText(`${rating}%`));
      expect(screen.getByRole('heading', { name: new RegExp(`Your estimated compensation at ${rating}%`) })).toBeTruthy();
    }
  });
});
