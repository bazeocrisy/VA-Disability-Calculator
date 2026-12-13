#!/usr/bin/env python3
"""Independent extraction of 38 CFR 4.25 Table I from the saved eCFR HTML.

Reads docs/evidence/ecfr-38cfr4.25-retrieved-2026-11-18.html (sha256 429e73f1...) only.
Imports nothing from src/. Writes audit/ecfr-table-I.csv (row,col,value) and checks that
every printed cell equals round_half_up(a + b*(100-a)/100) using integer arithmetic.
"""
import csv, html, pathlib, re, hashlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
p = ROOT / "docs/evidence/ecfr-38cfr4.25-retrieved-2026-11-18.html"
raw = p.read_bytes()
assert hashlib.sha256(raw).hexdigest().startswith("429e73f164fc1f0f"), "evidence file changed"
s = raw.decode("utf8")
table = s[s.index("<table"):s.index("</table>")]
rows = re.findall(r"<tr.*?</tr>", table, re.S)
cell = lambda t: html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
head = [cell(c) for c in re.findall(r"<th.*?</th>", rows[0], re.S)]
cols = [int(x) for x in head if x.isdigit()]
assert cols == [10, 20, 30, 40, 50, 60, 70, 80, 90], cols
out, n, bad = [], 0, 0
for r in rows[1:]:
    cs = [cell(c) for c in re.findall(r"<t[hd].*?</t[hd]>", r, re.S)]
    if not cs or not cs[0].isdigit(): continue
    a = int(cs[0]); vals = cs[1:]
    for col, v in zip(cols, vals):
        if v == "": continue
        v = int(v); n += 1
        out.append((a, col, v))
        if v != (100 * a + col * (100 - a) + 50) // 100: bad += 1
with open(ROOT / "audit/ecfr-table-I.csv", "w", newline="") as f:
    w = csv.writer(f, lineterminator="\n"); w.writerow(["row", "col", "value"]); w.writerows(out)
print(f"{n} printed cells; {bad} differ from the efficiency formula")
rowsn = sorted({a for a, _, _ in out}); print("rows", rowsn[0], "-", rowsn[-1], f"({len(rowsn)} rows)")
sys.exit(1 if bad else 0)
