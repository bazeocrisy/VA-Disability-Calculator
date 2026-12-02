import { describe, expect, it } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { checkReleaseApproval } from '../../scripts/release-approval.mjs';
import { computeReleaseHash, hashEntries } from '../../scripts/release-hash.mjs';

const ROOT = resolve(__dirname, '../..');
const TODAY = '2026-12-15';
const NAME = 'Marcus T. Hill';
const H = 'd40923773b460a70a9dd783e1e9125c9af9baab120e67f593985d65e9d2e0d06'; // sha256('fixture-audited-content')
const H2 = 'a'.repeat(64);
const rec = (name = NAME, date = '2026-12-01', hash = H) =>
  `APPROVED FOR RELEASE — Reviewer: ${name} — Date: ${date} — Source-SHA256: ${hash}`;
const REC = rec();
const LEGACY_NOV18 = 'APPROVED FOR RELEASE — Reviewer: bazeocrisy — Date: 2026-11-18';
const doc = (...lines: string[]) => ['# Audit log', '', ...lines, ''].join('\n');
const check = (md: string, reviewer = NAME, sourceHash = H) => checkReleaseApproval(md, reviewer, { sourceHash, today: TODAY });
const reject = (md: string, reviewer?: string, sourceHash?: string) => {
  const r = check(md, reviewer, sourceHash);
  expect(r.ok).toBe(false);
  return r.ok ? '' : r.reason;
};

describe('release approval gate — record rules', () => {
  it('accepts exactly one well-formed record matching the reviewer AND the deployed content hash', () => {
    expect(check(doc('## Sign-off', REC))).toEqual({ ok: true, reviewer: NAME, date: '2026-12-01', sourceHash: H });
    expect(check(doc(REC), '  Marcus   T. Hill ').ok).toBe(true);
  });
  it('rejects a missing record, a missing reviewer, and a missing/invalid deployed-content hash', () => {
    expect(reject(doc('No approval yet.'))).toMatch(/No approval record/);
    expect(reject(doc(REC), '')).toMatch(/No reviewer/);
    for (const bad of [undefined, '', 'abc', H.toUpperCase(), H + '0']) {
      expect(checkReleaseApproval(doc(REC), NAME, { sourceHash: bad as unknown as string, today: TODAY }).ok).toBe(false);
    }
  });
  it('rejects negated approvals anywhere in the document', () => {
    expect(reject(doc(REC, '**Release status: NOT APPROVED.**'))).toMatch(/Negated/);
    expect(reject(doc('NOT ' + REC))).toMatch(/Negated/);
    expect(reject(doc(REC, 'Approval revoked by Marcus T. Hill on 2026-12-02.'))).toMatch(/Negated/);
    expect(reject(doc(REC, 'Release approval withdrawn pending fixes.'))).toMatch(/Negated|Malformed/);
    expect(reject(doc(REC, 'Status: unapproved'))).toMatch(/Negated/);
  });
  it('rejects example-only and placeholder records', () => {
    expect(reject(doc('```', REC, '```'))).toMatch(/No approval record/);
    expect(reject(doc('<!-- ' + REC + ' -->'))).toMatch(/No approval record/);
    expect(reject(doc(rec('<your name>')), '<your name>')).toMatch(/placeholder/);
    expect(reject(doc(rec('Example Reviewer')), 'Example Reviewer')).toMatch(/placeholder/);
    expect(reject(doc(rec('Jane Doe')), 'Jane Doe')).toMatch(/placeholder/);
    expect(reject(doc(REC.replace(H, '<hash from step 1>')))).toMatch(/Malformed/);
  });
  it('rejects quoted, struck-through, prefixed or reworded approval lines', () => {
    for (const md of ['`' + REC + '`', '~~' + REC + '~~', '> ' + REC, '- ' + REC, 'Approved for release by Marcus T. Hill']) {
      expect(reject(doc(md))).toMatch(/Malformed|indented/);
    }
  });
  it('indented examples (4 spaces, tab, any leading whitespace, list-nested) can never authorize a release', () => {
    for (const prefix of ['    ', '\t', '        ', '  \t', ' ', '  ', '   ', ' ']) {
      expect(reject(doc('Example:', '', prefix + REC))).toMatch(/indented/);
    }
    expect(check(doc('- item', '    ' + REC)).ok).toBe(false);
    expect(reject(doc(REC, '', '    ' + REC))).toMatch(/indented/);
  });
  it('validates the raw line: irregular internal or trailing whitespace is rejected; CRLF is fine', () => {
    expect(check(doc(rec('Marcus  T. Hill'))).ok).toBe(false);
    expect(check(doc(REC.replace('APPROVED FOR', 'APPROVED  FOR'))).ok).toBe(false);
    expect(check(doc(REC + ' ')).ok).toBe(false);
    expect(check(doc(REC + '\t')).ok).toBe(false);
    expect(check(['# Audit', '', REC, ''].join('\r\n')).ok).toBe(true);
  });
  it('rejects mismatched reviewers, including near-misses', () => {
    expect(reject(doc(REC), 'Someone Else')).toMatch(/names "Marcus T. Hill"/);
    expect(reject(doc(REC), 'marcus t. hill')).toMatch(/names/);
    expect(reject(doc(REC), 'Marcus Hill')).toMatch(/names/);
  });
  it('rejects more than one record and invalid or future dates', () => {
    expect(reject(doc(REC, rec('Ana Ruiz', '2026-12-02')))).toMatch(/exactly one/);
    expect(reject(doc(REC, REC))).toMatch(/exactly one/);
    expect(reject(doc(rec(NAME, '2026-02-30')))).toMatch(/date/);
    expect(reject(doc(rec(NAME, '2027-01-01')))).toMatch(/date/);
  });
});

describe('VP-001 — stale approvals cannot authorize deployment', () => {
  it('the 2026-11-18 record (no content hash) is rejected as stale for any content and any reviewer', () => {
    for (const reviewer of ['bazeocrisy', NAME]) {
      for (const sourceHash of [H, H2]) {
        expect(reject(doc(LEGACY_NOV18), reviewer, sourceHash)).toMatch(/Stale approval: this record has no Source-SHA256/);
      }
    }
  });
  it('an approval for content H is rejected when the deployed content is anything else', () => {
    expect(reject(doc(REC), NAME, H2)).toMatch(/Stale approval: it was given for release content d409.* but the content being deployed is a{64}/);
  });
  it('the release hash is deterministic, order-independent, and changes with any byte, path, addition or removal', () => {
    const base = { 'src/a.ts': 'export const a = 1;\n', 'src/data/rates.ts': 'x', 'package.json': '{}' };
    const h = hashEntries(base);
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(hashEntries({ 'package.json': '{}', 'src/data/rates.ts': 'x', 'src/a.ts': 'export const a = 1;\n' })).toBe(h);
    expect(hashEntries({ ...base, 'src/data/rates.ts': 'y' })).not.toBe(h); // one byte of data
    expect(hashEntries({ ...base, 'src/a.ts': 'export const a = 1;\r\n' })).not.toBe(h); // line endings
    expect(hashEntries({ ...base, 'src/new.ts': '' })).not.toBe(h); // new file
    const { ['package.json']: _removed, ...without } = base;
    expect(hashEntries(without)).not.toBe(h); // removed file
    expect(hashEntries({ 'src/b.ts': base['src/a.ts'], 'src/data/rates.ts': 'x', 'package.json': '{}' })).not.toBe(h); // rename
    expect(hashEntries({ ...base, 'docs/audit.md': 'anything' })).toBe(h); // only the approval file is excluded
  });

  /** End-to-end on a throwaway git repository using the real CLI that deploy.yml runs. */
  it('CLI: approve content, then change code → deploy blocked; editing only docs/audit.md keeps it valid', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vp001-'));
    const git = (...a: string[]) => execFileSync('git', ['-C', dir, ...a], { stdio: 'pipe' });
    mkdirSync(join(dir, 'src'), { recursive: true });
    mkdirSync(join(dir, 'docs'), { recursive: true });
    writeFileSync(join(dir, 'src/rates.ts'), 'export const alone = 187355;\n');
    writeFileSync(join(dir, 'docs/audit.md'), '# Audit\n\n**Release status: NOT APPROVED.**\n');
    git('init', '-q');
    git('add', '-A');
    const cli = () =>
      spawnSync('node', [join(ROOT, 'scripts/release-approval.mjs'), join(dir, 'docs/audit.md'), NAME, dir], { encoding: 'utf8' });

    expect(cli().status).toBe(1); // awaiting approval
    const audited = computeReleaseHash(dir);
    writeFileSync(join(dir, 'docs/audit.md'), `# Audit\n\n${rec(NAME, '2026-12-01', audited)}\n`);
    const ok = cli();
    expect(ok.stdout).toContain(`Release approval verified: ${NAME} on 2026-12-01 for content ${audited}`);
    expect(ok.status).toBe(0);

    // Editing only the approval document (e.g. adding notes) does not change the audited content.
    writeFileSync(join(dir, 'docs/audit.md'), `# Audit\n\nNotes added later.\n\n${rec(NAME, '2026-12-01', audited)}\n`);
    expect(cli().status).toBe(0);

    // A later code change — even one digit of one rate — invalidates the approval.
    writeFileSync(join(dir, 'src/rates.ts'), 'export const alone = 187356;\n');
    const stale = cli();
    expect(stale.status).toBe(1);
    expect(stale.stderr).toMatch(/Stale approval/);

    // Reverting to the exact audited bytes makes it valid again (content-bound, not time-bound).
    writeFileSync(join(dir, 'src/rates.ts'), 'export const alone = 187355;\n');
    expect(cli().status).toBe(0);

    // Adding a new tracked file also invalidates it.
    writeFileSync(join(dir, 'src/extra.ts'), '\n');
    git('add', 'src/extra.ts');
    expect(cli().status).toBe(1);

    // The legacy, content-free record is rejected outright.
    writeFileSync(join(dir, 'docs/audit.md'), `# Audit\n\n${LEGACY_NOV18}\n`);
    const legacy = spawnSync('node', [join(ROOT, 'scripts/release-approval.mjs'), join(dir, 'docs/audit.md'), 'bazeocrisy', dir], { encoding: 'utf8' });
    expect(legacy.status).toBe(1);
    expect(legacy.stderr).toMatch(/no Source-SHA256/);
  });
});

const fixture = (name: string) => readFileSync(resolve(__dirname, 'fixtures', name), 'utf8');
const RECORD_LINE = /^APPROVED FOR RELEASE — Reviewer: /;

describe('deployment checker on audit fixtures (independent of the live audit.md state)', () => {
  const awaiting = fixture('audit-awaiting-approval.md');
  const approved = fixture('audit-approved.md');
  it('awaiting-approval audit is rejected for any reviewer', () => {
    for (const name of [NAME, 'Any Reviewer']) expect(check(awaiting, name)).toMatchObject({ ok: false, reason: expect.stringMatching(/Negated/) });
    const noStatus = awaiting.replace(/^\*\*Release status: NOT APPROVED\.\*\*.*$/m, '');
    expect(check(noStatus)).toMatchObject({ ok: false, reason: expect.stringMatching(/No approval record/) });
  });
  it('valid approved audit is accepted only for the recorded reviewer and the recorded content', () => {
    expect(check(approved)).toEqual({ ok: true, reviewer: NAME, date: '2026-12-01', sourceHash: H });
    expect(check(approved.replace(/\n/g, '\r\n')).ok).toBe(true);
    expect(reject(approved, NAME, H2)).toMatch(/Stale approval/);
  });
  it('approved audit is rejected for a mismatched reviewer', () => {
    for (const name of ['Someone Else', 'marcus t. hill', 'Marcus Hill', '']) expect(check(approved, name).ok, name).toBe(false);
  });
  it('approved audit with an invalid record is rejected', () => {
    const variants: [string, RegExp][] = [
      [approved.replace('Date: 2026-12-01', 'Date: 2026-02-30'), /date/],
      [approved.replace('Date: 2026-12-01', 'Date: 2027-01-01'), /date/],
      [approved.replace('Reviewer: Marcus T. Hill', 'Reviewer: <your full name>'), /placeholder/],
      [approved.replace(' — Source-SHA256: ' + H, ''), /no Source-SHA256/],
      [approved.replace('Source-SHA256: ' + H, 'Source-SHA256: ' + H.slice(0, 63)), /Malformed/],
      [approved + '\n' + rec('Ana Ruiz', '2026-12-02') + '\n', /exactly one/],
      [approved + '\nApproval revoked pending fixes.\n', /Negated/],
    ];
    for (const [md, reason] of variants) expect(check(md)).toMatchObject({ ok: false, reason: expect.stringMatching(reason) });
  });
  it('approved audit whose record is indented (4 spaces or tab) is rejected', () => {
    for (const indent of ['    ', '\t']) {
      const md = approved.replace(/^APPROVED FOR RELEASE — Reviewer: Marcus/m, `${indent}APPROVED FOR RELEASE — Reviewer: Marcus`);
      expect(check(md)).toMatchObject({ ok: false, reason: expect.stringMatching(/indented/) });
    }
  });
  it('only the bold status line may contain negated approval wording', () => {
    for (const md of [readFileSync(resolve(ROOT, 'docs/audit.md'), 'utf8'), awaiting, approved]) {
      const negated = md.split('\n').filter((l) => /not\s+approved/i.test(l));
      expect(negated.every((l) => l.startsWith('**Release status: NOT APPROVED.**'))).toBe(true);
    }
  });
  it('fixtures follow the same approval instructions as the live audit.md', () => {
    const live = readFileSync(resolve(ROOT, 'docs/audit.md'), 'utf8');
    const example = 'APPROVED FOR RELEASE — Reviewer: <your full name> — Date: YYYY-MM-DD — Source-SHA256: <hash from step 1>';
    for (const md of [live, awaiting, approved]) expect(md).toContain('```text\n' + example + '\n```');
  });
});

describe('live docs/audit.md (valid in BOTH legitimate states: awaiting approval, or validly approved for THIS content)', () => {
  const live = readFileSync(resolve(ROOT, 'docs/audit.md'), 'utf8');
  const current = computeReleaseHash(ROOT);
  const records = live.replace(/```[\s\S]*?```/g, '').split(/\r?\n/).filter((l) => /approved for release/i.test(l));

  it('is either clearly awaiting approval or carries one record that the gate accepts for the current content', () => {
    if (records.length === 0) {
      expect(live).toMatch(/Release status: NOT APPROVED/);
      expect(checkReleaseApproval(live, NAME, { sourceHash: current }).ok).toBe(false);
    } else {
      // A stale approval fails here on purpose: any change after approval must reset docs/audit.md.
      expect(records).toHaveLength(1);
      expect(records[0]).toMatch(RECORD_LINE);
      const name = /Reviewer: (.+?) — Date:/.exec(records[0])![1];
      expect(checkReleaseApproval(live, name, { sourceHash: current })).toMatchObject({ ok: true, reviewer: name });
    }
  });
  it('the documented procedure applied to the live audit.md yields a valid approval for the current content only', () => {
    const base = live
      .split('\n')
      .filter((l) => !l.startsWith('**Release status: NOT APPROVED.**') && !RECORD_LINE.test(l))
      .join('\n');
    const approved = base + `\n${rec(NAME, '2026-12-01', current)}\n`;
    expect(checkReleaseApproval(approved, NAME, { sourceHash: current, today: TODAY })).toMatchObject({ ok: true });
    expect(checkReleaseApproval(approved, NAME, { sourceHash: H2, today: TODAY }).ok).toBe(false);
    const indented = base + `\n\n    ${rec(NAME, '2026-12-01', current)}\n`;
    expect(checkReleaseApproval(indented, NAME, { sourceHash: current, today: TODAY }).ok).toBe(false);
  });
});

describe('deploy workflow', () => {
  it('deploy.yml is manual, main-only, and runs the content-bound approval checker before tests and build', () => {
    const wf = readFileSync(resolve(ROOT, '.github/workflows/deploy.yml'), 'utf8');
    expect(wf).toMatch(/^on:\n  workflow_dispatch:/m);
    expect(wf).not.toMatch(/^\s+(push|pull_request|schedule):/m);
    expect(wf).toContain('"$GITHUB_REF" != "refs/heads/main"');
    expect(wf).toContain("if: github.ref == 'refs/heads/main'");
    const gate = wf.indexOf('node scripts/release-approval.mjs docs/audit.md "$REVIEWER"');
    expect(gate).toBeGreaterThan(0);
    expect(gate).toBeLessThan(wf.indexOf('npm test'));
    expect(gate).toBeLessThan(wf.indexOf('npm run build'));
    expect(wf).toContain('REVIEWER: ${{ inputs.reviewer }}');
    // the deployed artifact must be built from the same checkout whose hash was approved
    expect(wf.indexOf('actions/checkout')).toBeLessThan(gate);
    expect(wf).not.toMatch(/ref:\s*\$\{\{/); // no alternative ref can be checked out after the gate
  });
});
