#!/usr/bin/env python3
"""Independent oracle for the VeteranPay household matrix.

Reads ONLY the raw VA.gov table text captured from the live pages
(docs/evidence/va-live-readings-2026-12-02.json) and applies the calculation method
printed on VA's veteran-rates page. It imports nothing from the application and
never reads src/data. Output: audit/independent-household-matrix.csv

Matrix: 10 ratings x spouse(2) x spouse A&A(2) x parents(3) x children<18 (0..15)
        x school children 18-23 (0..15) = 30,720 scenarios per rate year.
Statuses: ok | invalid (A&A without spouse) | unsupported (children exist but none under 18, at 30%+).
"""
import csv, json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
ev = json.load(open(ROOT / "docs/evidence/va-live-readings-2026-12-02.json"))
NUM = re.compile(r"\d{1,3}(?:,\d{3})*\.\d{2}")

def cents(tok):
    d, c = tok.replace(",", "").split(".")
    return int(d) * 100 + int(c)

def grid(page, idx, rows, cols):
    vals = [cents(t) for t in NUM.findall(page["tables"][str(idx)])]
    assert len(vals) == rows * cols, (idx, len(vals))
    return [vals[r * cols:(r + 1) * cols] for r in range(rows)]

def load(year):
    p = ev["pages"][str(year)]
    low = [cents(t) for t in NUM.findall(p["tables"]["0"])]            # 10%, 20%
    lo = grid(p, 1, 6, 4); aa_lo = grid(p, 2, 1, 4)[0]                   # 30-60
    hi = grid(p, 3, 6, 4); aa_hi = grid(p, 4, 1, 4)[0]                   # 70-100
    clo = grid(p, 5, 6, 4); add_lo = grid(p, 6, 3, 4)                    # 30-60 with child
    chi = grid(p, 7, 6, 4); add_hi = grid(p, 8, 3, 4)                    # 70-100 with child
    assert add_lo[2] == aa_lo and add_hi[2] == aa_hi, "A&A rows must repeat"
    R = {10: {"flat": low[0]}, 20: {"flat": low[1]}}
    for i, r in enumerate((30, 40, 50, 60)):
        R[r] = {"no": [x[i] for x in lo], "ch": [x[i] for x in clo], "add": [x[i] for x in add_lo]}
    for i, r in enumerate((70, 80, 90, 100)):
        R[r] = {"no": [x[i] for x in hi], "ch": [x[i] for x in chi], "add": [x[i] for x in add_hi]}
    return R

# Row order on VA's page: [alone, spouse, spouse+1p, spouse+2p, 1p, 2p]
def row_index(spouse, parents):
    if spouse: return {0: 1, 1: 2, 2: 3}[parents]
    return {0: 0, 1: 4, 2: 5}[parents]

# with-child table row order: [child, child+spouse, +1p, +2p, child+1p, child+2p]
def child_row_index(spouse, parents):
    return row_index(spouse, parents)

def expected(R, rating, spouse, aa, parents, u18, school):
    if aa and not spouse:
        return "invalid", ""
    if rating in (10, 20):
        return "ok", R[rating]["flat"]
    kids = u18 + school
    if kids > 0 and u18 == 0:
        return "unsupported", ""
    r = R[rating]
    if kids == 0:
        total = r["no"][row_index(spouse, parents)]
    else:
        total = r["ch"][child_row_index(spouse, parents)]
        total += r["add"][0] * max(0, u18 - 1) + r["add"][1] * school
    if spouse and aa:
        total += r["add"][2]
    return "ok", total

def main():
    out = ROOT / "audit/independent-household-matrix.csv"
    n = 0
    with open(out, "w", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["year", "rating", "spouse", "aa", "parents", "u18", "school", "status", "monthlyCents"])
        for year in (2026, 2027):
            R = load(year)
            for rating in (10, 20, 30, 40, 50, 60, 70, 80, 90, 100):
                for spouse in (0, 1):
                    for aa in (0, 1):
                        for parents in (0, 1, 2):
                            for u18 in range(16):
                                for school in range(16):
                                    st, c = expected(R, rating, spouse, aa, parents, u18, school)
                                    w.writerow([year, rating, spouse, aa, parents, u18, school, st, c]); n += 1
    print(f"wrote {n} rows ({n // 2} per year) to {out.relative_to(ROOT)}")
    # VA's worked example (70% + spouse + 3 children + spouse A&A), 2027
    st, c = expected(load(2027), 70, 1, 1, 0, 3, 0)
    print("VA worked example 2027:", st, c, "(page states $2,452.55)")
    assert (st, c) == ("ok", 245255)

if __name__ == "__main__":
    sys.exit(main())
