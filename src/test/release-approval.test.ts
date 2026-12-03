import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { AUDITED_PATHS, checkReleaseApproval, computeSourceHash } from '../../scripts/release-approval.mjs';

const TODAY = '2026-12-15';
const HASH = 'sha256:' + 'ab'.repeat(32);
const OTHER_HASH = 'sha256:' + 'cd'.repeat(32);
const REC = `APPROVED FOR RELEASE — Reviewer: Marcus T. Hill — Date: 2026-12-01 — Source: ${HASH}`;
const doc = (...lines: string[]) => ['# Audit log', '', ...lines, ''].join('\n');
const check = (md: string, reviewer = 'Marcus T. Hill') => checkReleaseApproval(md, reviewer, TODAY, HASH);
const reject = (md: string, reviewer?: string) => {
  const r = check(md, reviewer);
  expect(r.ok).toBe(false);
  return r.ok ? '' : r.reason;
};

describe('release approval gate', () => {
  it('accepts exactly one well-formed record matching the reviewer', () => {
    expect(check(doc('## Sign-off', REC))).toEqual({ ok: true, reviewer: 'Marcus T. Hill', date: '2026-12-01', sourceHash: HASH });
  });
  it('normalizes surrounding whitespace in the supplied reviewer name', () => {
    expect(check(doc(REC), '  Marcus   T. Hill ').ok).toBe(true);
  });

  it('rejects a missing record', () => {
    expect(reject(doc('No approval yet.'))).toMatch(/No approval record/);
  });
  it('rejects a missing reviewer input', () => {
    expect(reject(doc(REC), '')).toMatch(/No reviewer/);
  });

  it('rejects negated approvals anywhere in the document', () => {
    expect(reject(doc(REC, '**Release status: NOT APPROVED.**'))).toMatch(/Negated/);
    expect(reject(doc('NOT APPROVED FOR RELEASE — Reviewer: Marcus T. Hill — Date: 2026-12-01'))).toMatch(/Negated/);
    expect(reject(doc(REC, 'Approval revoked by Marcus T. Hill on 2026-12-02.'))).toMatch(/Negated/);
    expect(reject(doc(REC, 'Release approval withdrawn pending fixes.'))).toMatch(/Negated|Malformed/);
    expect(reject(doc(REC, 'Status: unapproved'))).toMatch(/Negated/);
  });

  it('rejects example-only and placeholder records', () => {
    expect(reject(doc('```', REC, '```'))).toMatch(/No approval record/); // fenced example ignored
    expect(reject(doc('<!-- ' + REC + ' -->'))).toMatch(/No approval record/); // commented example ignored
    expect(reject(doc('APPROVED FOR RELEASE — Reviewer: <your name> — Date: 2026-12-01'), '<your name>')).toMatch(
      /placeholder/,
    );
    expect(reject(doc('APPROVED FOR RELEASE — Reviewer: Example Reviewer — Date: 2026-12-01'), 'Example Reviewer')).toMatch(
      /placeholder/,
    );
    expect(reject(doc('APPROVED FOR RELEASE — Reviewer: Jane Doe — Date: 2026-12-01'), 'Jane Doe')).toMatch(/placeholder/);
  });

  it('rejects quoted, struck-through, prefixed or reworded approval lines', () => {
    expect(reject(doc('`' + REC + '`'))).toMatch(/Malformed/);
    expect(reject(doc('~~' + REC + '~~'))).toMatch(/Malformed/);
    expect(reject(doc('> ' + REC))).toMatch(/Malformed/);
    expect(reject(doc('- ' + REC))).toMatch(/Malformed/);
    expect(reject(doc('Approved for release by Marcus T. Hill'))).toMatch(/Malformed/);
    expect(reject(doc('APPROVED FOR RELEASE — Marcus T. Hill, 2026-12-01'))).toMatch(/Malformed/);
  });

  it('indented examples can never authorize a release (Markdown indented code blocks)', () => {
    const fourSpaces = doc('Example of the format:', '', '    ' + REC);
    const tab = doc('Example of the format:', '', '\t' + REC);
    for (const md of [fourSpaces, tab]) {
      const r = check(md);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.reason).toMatch(/indented/);
    }
    // deeper / mixed indentation and list-nested or non-breaking-space prefixes
    for (const prefix of ['        ', '  \t', ' ', '  ', '   ', '\u00a0']) {
      expect(check(doc(prefix + REC)).ok, JSON.stringify(prefix)).toBe(false);
    }
    expect(check(doc('- item', '    ' + REC)).ok).toBe(false);
  });

  it('an indented example next to a genuine record still blocks (ambiguous document)', () => {
    expect(reject(doc(REC, '', '    ' + REC))).toMatch(/indented/);
    expect(reject(doc('\t' + REC, '', REC))).toMatch(/indented/);
  });

  it('validates the raw line: irregular internal or trailing whitespace is rejected', () => {
    expect(check(doc('APPROVED FOR RELEASE — Reviewer: Marcus  T. Hill — Date: 2026-12-01')).ok).toBe(false);
    expect(check(doc('APPROVED  FOR RELEASE — Reviewer: Marcus T. Hill — Date: 2026-12-01')).ok).toBe(false);
    expect(check(doc(REC + ' ')).ok).toBe(false);
    expect(check(doc(REC + '\t')).ok).toBe(false);
  });

  it('a genuine standalone approval line still works, including with CRLF line endings', () => {
    expect(check(doc('## Sign-off', '', REC, '', 'Notes follow.'))).toEqual({
      ok: true,
      reviewer: 'Marcus T. Hill',
      date: '2026-12-01',
      sourceHash: HASH,
    });
    expect(check(['# Audit', '', REC, ''].join('\r\n')).ok).toBe(true);
  });

  it('rejects mismatched reviewers, including near-misses', () => {
    expect(reject(doc(REC), 'Someone Else')).toMatch(/names "Marcus T. Hill"/);
    expect(reject(doc(REC), 'marcus t. hill')).toMatch(/names/);
    expect(reject(doc(REC), 'Marcus Hill')).toMatch(/names/);
  });

  it('rejects more than one record', () => {
    expect(reject(doc(REC, 'APPROVED FOR RELEASE — Reviewer: Ana Ruiz — Date: 2026-12-02'))).toMatch(/exactly one/);
    expect(reject(doc(REC, REC))).toMatch(/exactly one/);
  });

  it('rejects invalid or future dates', () => {
    expect(reject(doc('APPROVED FOR RELEASE — Reviewer: Marcus T. Hill — Date: 2026-02-30'))).toMatch(/date/);
    expect(reject(doc('APPROVED FOR RELEASE — Reviewer: Marcus T. Hill — Date: 2027-01-01'))).toMatch(/date/);
  });
});

const ROOT = resolve(__dirname, '../..');
const fixture = (name: string) => readFileSync(resolve(__dirname, 'fixtures', name), 'utf8');
const NAME = 'Marcus T. Hill';
const RECORD_LINE = /^APPROVED FOR RELEASE — Reviewer: /;

describe('deployment checker on audit fixtures (independent of the live audit.md state)', () => {
  const unapproved = fixture('audit-awaiting-approval.md');
  const approved = fixture('audit-approved.md');

  it('unapproved audit is rejected for any reviewer', () => {
    for (const name of [NAME, 'Any Reviewer']) {
      const r = checkReleaseApproval(unapproved, name, TODAY, HASH);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.reason).toMatch(/Negated/);
    }
    // even with the status line removed, the fenced example alone authorizes nothing
    const noStatus = unapproved.replace(/^\*\*Release status: NOT APPROVED\.\*\*.*$/m, '');
    expect(checkReleaseApproval(noStatus, NAME, TODAY, HASH)).toMatchObject({ ok: false, reason: expect.stringMatching(/No approval record/) });
  });

  it('valid approved audit is accepted for the recorded reviewer', () => {
    expect(checkReleaseApproval(approved, NAME, TODAY, HASH)).toEqual({ ok: true, reviewer: NAME, date: '2026-12-01', sourceHash: HASH });
    expect(checkReleaseApproval(approved.replace(/\n/g, '\r\n'), NAME, TODAY, HASH).ok).toBe(true);
  });

  it('approved audit is rejected for a mismatched reviewer', () => {
    for (const name of ['Someone Else', 'marcus t. hill', 'Marcus Hill', '']) {
      expect(checkReleaseApproval(approved, name, TODAY, HASH).ok, name).toBe(false);
    }
  });

  it('approved audit with an invalid record is rejected', () => {
    const variants: [string, RegExp][] = [
      [approved.replace('Date: 2026-12-01', 'Date: 2026-02-30'), /date/],
      [approved.replace('Date: 2026-12-01', 'Date: 2027-01-01'), /date/],
      [approved.replace('Reviewer: Marcus T. Hill', 'Reviewer: <your full name>'), /placeholder/],
      [approved.replace('APPROVED FOR RELEASE — Reviewer: Marcus T. Hill', 'APPROVED FOR RELEASE: Marcus T. Hill'), /Malformed/],
      [approved + '\nAPPROVED FOR RELEASE — Reviewer: Ana Ruiz — Date: 2026-12-02\n', /exactly one/],
      [approved + '\nApproval revoked pending fixes.\n', /Negated/],
    ];
    for (const [md, reason] of variants) {
      const r = checkReleaseApproval(md, NAME, TODAY, HASH);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.reason).toMatch(reason);
    }
  });

  it('approved audit whose record is indented (4 spaces or tab) is rejected', () => {
    for (const indent of ['    ', '\t']) {
      const md = approved.replace(/^APPROVED FOR RELEASE — Reviewer: Marcus/m, `${indent}APPROVED FOR RELEASE — Reviewer: Marcus`);
      const r = checkReleaseApproval(md, NAME, TODAY, HASH);
      expect(r).toMatchObject({ ok: false, reason: expect.stringMatching(/indented/) });
    }
  });

  it('the instructions themselves never contain negated approval wording (only the status line does)', () => {
    for (const md of [readFileSync(resolve(ROOT, 'docs/audit.md'), 'utf8'), unapproved, approved]) {
      const negated = md.split('\n').filter((l) => /not\s+approved/i.test(l));
      expect(negated.every((l) => l.startsWith('**Release status: NOT APPROVED.**'))).toBe(true);
    }
  });

  it('fixtures follow the same approval instructions as the live audit.md', () => {
    const live = readFileSync(resolve(ROOT, 'docs/audit.md'), 'utf8');
    const example =
      'APPROVED FOR RELEASE — Reviewer: <your full name> — Date: YYYY-MM-DD — Source: sha256:<64 hex digits printed by: node scripts/release-approval.mjs --hash>';
    for (const md of [live, unapproved, approved]) expect(md).toContain('```text\n' + example + '\n```');
  });
});

describe('live docs/audit.md (three legitimate states: awaiting approval, validly approved for the CURRENT source, or a stale/legacy record the gate rejects)', () => {
  const live = readFileSync(resolve(ROOT, 'docs/audit.md'), 'utf8');
  const unfenced = live.replace(/```[\s\S]*?```/g, '');
  const records = unfenced.split(/\r?\n/).filter((l) => /approved for release/i.test(l));
  const currentHash = computeSourceHash(ROOT);

  it('never lets a record that is not bound to the current source authorize a release', () => {
    if (records.length === 0) {
      expect(live).toMatch(/Release status: NOT APPROVED/);
      expect(checkReleaseApproval(live, NAME, undefined, currentHash).ok).toBe(false);
    } else {
      expect(records).toHaveLength(1);
      expect(records[0]).toMatch(RECORD_LINE);
      const name = /Reviewer: (.+?) — Date:/.exec(records[0])![1];
      const r = checkReleaseApproval(live, name, undefined, currentHash);
      if (r.ok) {
        expect(records[0]).toContain(currentHash);
      } else {
        // a record that is not current must be rejected for a source-binding reason and be labelled stale in the file
        expect(r.reason).toMatch(/Legacy approval record|Stale approval/);
        expect(live).toMatch(/LEGACY record|STALE record/);
      }
    }
  });

  it('the documented procedure applied to the live audit.md yields a valid approval for the current source (prose never self-blocks)', () => {
    const withoutStatusOrRecord = live
      .split('\n')
      // exactly what the instructions say: delete ONLY the bold status line (and any prior record)
      .filter((l) => !l.startsWith('**Release status: NOT APPROVED.**') && !RECORD_LINE.test(l))
      .join('\n');
    const line = `APPROVED FOR RELEASE — Reviewer: ${NAME} — Date: 2026-12-01 — Source: ${currentHash}`;
    expect(checkReleaseApproval(withoutStatusOrRecord + `\n${line}\n`, NAME, TODAY, currentHash)).toEqual({
      ok: true,
      reviewer: NAME,
      date: '2026-12-01',
      sourceHash: currentHash,
    });
    expect(checkReleaseApproval(withoutStatusOrRecord + `\n\n    ${line}\n`, NAME, TODAY, currentHash).ok).toBe(false);
  });
});

describe('source binding (VP-001): an approval is valid only for the exact audited source', () => {
  it('rejects the legacy format with no Source (the 2026-11-18 style record)', () => {
    const legacy = 'APPROVED FOR RELEASE — Reviewer: Marcus T. Hill — Date: 2026-11-18';
    expect(reject(doc(legacy))).toMatch(/Legacy approval record/);
  });
  it('rejects an approval whose Source is a different hash (stale)', () => {
    const stale = `APPROVED FOR RELEASE — Reviewer: Marcus T. Hill — Date: 2026-11-18 — Source: ${OTHER_HASH}`;
    expect(reject(doc(stale))).toMatch(/Stale approval/);
  });
  it('accepts only an exact hash match', () => {
    expect(check(doc(REC)).ok).toBe(true);
    expect(checkReleaseApproval(doc(REC), 'Marcus T. Hill', TODAY, OTHER_HASH).ok).toBe(false);
  });
  it('rejects malformed Source values', () => {
    for (const bad of ['sha256:abc', 'sha256:' + 'AB'.repeat(32), 'sha1:' + 'ab'.repeat(20), 'sha256:' + 'ab'.repeat(33), '']) {
      expect(check(doc(`APPROVED FOR RELEASE — Reviewer: Marcus T. Hill — Date: 2026-12-01 — Source: ${bad}`)).ok, bad).toBe(false);
    }
  });
  it('refuses to approve anything when no current source hash is supplied or it is malformed', () => {
    expect(checkReleaseApproval(doc(REC), 'Marcus T. Hill', TODAY).ok).toBe(false);
    expect(checkReleaseApproval(doc(REC), 'Marcus T. Hill', TODAY, 'sha256:xyz').ok).toBe(false);
  });
});

describe('computeSourceHash (deterministic, excludes the approval record, sensitive to every audited file)', () => {
  const make = () => {
    const d = mkdtempSync(resolve(tmpdir(), 'vp-hash-'));
    for (const [f, c] of Object.entries({
      'src/App.tsx': 'export const a = 1;\n',
      'src/data/rates2027.ts': 'export const R = 1;\n',
      'scripts/release-approval.mjs': '// gate\n',
      '.github/workflows/deploy.yml': 'name: x\n',
      'docs/evidence/va.json': '{"a":1}\n',
      'docs/rate-sources.md': '# sources\n',
      'docs/audit.md': '# audit\n',
      'index.html': '<html></html>\n',
      'package.json': '{}\n',
      'package-lock.json': '{}\n',
      'tsconfig.json': '{}\n',
      'vite.config.ts': 'export default {};\n',
    })) {
      mkdirSync(resolve(d, f, '..'), { recursive: true });
      writeFileSync(resolve(d, f), c);
    }
    return d;
  };
  it('has the documented audited paths and a stable sha256 format', () => {
    expect(AUDITED_PATHS).toContain('src');
    expect(AUDITED_PATHS).toContain('scripts');
    expect(AUDITED_PATHS).toContain('docs/evidence');
    expect(AUDITED_PATHS).not.toContain('docs/audit.md');
    expect(computeSourceHash(make())).toMatch(/^sha256:[0-9a-f]{64}$/);
  });
  it('is deterministic and independent of line endings', () => {
    const a = make();
    const b = make();
    expect(computeSourceHash(a)).toBe(computeSourceHash(b));
    writeFileSync(resolve(b, 'src/App.tsx'), 'export const a = 1;\r\n');
    expect(computeSourceHash(b)).toBe(computeSourceHash(a));
  });
  it('is NOT changed by editing docs/audit.md (the approval record file), so the record cannot be circular', () => {
    const d = make();
    const before = computeSourceHash(d);
    writeFileSync(resolve(d, 'docs/audit.md'), `# audit\n\nAPPROVED FOR RELEASE — Reviewer: A B — Date: 2026-12-01 — Source: ${before}\n`);
    expect(computeSourceHash(d)).toBe(before);
  });
  it('changes when any audited application, evidence, gate, workflow, config or lockfile content changes', () => {
    const base = computeSourceHash(make());
    for (const f of ['src/App.tsx', 'src/data/rates2027.ts', 'scripts/release-approval.mjs', '.github/workflows/deploy.yml', 'docs/evidence/va.json', 'docs/rate-sources.md', 'index.html', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts']) {
      const d = make();
      writeFileSync(resolve(d, f), 'CHANGED\n');
      expect(computeSourceHash(d), f).not.toBe(base);
    }
  });
  it('changes when an audited file is added or removed', () => {
    const base = computeSourceHash(make());
    const added = make();
    writeFileSync(resolve(added, 'src/New.ts'), 'x\n');
    expect(computeSourceHash(added)).not.toBe(base);
    const removed = make();
    rmSync(resolve(removed, 'src/App.tsx'));
    expect(computeSourceHash(removed)).not.toBe(base);
  });
  it('end to end: an approval recorded for one source is rejected after a source change, and accepted for the unchanged source', () => {
    const d = make();
    const h1 = computeSourceHash(d);
    const record = `APPROVED FOR RELEASE — Reviewer: Marcus T. Hill — Date: 2026-12-01 — Source: ${h1}`;
    expect(checkReleaseApproval(doc(record), 'Marcus T. Hill', TODAY, h1).ok).toBe(true);
    writeFileSync(resolve(d, 'src/data/rates2027.ts'), 'export const R = 2;\n');
    const h2 = computeSourceHash(d);
    expect(h2).not.toBe(h1);
    expect(checkReleaseApproval(doc(record), 'Marcus T. Hill', TODAY, h2)).toMatchObject({ ok: false, reason: expect.stringMatching(/Stale approval/) });
  });
});

describe('deploy workflow', () => {
  it('deploy.yml is manual, main-only, and runs the approval checker before building', () => {
    const wf = readFileSync(resolve(ROOT, '.github/workflows/deploy.yml'), 'utf8');
    expect(wf).toMatch(/^on:\n  workflow_dispatch:/m);
    expect(wf).not.toMatch(/^\s+(push|pull_request|schedule):/m);
    expect(wf).toContain('"$GITHUB_REF" != "refs/heads/main"');
    expect(wf).toContain("if: github.ref == 'refs/heads/main'");
    const gate = wf.indexOf('node scripts/release-approval.mjs docs/audit.md "$REVIEWER"');
    expect(gate).toBeGreaterThan(0);
    expect(gate).toBeLessThan(wf.indexOf('npm test'));
    expect(gate).toBeLessThan(wf.indexOf('npm run build'));
    expect(wf).toContain('REVIEWER: ${{ inputs.reviewer }}'); // passed via env, never interpolated into the script
  });
  it('the deploy gate recomputes the source hash at deploy time (the script hashes the checked-out files)', () => {
    const script = readFileSync(resolve(ROOT, 'scripts/release-approval.mjs'), 'utf8');
    expect(script).toContain('const root = process.cwd();');
    expect(script).toContain('currentSource(root)'); // verifies the manifest against the files before any hash is trusted
    expect(script).toContain("checkReleaseApproval(readFileSync(file, 'utf8'), reviewer, undefined, src.hash)");
  });
  it('CI runs the full test suite (including these gate tests) and prints the approval status without failing PRs', () => {
    const ci = readFileSync(resolve(ROOT, '.github/workflows/ci.yml'), 'utf8');
    expect(ci).toContain('npm test');
    expect(ci).toContain('node scripts/release-approval.mjs --verify-manifest');
    expect(ci).toContain('node scripts/release-approval.mjs --status docs/audit.md');
  });
});
