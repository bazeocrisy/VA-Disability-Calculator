# VA 2027 compensation rates — TRANSCRIBED evidence (secondary record)

> **Superseded as primary evidence on 2026-12-02** by the byte snapshot `va-veteran-rates-2027-retrieved-2026-12-02.html` (HTTP 200, sha256 `0930b084…f74ce`). `src/test/official-snapshots.test.ts` confirms every value below appears in that snapshot. The note below that the build sandbox receives HTTP 403 from va.gov was true for the session that wrote this file; a later session retrieved the page directly.

- Source: https://www.va.gov/disability/compensation-rates/veteran-rates/
- Page "Last updated": December 1, 2026 when first read (the page showed December 2, 2026 at snapshot time). Both rate sections headed "Effective December 1, 2026".
- First read 2026-12-02 via a text-extraction web-fetch tool (the build sandbox gets HTTP 403 from va.gov directly).
- **Verified 2026-12-02 against the live page** in the owner's Chrome (Claude in Chrome): every one of the 122 cells below equals the
  value shown by the `va-table` elements on https://www.va.gov/disability/compensation-rates/veteran-rates/ (0 mismatches; the
  "with children" tables' repeated Aid and Attendance rows also match). VA's own worked example on the page (70% + spouse + 3 children
  + spouse A&A = $2,452.55) matches the table values.
- **Limitation:** this is a record of values read from the live page, not a saved copy of the page's HTML.
- The 80% "With 1 parent (no spouse or children)" value (2,383.83) is **what the live page shows**. It is $60.00 above the pattern in
  every other row (one parent adds $146.00 at 80%, which would give 2,323.83), so it may be a VA typo. Reproduced as published.

Rows are `label | 30% | 40% | 50% | 60% | 70% | 80% | 90% | 100%` (VA splits them across 30–60% and 70–100% tables; merged here).

| 10% | 20% |
|---|---|
| 186.92 | 369.50 |

| Row | 30% | 40% | 50% | 60% | 70% | 80% | 90% | 100% |
|---|---|---|---|---|---|---|---|---|
| Veteran alone (no dependents) | 572.36 | 824.49 | 1,173.68 | 1,486.68 | 1,873.55 | 2,177.83 | 2,447.34 | 4,080.37 |
| With spouse (no parents or children) | 640.36 | 915.49 | 1,286.68 | 1,622.68 | 2,032.55 | 2,359.83 | 2,651.34 | 4,307.87 |
| With spouse and 1 parent (no children) | 694.36 | 988.49 | 1,377.68 | 1,731.68 | 2,159.55 | 2,505.83 | 2,815.34 | 4,490.45 |
| With spouse and 2 parents (no children) | 748.36 | 1,061.49 | 1,468.68 | 1,840.68 | 2,286.55 | 2,651.83 | 2,979.34 | 4,673.03 |
| With 1 parent (no spouse or children) | 626.36 | 897.49 | 1,264.68 | 1,595.68 | 2,000.55 | 2,383.83 | 2,611.34 | 4,262.95 |
| With 2 parents (no spouse or children) | 680.36 | 970.49 | 1,355.68 | 1,704.68 | 2,127.55 | 2,469.83 | 2,775.34 | 4,445.53 |
| Veteran with 1 child only (no spouse or parents) | 617.36 | 884.49 | 1,249.68 | 1,577.68 | 1,979.55 | 2,298.83 | 2,583.34 | 4,232.51 |
| With 1 child and spouse (no parents) | 690.36 | 981.49 | 1,370.68 | 1,722.68 | 2,148.55 | 2,492.83 | 2,801.34 | 4,474.47 |
| With 1 child, spouse, and 1 parent | 744.36 | 1,054.49 | 1,461.68 | 1,831.68 | 2,275.55 | 2,638.83 | 2,965.34 | 4,657.05 |
| With 1 child, spouse, and 2 parents | 798.36 | 1,127.49 | 1,552.68 | 1,940.68 | 2,402.55 | 2,784.83 | 3,129.34 | 4,839.63 |
| With 1 child and 1 parent (no spouse) | 671.36 | 957.49 | 1,340.68 | 1,686.68 | 2,106.55 | 2,444.83 | 2,747.34 | 4,415.09 |
| With 1 child and 2 parents (no spouse) | 725.36 | 1,030.49 | 1,431.68 | 1,795.68 | 2,233.55 | 2,590.83 | 2,911.34 | 4,597.67 |
| Each additional child under age 18 | 33.00 | 45.00 | 56.00 | 67.00 | 79.00 | 90.00 | 101.00 | 113.04 |
| Each additional child over age 18 in a qualifying school program | 109.00 | 146.00 | 182.00 | 219.00 | 255.00 | 292.00 | 328.00 | 365.14 |
| Spouse receiving Aid and Attendance | 62.00 | 83.00 | 105.00 | 125.00 | 146.00 | 166.00 | 188.00 | 208.66 |
