import type { RateTable } from './types';
import { RATE_SOURCES } from './provenance';

/**
 * OFFICIAL 2027 VA disability compensation rates (effective December 1, 2026).
 *
 * Source: https://www.va.gov/disability/compensation-rates/veteran-rates/
 * Both rate sections headed "Effective December 1, 2026". All dates/URLs come from ./provenance.ts.
 * Retrieved and verified 2026-12-02. Evidence: docs/evidence/va-veteran-rates-2027-transcribed-2026-12-02.md
 *
 * PROVENANCE: all 122 cells were compared programmatically against the live VA.gov page, read in the owner's
 * Chrome on 2026-12-02 (0 mismatches). A byte-for-byte HTML snapshot downloaded directly from VA.gov the same
 * day (docs/evidence/va-veteran-rates-2027-retrieved-2026-12-02.html) is also verified cell-for-cell by
 * src/test/official-snapshots.test.ts (122/122, plus VA's $2,452.55 worked example).
 *
 * KNOWN ANOMALY (confirmed on the live page, kept exactly as published): 80% "With 1 parent (no spouse or
 * children)" is $2,383.83. Every other 2027 row implies one parent adds $146.00 at 80% ($2,323.83). This looks
 * like a VA typo; src/test/rates-2027.test.ts lists this cell in KNOWN_VA_ANOMALIES. Tell VA / re-check later.
 *
 * All money values are INTEGER CENTS.
 */
export const RATES_2027: RateTable = {
  year: 2027,
  status: 'official',
  effectiveDate: RATE_SOURCES[2027].effectiveDate,
  sourceUrl: RATE_SOURCES[2027].sourceUrl,
  sourcePageLastUpdated: RATE_SOURCES[2027].sourcePageLastUpdated,
  retrievedDate: RATE_SOURCES[2027].verifiedDate,
  low: { 10: 18692, 20: 36950 },
  household: {
    30: {
      alone: 57236, // Veteran alone (no dependents)
      spouse: 64036, // With spouse (no parents or children)
      spouse1p: 69436, // With spouse and 1 parent (no children)
      spouse2p: 74836, // With spouse and 2 parents (no children)
      p1: 62636, // With 1 parent (no spouse or children)
      p2: 68036, // With 2 parents (no spouse or children)
      child: 61736, // Veteran with 1 child only (no spouse or parents)
      childSpouse: 69036, // With 1 child and spouse (no parents)
      childSpouse1p: 74436, // With 1 child, spouse, and 1 parent
      childSpouse2p: 79836, // With 1 child, spouse, and 2 parents
      child1p: 67136, // With 1 child and 1 parent (no spouse)
      child2p: 72536, // With 1 child and 2 parents (no spouse)
      additionalChildUnder18: 3300,
      additionalSchoolChild: 10900,
      spouseAidAndAttendance: 6200,
    },
    40: {
      alone: 82449, // Veteran alone (no dependents)
      spouse: 91549, // With spouse (no parents or children)
      spouse1p: 98849, // With spouse and 1 parent (no children)
      spouse2p: 106149, // With spouse and 2 parents (no children)
      p1: 89749, // With 1 parent (no spouse or children)
      p2: 97049, // With 2 parents (no spouse or children)
      child: 88449, // Veteran with 1 child only (no spouse or parents)
      childSpouse: 98149, // With 1 child and spouse (no parents)
      childSpouse1p: 105449, // With 1 child, spouse, and 1 parent
      childSpouse2p: 112749, // With 1 child, spouse, and 2 parents
      child1p: 95749, // With 1 child and 1 parent (no spouse)
      child2p: 103049, // With 1 child and 2 parents (no spouse)
      additionalChildUnder18: 4500,
      additionalSchoolChild: 14600,
      spouseAidAndAttendance: 8300,
    },
    50: {
      alone: 117368, // Veteran alone (no dependents)
      spouse: 128668, // With spouse (no parents or children)
      spouse1p: 137768, // With spouse and 1 parent (no children)
      spouse2p: 146868, // With spouse and 2 parents (no children)
      p1: 126468, // With 1 parent (no spouse or children)
      p2: 135568, // With 2 parents (no spouse or children)
      child: 124968, // Veteran with 1 child only (no spouse or parents)
      childSpouse: 137068, // With 1 child and spouse (no parents)
      childSpouse1p: 146168, // With 1 child, spouse, and 1 parent
      childSpouse2p: 155268, // With 1 child, spouse, and 2 parents
      child1p: 134068, // With 1 child and 1 parent (no spouse)
      child2p: 143168, // With 1 child and 2 parents (no spouse)
      additionalChildUnder18: 5600,
      additionalSchoolChild: 18200,
      spouseAidAndAttendance: 10500,
    },
    60: {
      alone: 148668, // Veteran alone (no dependents)
      spouse: 162268, // With spouse (no parents or children)
      spouse1p: 173168, // With spouse and 1 parent (no children)
      spouse2p: 184068, // With spouse and 2 parents (no children)
      p1: 159568, // With 1 parent (no spouse or children)
      p2: 170468, // With 2 parents (no spouse or children)
      child: 157768, // Veteran with 1 child only (no spouse or parents)
      childSpouse: 172268, // With 1 child and spouse (no parents)
      childSpouse1p: 183168, // With 1 child, spouse, and 1 parent
      childSpouse2p: 194068, // With 1 child, spouse, and 2 parents
      child1p: 168668, // With 1 child and 1 parent (no spouse)
      child2p: 179568, // With 1 child and 2 parents (no spouse)
      additionalChildUnder18: 6700,
      additionalSchoolChild: 21900,
      spouseAidAndAttendance: 12500,
    },
    70: {
      alone: 187355, // Veteran alone (no dependents)
      spouse: 203255, // With spouse (no parents or children)
      spouse1p: 215955, // With spouse and 1 parent (no children)
      spouse2p: 228655, // With spouse and 2 parents (no children)
      p1: 200055, // With 1 parent (no spouse or children)
      p2: 212755, // With 2 parents (no spouse or children)
      child: 197955, // Veteran with 1 child only (no spouse or parents)
      childSpouse: 214855, // With 1 child and spouse (no parents)
      childSpouse1p: 227555, // With 1 child, spouse, and 1 parent
      childSpouse2p: 240255, // With 1 child, spouse, and 2 parents
      child1p: 210655, // With 1 child and 1 parent (no spouse)
      child2p: 223355, // With 1 child and 2 parents (no spouse)
      additionalChildUnder18: 7900,
      additionalSchoolChild: 25500,
      spouseAidAndAttendance: 14600,
    },
    80: {
      alone: 217783, // Veteran alone (no dependents)
      spouse: 235983, // With spouse (no parents or children)
      spouse1p: 250583, // With spouse and 1 parent (no children)
      spouse2p: 265183, // With spouse and 2 parents (no children)
      p1: 238383, // With 1 parent (no spouse or children) — AS PUBLISHED; see KNOWN ANOMALY above
      p2: 246983, // With 2 parents (no spouse or children)
      child: 229883, // Veteran with 1 child only (no spouse or parents)
      childSpouse: 249283, // With 1 child and spouse (no parents)
      childSpouse1p: 263883, // With 1 child, spouse, and 1 parent
      childSpouse2p: 278483, // With 1 child, spouse, and 2 parents
      child1p: 244483, // With 1 child and 1 parent (no spouse)
      child2p: 259083, // With 1 child and 2 parents (no spouse)
      additionalChildUnder18: 9000,
      additionalSchoolChild: 29200,
      spouseAidAndAttendance: 16600,
    },
    90: {
      alone: 244734, // Veteran alone (no dependents)
      spouse: 265134, // With spouse (no parents or children)
      spouse1p: 281534, // With spouse and 1 parent (no children)
      spouse2p: 297934, // With spouse and 2 parents (no children)
      p1: 261134, // With 1 parent (no spouse or children)
      p2: 277534, // With 2 parents (no spouse or children)
      child: 258334, // Veteran with 1 child only (no spouse or parents)
      childSpouse: 280134, // With 1 child and spouse (no parents)
      childSpouse1p: 296534, // With 1 child, spouse, and 1 parent
      childSpouse2p: 312934, // With 1 child, spouse, and 2 parents
      child1p: 274734, // With 1 child and 1 parent (no spouse)
      child2p: 291134, // With 1 child and 2 parents (no spouse)
      additionalChildUnder18: 10100,
      additionalSchoolChild: 32800,
      spouseAidAndAttendance: 18800,
    },
    100: {
      alone: 408037, // Veteran alone (no dependents)
      spouse: 430787, // With spouse (no parents or children)
      spouse1p: 449045, // With spouse and 1 parent (no children)
      spouse2p: 467303, // With spouse and 2 parents (no children)
      p1: 426295, // With 1 parent (no spouse or children)
      p2: 444553, // With 2 parents (no spouse or children)
      child: 423251, // Veteran with 1 child only (no spouse or parents)
      childSpouse: 447447, // With 1 child and spouse (no parents)
      childSpouse1p: 465705, // With 1 child, spouse, and 1 parent
      childSpouse2p: 483963, // With 1 child, spouse, and 2 parents
      child1p: 441509, // With 1 child and 1 parent (no spouse)
      child2p: 459767, // With 1 child and 2 parents (no spouse)
      additionalChildUnder18: 11304,
      additionalSchoolChild: 36514,
      spouseAidAndAttendance: 20866,
    },
  },
};
