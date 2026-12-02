# Official rate provenance ledger

## 2026 VA disability compensation rates — OFFICIAL (historical rate year since December 1, 2026)

| Field | Value |
|---|---|
| Current source URL | https://www.va.gov/disability/compensation-rates/veteran-rates/past-rates-2026/ (VA moved the 2026 tables here when it published the 2027 tables) |
| Original source URL | https://www.va.gov/disability/compensation-rates/veteran-rates/ (where the 2026 tables were current until December 1, 2026) |
| Effective date (stated on both pages) | December 1, 2025 |
| Snapshot 1 (original) | `docs/evidence/va-veteran-rates-2026-retrieved-2026-11-18.html` — retrieved 2026-11-18 (HTTP 200, 93,785 bytes); page "Last updated: November 2, 2026"; no 2027 table on the page at that time (sha256 `edf7b243d2ecedbfb9d1d5aed3728fcd36b18e6fe8707fdc90dab0029c0d9ffe`) |
| Snapshot 2 (historical page) | `docs/evidence/va-veteran-rates-2026-past-rates-retrieved-2026-12-02.html` — retrieved 2026-12-02 (HTTP 200, 92,508 bytes); page "Last updated: December 2, 2026" (sha256 `a44fd8cbd0103e09e9886f9c86fe6143715eef9bf176a63ab4dab32740302f65`) |
| Extraction | Cells parsed programmatically from the page's `<va-table>` / `<va-table-row>` markup (no manual retyping) into integer cents in `src/data/rates2026.ts` |
| Verification | `src/test/rates-vs-snapshot.test.ts` (snapshot 1) and `src/test/official-snapshots.test.ts` (both snapshots) assert all **122** populated cells against each; the values are identical on both pages; the duplicated Spouse A&A rows were confirmed identical |

### Coverage matrix

| Table on VA page | Ratings | Rows | Cells |
|---|---|---|---|
| 10%–20% | 10, 20 | 1 | 2 |
| Basic monthly rates, no children | 30–60, 70–100 | 6 | 48 |
| Basic monthly rates, with 1 child | 30–60, 70–100 | 6 | 48 |
| Added amounts (additional child under 18; additional school child; spouse A&A) | 30–60, 70–100 | 3 | 24 |
| **Total populated cells** | | | **122** |

No VA cell is missing; no value was estimated or interpolated.

### 10% and 20% (dependents never change these)

| Rating | Monthly | Cents |
|---|---|---|
| 10% | $180.42 | 18042 |
| 20% | $356.66 | 35666 |

### 30%–100% (monthly; stored as integer cents in `src/data/rates2026.ts`)

| VA row label | 30% | 40% | 50% | 60% | 70% | 80% | 90% | 100% |
|---|---|---|---|---|---|---|---|---|
| Veteran alone (no dependents) | $552.47 | $795.84 | $1,132.90 | $1,435.02 | $1,808.45 | $2,102.15 | $2,362.30 | $3,938.58 |
| With spouse (no parents or children) | $617.47 | $882.84 | $1,241.90 | $1,566.02 | $1,961.45 | $2,277.15 | $2,559.30 | $4,158.17 |
| With spouse and 1 parent (no children) | $669.47 | $952.84 | $1,329.90 | $1,671.02 | $2,084.45 | $2,417.15 | $2,717.30 | $4,334.41 |
| With spouse and 2 parents (no children) | $721.47 | $1,022.84 | $1,417.90 | $1,776.02 | $2,207.45 | $2,557.15 | $2,875.30 | $4,510.65 |
| With 1 parent (no spouse or children) | $604.47 | $865.84 | $1,220.90 | $1,540.02 | $1,931.45 | $2,242.15 | $2,520.30 | $4,114.82 |
| With 2 parents (no spouse or children) | $656.47 | $935.84 | $1,308.90 | $1,645.02 | $2,054.45 | $2,382.15 | $2,678.30 | $4,291.06 |
| Veteran with 1 child only (no spouse or parents) | $596.47 | $853.84 | $1,205.90 | $1,523.02 | $1,910.45 | $2,219.15 | $2,494.30 | $4,085.43 |
| With 1 child and spouse (no parents) | $666.47 | $947.84 | $1,322.90 | $1,663.02 | $2,074.45 | $2,406.15 | $2,704.30 | $4,318.99 |
| With 1 child, spouse, and 1 parent | $718.47 | $1,017.84 | $1,410.90 | $1,768.02 | $2,197.45 | $2,546.15 | $2,862.30 | $4,495.23 |
| With 1 child, spouse, and 2 parents | $770.47 | $1,087.84 | $1,498.90 | $1,873.02 | $2,320.45 | $2,686.15 | $3,020.30 | $4,671.47 |
| With 1 child and 1 parent (no spouse) | $648.47 | $923.84 | $1,293.90 | $1,628.02 | $2,033.45 | $2,359.15 | $2,652.30 | $4,261.67 |
| With 1 child and 2 parents (no spouse) | $700.47 | $993.84 | $1,381.90 | $1,733.02 | $2,156.45 | $2,499.15 | $2,810.30 | $4,437.91 |
| Added: each additional child under age 18 | $32.00 | $43.00 | $54.00 | $65.00 | $76.00 | $87.00 | $98.00 | $109.11 |
| Added: each additional child over age 18 in a qualifying school program | $105.00 | $140.00 | $176.00 | $211.00 | $246.00 | $281.00 | $317.00 | $352.45 |
| Added: spouse receiving Aid and Attendance | $61.00 | $81.00 | $101.00 | $121.00 | $141.00 | $161.00 | $181.00 | $201.41 |

Cents = dollars × 100 exactly (e.g. $1,132.90 → 113290).

## 2027 VA disability compensation rates — OFFICIAL

| Field | Value |
|---|---|
| Source URL | https://www.va.gov/disability/compensation-rates/veteran-rates/ |
| Effective date (stated on page) | December 1, 2026 (all four rate sections) |
| Page "Last updated" | December 2, 2026 at snapshot time (December 1, 2026 when first read earlier the same day) |
| **Primary evidence (byte snapshot)** | `docs/evidence/va-veteran-rates-2027-retrieved-2026-12-02.html` — retrieved 2026-12-02 directly from VA.gov (HTTP 200, 95,074 bytes; sha256 `0930b08408a4d5a64e7646f1b2863e7ddddcbae876a55653241d775d70ef74ce`) |
| Verification | `src/test/official-snapshots.test.ts` parses VA's `<va-table>` markup and asserts all **122** populated cells in `src/data/rates2027.ts` (**0 mismatches**), the repeated Aid and Attendance rows, VA's own worked example on the page (70% + spouse + 3 children under 18 + spouse A&A = **$2,452.55**, reproduced by the calculator), and the 80% anomaly value |
| Secondary record | `docs/evidence/va-veteran-rates-2027-transcribed-2026-12-02.md` — values first read in the owner's browser; a test confirms all 122 values appear in the byte snapshot. Its note that the build environment received HTTP 403 from va.gov applied to the session that wrote it; the page was later retrieved directly |
| Structure checks | `src/test/rates-2027.test.ts`: a parent adds the same amount in every household row (except the documented anomaly); every 2027 cell exceeds 2026; all cells within $3 of 2026 × 1.036 except the anomaly |
| **Known VA anomaly** | 80% "With 1 parent (no spouse or children)" is **$2,383.83 as published by VA** (present in the byte snapshot). Every other 2027 row implies one parent adds $146.00 at 80%, i.e. **$2,323.83** (+$60.00). Stored **as published**; listed in `src/data/anomalies.ts`; the calculator shows an advisory to anyone whose household uses this cell. If VA corrects its page, update the cell, the snapshot and the advisory |

### Law and COLA

| Item | Detail |
|---|---|
| SSA COLA | 3.6%, announced October 14, 2026 — https://www.ssa.gov/news/en/press/releases/2026-10-14.html (checked directly by the owner's independent reviewer on 2026-11-18; ssa.gov refuses automated downloads from the build environment, so no byte snapshot) |
| Enacting law | **H.R. 8552, Veterans' Compensation Cost-of-Living Adjustment Act of 2026 — Public Law 119-149, enacted (signed) November 23, 2026.** Increases the §1114 and §1115(1) amounts (and clothing allowance and DIC) effective December 1, 2026 by the SSA percentage; VA must publish the amounts in the Federal Register. |
| Law sources | Congress.gov bill page (status "Became Public Law No: 119-149", 11/23/2026): https://www.congress.gov/bill/119th-congress/house-bill/8552 · White House, "Congressional Bills H.R. 1550, H.R. 4930, and H.R. 8552 Signed into Law": https://www.whitehouse.gov/briefings-statements/2026/11/congressional-bills-h-r-1550-h-r-4930-and-h-r-8552-signed-into-law/ · Enrolled bill: https://www.govinfo.gov/app/details/BILLS-119hr8552enr |
| How verified (2026-12-02) | **Act text (primary, byte snapshot):** enrolled bill from govinfo.gov — `docs/evidence/HR8552-enrolled-retrieved-2026-12-02.htm` and `.pdf` (title, Dec 1, 2026 effective date, §1114 / §1115(1) increases by the SSA percentage, Federal Register publication duty). **Public-law number and signing date:** official-domain sources congress.gov ("Became Public Law No: 119-149", 11/23/2026) and whitehouse.gov (signed November 23, 2026), confirmed through official search results; congress.gov and whitehouse.gov refuse automated downloads from the build environment, and govinfo.gov has not yet published the PLAW-119publ149 package (its link service returned HTTP 400 on 2026-12-02). Earlier secondary-source citations are superseded. |
| Companion bill | S. 4487 (same title, introduced 2026-05-11, `docs/evidence/S4487-introduced-2026-05-11.pdf`) — superseded by the enacted House bill. |
| Statute sets percentage, not dollars | VA computes and rounds the dollar amounts; VA's published cells differ from 2026 × 1.036 in 101 of 120 household cells (by up to $2.62, excluding the anomaly), so the former projection was **not** exact. |
| Projection helper | `src/lib/projection.ts` is kept for future years before VA publishes; it is no longer used by the app. |

## 38 CFR §§ 4.25 and 4.26

| Item | Detail |
|---|---|
| § 4.25 source | https://www.ecfr.gov/current/title-38/chapter-I/part-4/subpart-A/section-4.25 (eCFR renderer API, retrieved 2026-11-18) — `docs/evidence/ecfr-38cfr4.25-retrieved-2026-11-18.html` (sha256 `429e73f1…a93a5`) |
| Table I | 76 rows (19–94) × 9 columns (10–90) = **684 cells**, parsed into `src/data/combinedRatingsTable.ts`; test asserts all 684 against the snapshot |
| Formula equivalence | Every one of the 684 cells equals `round_half_up(a + b(100 − a)/100)`; used only for values outside the printed table (e.g. 10 with 10, bilateral values like 21) |
| § 4.26 source | https://www.ecfr.gov/current/title-38/chapter-I/part-4/subpart-A/section-4.26 — `docs/evidence/ecfr-38cfr4.26-retrieved-2026-11-18.html` (as amended 88 FR 22917, Apr. 14, 2023, including paragraph (d) exception) |
| Currency check (2026-12-02) | Both eCFR snapshots re-fetched from the eCFR renderer API: **byte-identical** to the 2026-11-18 copies. § 4.25 version history saved (`docs/evidence/ecfr-38cfr4.25-versions-retrieved-2026-12-02.json`): latest content version 2018-04-24. All regulation evidence is sha256-pinned in `src/test/evidence-manifest.test.ts` |
