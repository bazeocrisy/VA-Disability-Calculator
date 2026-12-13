import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RATES_2026 } from '../data/rates2026';
import { RATES_2027 } from '../data/rates2027';
import { COLA_2027 } from '../data/cola';
import { COLA_LAW_2026, RATE_SOURCES, SSA_COLA_ANNOUNCEMENT, formatLongDate, formatShortDate } from '../data/provenance';
import { projectRateTable } from '../lib/projection';
import { calculateCompensation } from '../lib/compensation';

const ROOT = resolve(__dirname, '../..');
const read = (p: string) => readFileSync(resolve(ROOT, p), 'utf8');
const evidence = JSON.parse(read('docs/evidence/va-live-readings-2026-12-02.json'));

describe('VP-005/006 centralized source metadata', () => {
  it('2026 and 2027 have SEPARATE authoritative URLs; 2026 points to the VA past-rates page', () => {
    expect(RATE_SOURCES[2026].sourceUrl).toBe('https://www.va.gov/disability/compensation-rates/veteran-rates/past-rates-2026/');
    expect(RATE_SOURCES[2027].sourceUrl).toBe('https://www.va.gov/disability/compensation-rates/veteran-rates/');
    expect(RATE_SOURCES[2026].sourceUrl).not.toBe(RATE_SOURCES[2027].sourceUrl);
    expect(RATES_2026.sourceUrl).toBe(RATE_SOURCES[2026].sourceUrl);
    expect(RATES_2027.sourceUrl).toBe(RATE_SOURCES[2027].sourceUrl);
  });
  it('rate tables take every date from provenance (no second copy to drift)', () => {
    for (const y of [2026, 2027] as const) {
      const t = y === 2026 ? RATES_2026 : RATES_2027;
      expect(t.effectiveDate).toBe(RATE_SOURCES[y].effectiveDate);
      expect(t.sourcePageLastUpdated).toBe(RATE_SOURCES[y].sourcePageLastUpdated);
      expect(t.retrievedDate).toBe(RATE_SOURCES[y].verifiedDate);
    }
    expect(RATES_2026.snapshotRetrievedDate).toBe('2026-11-18');
    expect(COLA_2027.lastVerified).toBe(RATE_SOURCES[2027].verifiedDate);
    expect(COLA_2027.sourceUrl).toBe(SSA_COLA_ANNOUNCEMENT.url);
  });
  it('keeps the three kinds of date distinct and ordered sensibly', () => {
    for (const y of [2026, 2027] as const) {
      const m = RATE_SOURCES[y];
      expect(m.effectiveDate).not.toBe(m.verifiedDate);
      expect(m.verifiedDate >= m.sourcePageLastUpdated).toBe(true);
    }
    expect(RATE_SOURCES[2027].effectiveDate).toBe('2026-12-01');
    expect(RATE_SOURCES[2026].effectiveDate).toBe('2025-12-01');
  });
  it('VA page "Last updated" matches the saved byte snapshots (December 2, 2026), not the Chrome observation', () => {
    const snapshotFor = { 2026: 'va-veteran-rates-2026-past-rates-retrieved-2026-12-02.html', 2027: 'va-veteran-rates-2027-retrieved-2026-12-02.html' } as const;
    for (const y of [2026, 2027] as const) {
      const m = RATE_SOURCES[y];
      const html = read(`docs/evidence/${snapshotFor[y]}`);
      expect(m.evidence).toContain(`docs/evidence/${snapshotFor[y]}`);
      const iso = /Last updated:(?:&nbsp;|\s|\u00a0)*<time dateTime="(\d{4}-\d{2}-\d{2})"/.exec(html)?.[1];
      expect(iso, y + ' snapshot').toBe('2026-12-02');
      expect(m.sourcePageLastUpdated).toBe(iso);
      expect(formatLongDate(m.sourcePageLastUpdated)).toBe('December 2, 2026');
      for (const h of html.match(/Effective [A-Z][a-z]+ \d+, \d{4}/g) ?? []) expect(h).toBe(`Effective ${formatLongDate(m.effectiveDate)}`);
      expect(m.sourceUrl).toBe(evidence.pages[String(y)].url);
      expect(evidence.capturedAtUtc.slice(0, 10)).toBe(m.verifiedDate);
    }
  });
  it('keeps the three date kinds separate: effective, VA "Last updated", our verification', () => {
    for (const y of [2026, 2027] as const) {
      const m = RATE_SOURCES[y];
      expect(new Set([m.effectiveDate, m.sourcePageLastUpdated]).size).toBe(2);
      expect(m.effectiveDate).toBe(y === 2026 ? '2025-12-01' : '2026-12-01');
      expect(m.verifiedDate).toBe('2026-12-02');
    }
  });
  it('preserves the conflicting Chrome observation (December 1) as evidence and in the audit notes', () => {
    for (const y of ['2026', '2027']) expect(evidence.pages[y].lastUpdatedText).toBe('Last updated: December 1, 2026');
    for (const y of [2026, 2027] as const) {
      const note = RATE_SOURCES[y].sourcePageLastUpdatedNote!;
      expect(note).toContain('December 1, 2026');
      expect(note).toContain('December 2, 2026');
      expect(note).toMatch(/CONFLICTING OBSERVATION/);
    }
    const audit = read('docs/audit.md');
    expect(audit).toMatch(/Chrome[^\n]*December 1, 2026/);
    expect(audit).toMatch(/December 2, 2026/);
  });
  it('law metadata is complete and sourced to three primary government pages', () => {
    expect(COLA_LAW_2026).toMatchObject({ bill: 'H.R. 8552', publicLawNumber: '119-149', signedDate: '2026-11-23', effectiveDate: '2026-12-01' });
    expect(COLA_LAW_2026.sources.map((s) => new URL(s.url).hostname).sort()).toEqual(['www.archives.gov', 'www.govinfo.gov', 'www.whitehouse.gov']);
    expect(JSON.stringify(COLA_LAW_2026)).not.toMatch(/null|unconfirmed|secondary/i);
  });
  it('formats dates without time-zone drift', () => {
    expect(formatLongDate('2026-12-01')).toBe('December 1, 2026');
    expect(formatShortDate('2025-12-01')).toBe('Dec 1, 2025');
    expect(() => formatLongDate('12/01/2026')).toThrow();
  });
  it('no hard-coded dates in components or the summary builder (everything flows from provenance.ts)', () => {
    const files = ['src/components/QuickPay.tsx', 'src/components/Sources.tsx', 'src/components/HowItWorks.tsx', 'src/lib/summary.ts'];
    const dateLike = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2}, \d{4}\b|\b\d{4}-\d{2}-\d{2}\b/g;
    // the only literal dates allowed are the SSA announcement/signing facts quoted in prose that provenance also holds
    const allowed = new Set(['October 14, 2026', 'November 23, 2026', 'December 1, 2026']);
    for (const f of files) {
      for (const m of read(f).match(dateLike) ?? []) expect(allowed.has(m), `${f}: ${m}`).toBe(true);
    }
  });
  it('docs name the same sources, dates and law as the data', () => {
    const docs = read('docs/rate-sources.md');
    for (const s of [RATE_SOURCES[2026].sourceUrl, RATE_SOURCES[2027].sourceUrl, 'Public Law 119-149', 'H.R. 8552', 'November 23, 2026', ...COLA_LAW_2026.sources.map((x) => x.url)]) {
      expect(docs, s).toContain(s);
    }
    expect(docs).not.toMatch(/not yet confirmed|to be confirmed|unconfirmed|secondary reports only/i);
  });
});

describe('VP-008 projection is isolated from official calculations', () => {
  it('no application module imports the projection engine; only its own tests do', () => {
    const importers: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(resolve(ROOT, dir), { withFileTypes: true })) {
        const p = `${dir}/${e.name}`;
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(e.name) && /from '(\.\.?\/)+(lib\/)?projection'/.test(read(p))) importers.push(p);
      }
    };
    walk('src');
    expect(importers.every((p) => p.startsWith('src/test/'))).toBe(true);
  });
  it('building a projection cannot alter an official table or its results', () => {
    const before = JSON.stringify([RATES_2026, RATES_2027]);
    const p = projectRateTable(RATES_2026, { ...COLA_2027, basisPoints: 9999 });
    expect(p.status).toBe('projected');
    expect(JSON.stringify([RATES_2026, RATES_2027])).toBe(before);
    const h = { rating: 70 as const, hasSpouse: false, spouseAidAndAttendance: false, dependentParents: 0 as const, childrenUnder18: 0, schoolChildren: 0 };
    expect(calculateCompensation(h, RATES_2027)).toMatchObject({ kind: 'ok', status: 'official', monthly: 187355 });
    expect(calculateCompensation(h, p)).toMatchObject({ status: 'projected' });
  });
  it('no obsolete projection styling or user-facing projection wording remains', () => {
    expect(read('src/styles.css')).not.toMatch(/project(ed|ion)/i);
    for (const f of ['src/components/QuickPay.tsx', 'src/components/Sources.tsx', 'src/components/HowItWorks.tsx', 'src/App.tsx', 'src/lib/summary.ts']) {
      expect(read(f), f).not.toMatch(/project(ed|ion)/i);
    }
  });
});

describe('VP-007 annualized terminology', () => {
  it('UI and summary never say "per year" or "/year"; they say annualized (monthly × 12) and disclaim it', () => {
    for (const f of ['src/components/QuickPay.tsx', 'src/lib/summary.ts']) {
      expect(read(f), f).not.toMatch(/per year|\/year|Annual \(/);
      expect(read(f), f).toMatch(/[Aa]nnualized/);
    }
    expect(read('src/components/QuickPay.tsx')).toContain('not a guaranteed calendar-year payment');
    expect(read('src/lib/summary.ts')).toContain('not a guaranteed calendar-year payment');
  });
});
