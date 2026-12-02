/**
 * Cost-of-living adjustment (COLA) facts. Versioned data — no business logic.
 *
 * VA states it is required by law to match the Social Security COLA percentage. For December 1, 2026 the
 * Veterans' Compensation Cost-of-Living Adjustment Act of 2026 (H.R. 8552, Public Law 119-149, enacted
 * November 23, 2026) ties the increase to the SSA percentage. Sources: congress.gov, whitehouse.gov and
 * govinfo.gov (see docs/rate-sources.md). The companion Senate bill S. 4487 (introduced 2026-05-11) was
 * superseded by the enacted House bill.
 */
export interface ColaFact {
  /** Rate year the COLA produces (rates effective December 1 of the prior year). */
  rateYear: number;
  /** COLA in basis points (3.6% = 360). Integer to avoid floating-point drift. */
  basisPoints: number;
  effectiveDate: string;
  announcedBy: string;
  announcementDate: string;
  sourceUrl: string;
  lastVerified: string;
  /** Whether VA has published official rate tables reflecting this COLA. */
  vaTablesPublished: boolean;
}

export const COLA_2027: ColaFact = {
  rateYear: 2027,
  basisPoints: 360,
  effectiveDate: '2026-12-01',
  announcedBy: 'Social Security Administration',
  announcementDate: '2026-10-14',
  sourceUrl: 'https://www.ssa.gov/news/en/press/releases/2026-10-14.html',
  lastVerified: '2026-12-02',
  vaTablesPublished: true,
};

/**
 * VA's own statement (veteran-rates page, retrieved 2026-11-18):
 * "We're required by law to match the percentage of cost-of-living adjustments
 * made to Social Security benefits."
 */
export const VA_COLA_STATEMENT =
  'VA is required by law to match the percentage of cost-of-living adjustments made to Social Security benefits.';

/** The enacting law (verified 2026-12-02 from official congress.gov / whitehouse.gov / govinfo.gov sources). */
export const COLA_LAW_2026 = {
  title: "Veterans' Compensation Cost-of-Living Adjustment Act of 2026",
  bill: 'H.R. 8552',
  publicLawNumber: '119-149',
  enactedDate: '2026-11-23',
  effectiveDate: '2026-12-01',
  sources: [
    'https://www.congress.gov/bill/119th-congress/house-bill/8552',
    'https://www.whitehouse.gov/briefings-statements/2026/11/congressional-bills-h-r-1550-h-r-4930-and-h-r-8552-signed-into-law/',
    'https://www.govinfo.gov/app/details/BILLS-119hr8552enr',
  ],
  /** Byte snapshots of the enrolled act text (govinfo.gov). P.L. number/date: congress.gov + whitehouse.gov. */
  evidence: ['docs/evidence/HR8552-enrolled-retrieved-2026-12-02.htm', 'docs/evidence/HR8552-enrolled-retrieved-2026-12-02.pdf'],
  lastVerified: '2026-12-02',
} as const;
