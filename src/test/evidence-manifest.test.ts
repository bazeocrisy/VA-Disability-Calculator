import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyBilateralFactor, calculateCombinedRating, combinePair } from '../lib/combined';

/**
 * Primary evidence the regression suites depend on. Each file must be present and byte-identical to what was
 * retrieved; a missing or altered file fails here with a clear message instead of an obscure parse error.
 */
const EVIDENCE_DIR = resolve(__dirname, '../../docs/evidence');
const MANIFEST: Record<string, { sha256: string; usedBy: string }> = {
  'ecfr-38cfr4.25-retrieved-2026-11-18.html': {
    sha256: '429e73f164fc1f0f6bbcb61327c85e4f5b58eba48fdfee25b19a2beac32f93a5',
    usedBy: 'combined.test.ts (all 684 Table I cells), this file',
  },
  'ecfr-38cfr4.26-retrieved-2026-11-18.html': {
    sha256: 'b9212c58d500ec9e90558654be338c518181ca506b43043b7825a18063a04a9b',
    usedBy: 'this file (§ 4.26 text and its worked example), combined.test.ts bilateral cases',
  },
  'ecfr-38cfr4.25-versions-retrieved-2026-12-02.json': {
    sha256: '895c357f0614f2a7dd10141c66649ba468ea17250ec168ac6d4dc2a9ad222018',
    usedBy: 'this file (no § 4.25 amendment since 2018-04-24)',
  },
  'va-veteran-rates-2026-retrieved-2026-11-18.html': {
    sha256: 'edf7b243d2ecedbfb9d1d5aed3728fcd36b18e6fe8707fdc90dab0029c0d9ffe',
    usedBy: 'rates-vs-snapshot.test.ts, compensation.test.ts oracle, official-snapshots.test.ts',
  },
  'va-veteran-rates-2026-past-rates-retrieved-2026-12-02.html': {
    sha256: 'a44fd8cbd0103e09e9886f9c86fe6143715eef9bf176a63ab4dab32740302f65',
    usedBy: 'official-snapshots.test.ts',
  },
  'va-veteran-rates-2027-retrieved-2026-12-02.html': {
    sha256: '0930b08408a4d5a64e7646f1b2863e7ddddcbae876a55653241d775d70ef74ce',
    usedBy: 'official-snapshots.test.ts',
  },
  'va-veteran-rates-2027-transcribed-2026-12-02.md': {
    sha256: 'b7060d6b964c89686f10db55f0e5192f8d2ce6e2afe77addb6ebdbcf4d385cbb',
    usedBy: 'rates-2027.test.ts, official-snapshots.test.ts (secondary record)',
  },
  'va-live-readings-2026-12-02.json': {
    sha256: '10ab0d8f47a38d7d13d14ccdbd2625d012ad348801991599530983bdfba82fd0',
    usedBy: 'provenance.test.ts, independent-matrix.test.ts, audit/independent_oracle.py',
  },
  'HR8552-enrolled-retrieved-2026-12-02.htm': {
    sha256: 'f19698714bd54e78086cc9aeae29af3d740f7ee4be4a49e28c26f56193a64a59',
    usedBy: 'this file (enacted COLA text)',
  },
  'HR8552-enrolled-retrieved-2026-12-02.pdf': {
    sha256: '5db6326b1c42bfed42728dc776603642f427394e86e61303c4e7ddc357bc0806',
    usedBy: 'documentation (same act, PDF)',
  },
  'S4487-introduced-2026-05-11.pdf': {
    sha256: '67e76c6405e03c90becb386234df378bf5eef8e8f7642acea6e77f7d8128f13d',
    usedBy: 'documentation (superseded companion bill)',
  },
};

// A missing file reads as empty so the manifest test below reports it by name (instead of a collection error).
const read = (f: string) => (existsSync(resolve(EVIDENCE_DIR, f)) ? readFileSync(resolve(EVIDENCE_DIR, f)) : Buffer.alloc(0));
const text = (f: string) =>
  read(f)
    .toString('utf8')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[#\w]+;/g, (e) => ({ '&amp;': '&', '&#8220;': '“', '&#8221;': '”', '&sect;': '§' })[e] ?? ' ')
    .replace(/\s+/g, ' ')
    .replace(/([([])\s+/g, '$1') // tags stripped from '(<em>a</em>)' leave '( a )'
    .replace(/\s+([)\],.])/g, '$1');

describe('evidence manifest', () => {
  for (const [file, { sha256, usedBy }] of Object.entries(MANIFEST)) {
    it(`${file} is present and unaltered (used by ${usedBy})`, () => {
      expect(existsSync(resolve(EVIDENCE_DIR, file)), `missing evidence file docs/evidence/${file}`).toBe(true);
      expect(createHash('sha256').update(read(file)).digest('hex')).toBe(sha256);
    });
  }
});

describe('38 CFR § 4.26 evidence matches the implemented bilateral rules', () => {
  const t = text('ecfr-38cfr4.26-retrieved-2026-11-18.html');
  it('contains the operative text of the section and paragraphs (a)–(d)', () => {
    expect(t).toContain('4.26 Bilateral factor');
    expect(t).toMatch(/10 percent of this value will be added \(i\.e\., not combined\)/);
    expect(t).toMatch(/\(a\) Definitions\./);
    expect(t).toMatch(/\(b\) Procedure for four affected extremities\./);
    expect(t).toMatch(/\(c\) Applicability\. The bilateral factor is not applicable unless there is partial disability of compensable degree in each of 2 paired extremities/);
    expect(t).toMatch(/\(d\) Exception\..*most favorable to the veteran/);
    expect(t).toContain('88 FR 22917, Apr. 14, 2023');
  });
  it("reproduces the section's own worked example: 60, 20, and bilateral 10/10 → 60, 21, 20 → 68 → 74 → 70", () => {
    expect(t).toMatch(/the order of severity would be 60, 21 and 20\. The 60 and 21 combine to 68 percent and the 68 and 20 combine to 74 percent, converted to 70 percent/);
    expect(applyBilateralFactor(combinePair(10, 10).value)).toBe(21);
    const r = calculateCombinedRating([
      { id: 'a', rating: 60 },
      { id: 'b', rating: 20 },
      { id: 'c', rating: 10, extremity: 'leg', side: 'left' },
      { id: 'd', rating: 10, extremity: 'leg', side: 'right' },
    ]);
    expect([r.bilateralValue, r.combinedValue, r.finalRating]).toEqual([21, 74, 70]);
  });
});

describe('38 CFR § 4.25 evidence', () => {
  const t = text('ecfr-38cfr4.25-retrieved-2026-11-18.html');
  it("contains the rounding rule and the section's worked examples, which the code reproduces", () => {
    expect(t).toMatch(/combined values ending in 5 will be adjusted upward/);
    expect(t).toMatch(/50 percent disability and a 30 percent disability, the combined value will be found to be 65 percent/);
    expect(t).toMatch(/60 percent, 40 percent, and 20 percent/);
    expect(calculateCombinedRating([{ id: 'a', rating: 50 }, { id: 'b', rating: 30 }]).finalRating).toBe(70);
    const r = calculateCombinedRating([{ id: 'a', rating: 60 }, { id: 'b', rating: 40 }, { id: 'c', rating: 20 }]);
    expect([r.combinedValue, r.finalRating]).toEqual([81, 80]);
  });
  it('eCFR version history shows no amendment after 2018-04-24 (retrieved 2026-12-02)', () => {
    const v = JSON.parse(read('ecfr-38cfr4.25-versions-retrieved-2026-12-02.json').toString('utf8') || '{"content_versions":[]}').content_versions as { date: string }[];
    expect(v.length).toBeGreaterThan(0);
    expect(v.map((x) => x.date).sort().at(-1)).toBe('2018-04-24');
  });
});

describe('enacted COLA act text', () => {
  it('H.R. 8552 enrolled text: title, December 1, 2026 effective date, SSA percentage, §§ 1114 and 1115(1)', () => {
    const t = text('HR8552-enrolled-retrieved-2026-12-02.htm');
    expect(t).toMatch(/Veterans' Compensation Cost-of- ?Living Adjustment Act of 2026/);
    expect(t).toMatch(/Effective on December 1, 2026, the Secretary of Veterans Affairs shall increase/);
    expect(t).toMatch(/section 1114 of title 38/);
    expect(t).toMatch(/section 1115\(1\)/);
    expect(t).toMatch(/same percentage as the percentage by which benefit amounts payable under title II of the Social Security Act/);
  });
});
