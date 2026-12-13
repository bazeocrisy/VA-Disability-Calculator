/**
 * SINGLE SOURCE OF TRUTH for rate-source metadata (VP-005, VP-006). Versioned data — no business logic.
 * Every date, URL and law citation shown in the calculator cards, the Sources and How It Works pages, the
 * copied/printed summary and the docs is read from here (src/test/provenance.test.ts enforces this).
 *
 * Three different dates are kept apart on purpose:
 *   effectiveDate         — when VA's rates take effect (VA's "Effective …" heading).
 *   sourcePageLastUpdated — the "Last updated" line VA prints at the bottom of its page (per the saved snapshots).
 *   verifiedDate          — when WE last compared every cell against the live VA page.
 */
export type ISODate = `${number}-${number}-${number}`;

export interface RateSourceMeta {
  year: 2026 | 2027;
  /** Rate effective date, from VA's "Effective …" heading. */
  effectiveDate: ISODate;
  /** The VA page that is authoritative for THIS year's tables. */
  sourceUrl: string;
  /** VA's own "Last updated" line, as printed in the saved byte snapshots of the page. Not the same as effectiveDate or verifiedDate. */
  sourcePageLastUpdated: ISODate;
  /** Observed discrepancies in that line between readers; kept for the audit trail. */
  sourcePageLastUpdatedNote?: string;
  /** Date every cell was compared with the live VA page (0 mismatches; see `evidence`). */
  verifiedDate: ISODate;
  /** Repository paths holding the evidence. */
  evidence: string[];
}

const LAST_UPDATED_NOTE =
  'Dated from the saved byte snapshots downloaded directly from VA.gov on 2026-12-02 (docs/evidence/va-veteran-rates-2027-retrieved-2026-12-02.html and …-2026-past-rates-retrieved-2026-12-02.html), which both contain "Last updated: December 2, 2026". CONFLICTING OBSERVATION, kept for the audit trail: a rendered-page read in Chrome at 2026-12-02T21:22Z displayed "Last updated: December 1, 2026" (docs/evidence/va-live-readings-2026-12-02.json); VA may serve different page builds. The rate tables were identical in every reading.';

export const RATE_SOURCES: Record<2026 | 2027, RateSourceMeta> = {
  2026: {
    year: 2026,
    effectiveDate: '2025-12-01',
    sourceUrl: 'https://www.va.gov/disability/compensation-rates/veteran-rates/past-rates-2026/',
    sourcePageLastUpdated: '2026-12-02',
    sourcePageLastUpdatedNote: LAST_UPDATED_NOTE,
    verifiedDate: '2026-12-02',
    evidence: [
      'docs/evidence/va-live-readings-2026-12-02.json',
      'docs/evidence/va-veteran-rates-2026-retrieved-2026-11-18.html',
      'docs/evidence/va-veteran-rates-2026-past-rates-retrieved-2026-12-02.html',
    ],
  },
  2027: {
    year: 2027,
    effectiveDate: '2026-12-01',
    sourceUrl: 'https://www.va.gov/disability/compensation-rates/veteran-rates/',
    sourcePageLastUpdated: '2026-12-02',
    sourcePageLastUpdatedNote: LAST_UPDATED_NOTE,
    verifiedDate: '2026-12-02',
    evidence: [
      'docs/evidence/va-veteran-rates-2027-retrieved-2026-12-02.html',
      'docs/evidence/va-live-readings-2026-12-02.json',
      'docs/evidence/va-veteran-rates-2027-transcribed-2026-12-02.md',
    ],
  },
};

/** The 2026 table was first saved on 2026-11-18, when VA still served 2026 rates at the current-rates URL. */
export const RATES_2026_SNAPSHOT = {
  retrievedDate: '2026-11-18' as ISODate,
  urlAtTheTime: 'https://www.va.gov/disability/compensation-rates/veteran-rates/',
  pageLastUpdatedThen: '2026-11-02' as ISODate,
  file: 'docs/evidence/va-veteran-rates-2026-retrieved-2026-11-18.html',
};

export interface LawSource {
  label: string;
  url: string;
}

/** The enacting law, confirmed 2026-12-02 from the three primary government sources below. */
export const COLA_LAW_2026 = {
  title: "Veterans' Compensation Cost-of-Living Adjustment Act of 2026",
  bill: 'H.R. 8552',
  publicLawNumber: '119-149',
  signedDate: '2026-11-23' as ISODate,
  effectiveDate: '2026-12-01' as ISODate,
  verifiedDate: '2026-12-02' as ISODate,
  verificationNote:
    'White House page: H.R. 8552 signed Monday, November 23, 2026 (no public-law number given). govinfo.gov (HOB-2026-hr8552): enrolled, Public Law 119-149, approved November 23, 2026. National Archives public-law list: Public Law 119-149 = H.R. 8552, approved November 23, 2026.',
  sources: [
    {
      label: 'White House — H.R. 1550, H.R. 4930 and H.R. 8552 signed into law',
      url: 'https://www.whitehouse.gov/briefings-statements/2026/11/congressional-bills-h-r-1550-h-r-4930-and-h-r-8552-signed-into-law/',
    },
    { label: 'GovInfo — H.R. 8552 (Public Law 119-149)', url: 'https://www.govinfo.gov/content/pkg/HOB-2026/html/HOB-2026-hr8552.htm' },
    { label: 'National Archives — Public Laws (current Congress)', url: 'https://www.archives.gov/federal-register/laws/current.html' },
  ] as LawSource[],
  /** Byte snapshots of the enrolled act text, downloaded from govinfo.gov on 2026-12-02. */
  actTextEvidence: ['docs/evidence/HR8552-enrolled-retrieved-2026-12-02.htm', 'docs/evidence/HR8552-enrolled-retrieved-2026-12-02.pdf'],
};

export const SSA_COLA_ANNOUNCEMENT = {
  url: 'https://www.ssa.gov/news/en/press/releases/2026-10-14.html',
  date: '2026-10-14' as ISODate,
  label: 'SSA — Social Security Announces 3.6 Percent Benefit Increase for 2027 (Oct 14, 2026)',
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function parts(iso: string): [number, number, number] {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`Not an ISO date: ${iso}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}
/** "2026-12-01" → "December 1, 2026" (no time-zone arithmetic). */
export function formatLongDate(iso: string): string {
  const [y, m, d] = parts(iso);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}
/** "2026-12-01" → "Dec 1, 2026". */
export function formatShortDate(iso: string): string {
  const [y, m, d] = parts(iso);
  return `${MONTHS[m - 1].slice(0, 3)} ${d}, ${y}`;
}
