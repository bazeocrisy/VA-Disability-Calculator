import { RATE_SOURCES, SSA_COLA_ANNOUNCEMENT } from './provenance';

/**
 * Cost-of-living adjustment (COLA) facts. Versioned data — no business logic.
 *
 * VA states it is required by law to match the Social Security COLA percentage. For December 1, 2026 the
 * Veterans' Compensation Cost-of-Living Adjustment Act of 2026 (H.R. 8552, Public Law 119-149, signed
 * November 23, 2026) ties the increase to the SSA percentage — confirmed 2026-12-02 from White House, GovInfo and
 * National Archives pages (see provenance.ts and docs/rate-sources.md). Law metadata is in provenance.ts.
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
  announcementDate: SSA_COLA_ANNOUNCEMENT.date,
  sourceUrl: SSA_COLA_ANNOUNCEMENT.url,
  lastVerified: RATE_SOURCES[2027].verifiedDate,
  vaTablesPublished: true,
};

/**
 * VA's own statement (veteran-rates page, retrieved 2026-11-18):
 * "We're required by law to match the percentage of cost-of-living adjustments
 * made to Social Security benefits."
 */
export const VA_COLA_STATEMENT =
  'VA is required by law to match the percentage of cost-of-living adjustments made to Social Security benefits.';

// The enacting law (H.R. 8552, Public Law 119-149) lives in ./provenance.ts as COLA_LAW_2026.
