# Official rate provenance ledger

## 2026 VA disability compensation rates — OFFICIAL

| Field | Value |
|---|---|
| Source URL (2026 archive) | https://www.va.gov/disability/compensation-rates/veteran-rates/past-rates-2026/ |
| Effective date (stated on page) | December 1, 2025 |
| Page "Last updated" | **December 2, 2026** (saved byte snapshot `va-veteran-rates-2026-past-rates-retrieved-2026-12-02.html`). Conflicting observation kept: a Chrome read of the live archive page on 2026-12-02 displayed December 1, 2026 |
| Verified against the live archive page | 2026-12-02 — all 122 cells, 0 mismatches (`docs/evidence/va-live-readings-2026-12-02.json`) |
| Original snapshot | 2026-11-18, taken from the then-current page https://www.va.gov/disability/compensation-rates/veteran-rates/ (HTTP 200, 93,785 bytes; page "Last updated" then November 2, 2026) |
| Saved snapshot | `docs/evidence/va-veteran-rates-2026-retrieved-2026-11-18.html` (sha256 `edf7b243d2ecedbfb9d1d5aed3728fcd36b18e6fe8707fdc90dab0029c0d9ffe`) |
| Extraction | Cells parsed programmatically from the page's `<va-table>` / `<va-table-row>` markup (no manual retyping) into integer cents in `src/data/rates2026.ts` |
| Verification | `src/test/rates-vs-snapshot.test.ts` re-parses the snapshot with an independent parser and asserts all **122** populated cells; the duplicated Spouse A&A rows in the no-children and with-children tables were confirmed identical |
| 2027 table on page? | No. Page shows no "Effective December 1, 2026" table as of retrieval |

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

## 2027 VA disability compensation rates — OFFICIAL (on VA.gov as of 2026-12-02)

| Field | Value |
|---|---|
| Source URL (current page) | https://www.va.gov/disability/compensation-rates/veteran-rates/ |
| Effective date (stated on page) | December 1, 2026 (both the 10%–20% and 30%–100% sections) |
| Page "Last updated" | **December 2, 2026** (saved byte snapshot `va-veteran-rates-2027-retrieved-2026-12-02.html`; also reported by a text fetch and the independent auditor). Conflicting observation kept in `docs/evidence/va-live-readings-2026-12-02.json` and `docs/audit.md`: a Chrome read at 2026-12-02T21:22Z displayed December 1, 2026 |
| Retrieved / verified | 2026-12-02. First read through a text-extraction fetch tool (one session received HTTP 403 from va.gov; a later session downloaded the page directly — see Evidence), then **compared cell-by-cell against the live page in the owner's Chrome: 0 mismatches** (all 122 cells; VA's worked example $2,452.55 also matches) |
| Evidence | **Byte snapshot:** `docs/evidence/va-veteran-rates-2027-retrieved-2026-12-02.html` — downloaded directly from VA.gov on 2026-12-02 (HTTP 200, 95,074 bytes, sha256 `0930b08408a4d5a64e7646f1b2863e7ddddcbae876a55653241d775d70ef74ce`); its "Last updated" line reads December 2, 2026. Also `docs/evidence/va-live-readings-2026-12-02.json` (raw table text read in Chrome) and `docs/evidence/va-veteran-rates-2027-transcribed-2026-12-02.md` |
| Verification | `src/test/official-snapshots.test.ts` parses VA's `<va-table>` markup in the byte snapshot and asserts all **122** populated cells (0 mismatches), the repeated A&A rows, VA's $2,452.55 worked example and the 80% anomaly value; `src/test/rates-2027.test.ts` asserts the same cells against the transcription plus row-structure checks |
| Cross-check | Secondary report (recordinglaw.com, 2026-12-02) lists the same values for every cell it prints; all 120 household cells are above 2026 and within $3 of 2026 × 1.036, except the anomaly below |
| **Known anomaly** | 80% "With 1 parent (no spouse or children)" is **$2,383.83 on the live VA page** (confirmed). Every other 2027 row implies one parent adds $146.00 at 80%, i.e. $2,323.83 (+$60.00); likely a VA typo. Stored **as published**; listed in `KNOWN_VA_ANOMALIES`. If VA corrects its page, update the cell and the evidence. |

### Law and COLA

| Item | Detail |
|---|---|
| SSA COLA | 3.6%, announced October 14, 2026 — https://www.ssa.gov/news/en/press/releases/2026-10-14.html (sandbox blocked by ssa.gov; confirmed by the reviewer 2026-11-18) |
| Enacting law | **Public Law 119-149** (H.R. 8552), Veterans' Compensation Cost-of-Living Adjustment Act of 2026. **Signed November 23, 2026**; effective December 1, 2026; increases §1114/§1115 amounts by the SSA percentage. Primary sources: White House signing notice https://www.whitehouse.gov/briefings-statements/2026/11/congressional-bills-h-r-1550-h-r-4930-and-h-r-8552-signed-into-law/ ; GovInfo https://www.govinfo.gov/content/pkg/HOB-2026/html/HOB-2026-hr8552.htm (enrolled, Public Law 119-149, approved November 23, 2026); National Archives https://www.archives.gov/federal-register/laws/current.html (lists Public Law 119-149 = H.R. 8552). Also in `COLA_LAW_2026`, `src/data/provenance.ts`. Introduced 2026-04-28 (govinfo.gov BILLS-119hr8552ih). |
| Earlier note | This file previously cited pending bill S. 4487 (same title, introduced 2026-05-11, `docs/evidence/S4487-introduced-2026-05-11.pdf`). |
| Statute sets percentage, not dollars | VA computes and rounds the dollar amounts; VA's published cells differ from 2026 × 1.036 in 101 of 120 household cells (by up to $2.62, excluding the anomaly), so the former projection was **not** exact. |
| Projection helper | `src/lib/projection.ts` is kept for future years before VA publishes; no app module imports it (enforced by `src/test/provenance.test.ts`). |

### Three different dates (do not conflate)

| Kind | 2026 table | 2027 table |
|---|---|---|
| Rates effective | December 1, 2025 | December 1, 2026 |
| VA page "Last updated" (per saved snapshots) | December 2, 2026 | December 2, 2026 |
| Checked by us against VA.gov | December 2, 2026 | December 2, 2026 |

All three live in `src/data/provenance.ts`; the UI, summary, Sources page and tests read from there.

## 38 CFR §§ 4.25 and 4.26

| Item | Detail |
|---|---|
| § 4.25 source | https://www.ecfr.gov/current/title-38/chapter-I/part-4/subpart-A/section-4.25 (eCFR renderer API, retrieved 2026-11-18) — `docs/evidence/ecfr-38cfr4.25-retrieved-2026-11-18.html` (sha256 `429e73f1…a93a5`) |
| Table I | 76 rows (19–94) × 9 columns (10–90) = **684 cells**, parsed into `src/data/combinedRatingsTable.ts`; test asserts all 684 against the snapshot |
| Formula equivalence | Every one of the 684 cells equals `round_half_up(a + b(100 − a)/100)`; used only for values outside the printed table (e.g. 10 with 10, bilateral values like 21) |
| § 4.26 source | https://www.ecfr.gov/current/title-38/chapter-I/part-4/subpart-A/section-4.26 — `docs/evidence/ecfr-38cfr4.26-retrieved-2026-11-18.html` (as amended 88 FR 22917, Apr. 14, 2023, including paragraph (d) exception) |

## Byte snapshots added 2026-12-02 (evidence strengthening)

| File | Source | sha256 | Verified by |
|---|---|---|---|
| `va-veteran-rates-2027-retrieved-2026-12-02.html` | https://www.va.gov/disability/compensation-rates/veteran-rates/ | `0930b084…f74ce` | `official-snapshots.test.ts` — 2027 table 122/122 |
| `va-veteran-rates-2026-past-rates-retrieved-2026-12-02.html` | https://www.va.gov/disability/compensation-rates/veteran-rates/past-rates-2026/ | `a44fd8cb…02f65` | `official-snapshots.test.ts` — 2026 table 122/122, identical to the 2026-11-18 snapshot |
| `HR8552-enrolled-retrieved-2026-12-02.htm` / `.pdf` | https://www.govinfo.gov/content/pkg/BILLS-119hr8552enr/ | `f1969871…a64a59` / `5db6326b…bc0806` | `evidence-manifest.test.ts` — title, Dec 1, 2026 effective date, §1114 / §1115(1), SSA percentage |
| `ecfr-38cfr4.25-versions-retrieved-2026-12-02.json` | eCFR versioner API | `895c357f…222018` | `evidence-manifest.test.ts` — no § 4.25 amendment after 2018-04-24 |

Both eCFR section snapshots were re-fetched on 2026-12-02 and are byte-identical to the 2026-11-18 copies. Every evidence file is sha256-pinned in `src/test/evidence-manifest.test.ts`; a missing or altered file fails by name.

## Release source manifest

`release/source-manifest.json` lists every covered file (application source and tests, public assets, release scripts and workflows, required evidence, configuration, audit tooling) with its SHA-256; the source hash that a release approval names is derived from that list. Coverage rules, the REQUIRED file list and what is ignored (logs, screenshots, regenerated browser output, `docs/audit.md`) are documented at the top of `scripts/source-manifest.mjs`. Verify without Git: `node scripts/release-approval.mjs --verify-manifest`.
