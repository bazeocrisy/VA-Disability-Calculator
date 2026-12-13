import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { checkReleaseApproval, currentSource } from '../../scripts/release-approval.mjs';
import {
  MANIFEST_PATH,
  REQUIRED_FILES,
  computeSourceHash,
  hashOfEntries,
  listCoveredFiles,
  verifyManifest,
  writeManifest,
} from '../../scripts/source-manifest.mjs';

const ROOT = resolve(__dirname, '../..');
const temps: string[] = [];
afterAll(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

/** A copy of the project the way an unpacked ZIP looks: no .git, no node_modules, no dist. */
function unpackedCopy(): string {
  const d = mkdtempSync(resolve(tmpdir(), 'vp-zip-'));
  temps.push(d);
  cpSync(ROOT, d, {
    recursive: true,
    filter: (src) => !/[\\/](node_modules|dist|\.git)([\\/]|$)/.test(src.slice(ROOT.length)) && !/tsbuildinfo$/.test(src),
  });
  return d;
}
const put = (d: string, rel: string, text = 'x\n') => {
  mkdirSync(resolve(d, rel, '..'), { recursive: true });
  writeFileSync(resolve(d, rel), text);
};
const errorsOf = (d: string) => verifyManifest(d).errors.join('\n');
const node = (d: string, ...args: string[]) =>
  spawnSync(process.execPath, [resolve(d, 'scripts/release-approval.mjs'), ...args], { cwd: d, encoding: 'utf8' });

describe('committed manifest', () => {
  it('verifies against the repository files and its hash is the source hash', () => {
    const v = verifyManifest(ROOT);
    expect(v.errors).toEqual([]);
    expect(v.ok).toBe(true);
    expect(v.hash).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(v.hash).toBe(computeSourceHash(ROOT));
    expect(currentSource(ROOT)).toEqual({ ok: true, hash: v.hash });
    const m = JSON.parse(readFileSync(resolve(ROOT, MANIFEST_PATH), 'utf8'));
    expect(m.hash).toBe(v.hash);
    expect(m.fileCount).toBe(m.files.length);
    expect(hashOfEntries(m.files)).toBe(m.hash);
  });
  it('lists application source, tests, release controls, evidence, config and audit tooling; never the approval record or regenerated output', () => {
    const paths: string[] = JSON.parse(readFileSync(resolve(ROOT, MANIFEST_PATH), 'utf8')).files.map((f: { path: string }) => f.path);
    for (const r of REQUIRED_FILES) expect(paths, r).toContain(r);
    for (const must of ['src/test/source-manifest.test.ts', 'src/styles.css', 'scripts/source-manifest.mjs', 'package-lock.json', 'tsconfig.json']) expect(paths).toContain(must);
    for (const never of ['docs/audit.md', 'docs/findings-register.md', 'README.md', MANIFEST_PATH]) expect(paths).not.toContain(never);
    expect(paths.filter((p) => /screenshots|\.log$|results\.json$|\.pdf$|^dist\/|node_modules/.test(p) && !p.startsWith('docs/evidence/'))).toEqual([]);
  });
  it('every required file exists', () => {
    for (const r of REQUIRED_FILES) expect(existsSync(resolve(ROOT, r)), r).toBe(true);
  });
});

describe('same hash in a clean checkout and an unpacked ZIP; unaffected by reruns', () => {
  it('an unpacked copy (no Git) verifies and yields the same hash', () => {
    const d = unpackedCopy();
    expect(existsSync(resolve(d, '.git'))).toBe(false);
    expect(verifyManifest(d)).toMatchObject({ ok: true, hash: verifyManifest(ROOT).hash });
    expect(node(d, '--hash').stdout.trim()).toBe(verifyManifest(ROOT).hash);
    expect(node(d, '--verify-manifest').status).toBe(0);
  });
  it('logs, regenerated browser output, build output, docs and the approval record do not change it', () => {
    const d = unpackedCopy();
    const base = verifyManifest(d).hash;
    put(d, 'audit/browser/browser-audit.log');
    put(d, 'audit/browser/screenshots/new-shot.png', 'png');
    put(d, 'audit/browser/browser-audit-results.json', '{}');
    put(d, 'audit/browser/print-advisory.pdf', 'pdf');
    put(d, 'audit/browser/copied-summary-desktop-advisory.txt');
    put(d, 'audit/notes.log');
    put(d, 'dist/index.html');
    put(d, 'node_modules/x/index.js');
    put(d, 'tsconfig.tsbuildinfo', '{}');
    put(d, 'README.md', 'changed\n');
    put(d, '.DS_Store');
    put(d, 'docs/audit.md', `# changed\nAPPROVED FOR RELEASE — Reviewer: A B — Date: 2026-12-03 — Source: ${base}\n`);
    put(d, 'docs/findings-register.md', 'changed\n');
    expect(verifyManifest(d)).toMatchObject({ ok: true, errors: [], hash: base });
  });
  it('is independent of line endings in code files', () => {
    const d = unpackedCopy();
    const f = resolve(d, 'src/lib/money.ts');
    writeFileSync(f, readFileSync(f, 'utf8').replace(/\n/g, '\r\n'));
    expect(verifyManifest(d)).toMatchObject({ ok: true, hash: verifyManifest(ROOT).hash });
  });
  it('rebuilding the manifest from unchanged files reproduces it byte for byte', () => {
    const d = unpackedCopy();
    const before = readFileSync(resolve(d, MANIFEST_PATH), 'utf8');
    expect(writeManifest(d).ok).toBe(true);
    expect(readFileSync(resolve(d, MANIFEST_PATH), 'utf8')).toBe(before);
  });
});

describe('detects covered-file changes, missing files and unexpected files', () => {
  it('a modified application file, evidence file, workflow, config and release script', () => {
    for (const f of ['src/data/rates2027.ts', 'docs/evidence/va-veteran-rates-2027-retrieved-2026-12-02.html', '.github/workflows/deploy.yml', 'package-lock.json', 'tsconfig.json', 'scripts/release-approval.mjs', 'audit/independent-household-matrix.csv', 'docs/rate-sources.md', 'src/test/ui.test.tsx']) {
      const d = unpackedCopy();
      writeFileSync(resolve(d, f), readFileSync(resolve(d, f), 'utf8') + '\n// tampered\n');
      const v = verifyManifest(d);
      expect(v.ok, f).toBe(false);
      expect(errorsOf(d), f).toContain(`MODIFIED covered file: ${f}`);
      expect(currentSource(d).ok, f).toBe(false);
    }
  });
  it('a missing application, evidence or control file (also reported as REQUIRED)', () => {
    for (const f of ['src/data/rates2027.ts', 'docs/evidence/ecfr-38cfr4.25-retrieved-2026-11-18.html', '.github/workflows/deploy.yml', 'src/test/ui.test.tsx']) {
      const d = unpackedCopy();
      rmSync(resolve(d, f));
      expect(errorsOf(d), f).toContain(`MISSING covered file: ${f}`);
      expect(verifyManifest(d).ok).toBe(false);
    }
    const d = unpackedCopy();
    rmSync(resolve(d, 'docs/evidence/HR8552-enrolled-retrieved-2026-12-02.pdf'));
    expect(errorsOf(d)).toContain('REQUIRED file is missing from disk: docs/evidence/HR8552-enrolled-retrieved-2026-12-02.pdf');
  });
  it('unexpected files in application source, assets, scripts, workflows, evidence, audit tooling and config', () => {
    for (const f of ['src/extra.ts', 'src/components/Evil.tsx', 'src/test/fixtures/extra.md', 'src/payload.log', 'public/track.js', 'scripts/extra.mjs', '.github/workflows/extra.yml', 'docs/evidence/extra.html', 'audit/extra.py', 'audit/browser/extra.mjs', 'vite.config.js', 'tsconfig.extra.json']) {
      const d = unpackedCopy();
      put(d, f);
      const msg = errorsOf(d);
      expect(msg, f).toContain(`UNEXPECTED file not in the manifest: ${f}`);
      expect(currentSource(d).ok, f).toBe(false);
    }
  });
  it('symbolic links in covered folders', () => {
    const d = unpackedCopy();
    symlinkSync(resolve(d, 'src/App.tsx'), resolve(d, 'src/link.tsx'));
    expect(errorsOf(d)).toMatch(/Symbolic link not allowed/);
  });
  it('cannot be satisfied by deleting a required file AND dropping it from the manifest', () => {
    const d = unpackedCopy();
    const f = 'docs/evidence/va-veteran-rates-2027-retrieved-2026-12-02.html';
    rmSync(resolve(d, f));
    const m = JSON.parse(readFileSync(resolve(d, MANIFEST_PATH), 'utf8'));
    m.files = m.files.filter((e: { path: string }) => e.path !== f);
    m.fileCount = m.files.length;
    m.hash = hashOfEntries(m.files);
    writeFileSync(resolve(d, MANIFEST_PATH), JSON.stringify(m, null, 2));
    const msg = errorsOf(d);
    expect(msg).toContain(`REQUIRED file is not in the manifest: ${f}`);
    expect(msg).toContain(`REQUIRED file is missing from disk: ${f}`);
    expect(writeManifest(d).ok).toBe(false); // regenerating cannot paper over it either
  });
  it('a tampered manifest (wrong hash field, wrong file hash, missing or malformed file) fails', () => {
    const base = JSON.parse(readFileSync(resolve(ROOT, MANIFEST_PATH), 'utf8'));
    const variants: Array<[string, (m: typeof base) => void, RegExp]> = [
      ['hash field', (m) => { m.hash = 'sha256:' + '0'.repeat(64); }, /does not match its own file list/],
      ['file hash', (m) => { m.files[0].sha256 = 'f'.repeat(64); m.hash = hashOfEntries(m.files); }, /MODIFIED covered file/],
      ['malformed entry', (m) => { m.files.push({ path: 'x', sha256: 'nope' }); }, /Malformed manifest entry/],
      ['format', (m) => { m.format = 'other'; }, /unsupported format/],
    ];
    for (const [name, mutate, re] of variants) {
      const d = unpackedCopy();
      const m = JSON.parse(JSON.stringify(base));
      mutate(m);
      writeFileSync(resolve(d, MANIFEST_PATH), JSON.stringify(m));
      expect(errorsOf(d), name).toMatch(re);
    }
    const d = unpackedCopy();
    rmSync(resolve(d, MANIFEST_PATH));
    expect(errorsOf(d)).toMatch(/Missing release\/source-manifest\.json/);
  });
  it('listCoveredFiles reports exactly what the manifest lists', () => {
    const { files, errors } = listCoveredFiles(ROOT);
    expect(errors).toEqual([]);
    expect(files).toEqual(JSON.parse(readFileSync(resolve(ROOT, MANIFEST_PATH), 'utf8')).files.map((f: { path: string }) => f.path));
  });
});

describe('release gate and CLI', () => {
  const NAME = 'Marcus T. Hill';
  it('--hash exits 1 with the problems listed when the manifest does not verify, and prints nothing as a hash', () => {
    const d = unpackedCopy();
    put(d, 'src/extra.ts');
    const r = node(d, '--hash');
    expect(r.status).toBe(1);
    expect(r.stdout).toBe('');
    expect(r.stderr).toContain('UNEXPECTED file not in the manifest: src/extra.ts');
  });
  it('--update-manifest is a developer action: after an intentional change the hash changes and verifies, but no approval is created', () => {
    const d = unpackedCopy();
    const h1 = node(d, '--hash').stdout.trim();
    writeFileSync(resolve(d, 'src/lib/money.ts'), readFileSync(resolve(d, 'src/lib/money.ts'), 'utf8') + '\n// intentional\n');
    expect(node(d, '--verify-manifest').status).toBe(1);
    expect(node(d, '--update-manifest').status).toBe(0);
    const h2 = node(d, '--hash').stdout.trim();
    expect(h2).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(h2).not.toBe(h1);
    expect(readFileSync(resolve(d, 'docs/audit.md'), 'utf8')).toBe(readFileSync(resolve(ROOT, 'docs/audit.md'), 'utf8'));
  });
  it('deploy gate: blocked on a stale manifest, blocked by an approval for a different source, accepted only for the verified current source', () => {
    const d = unpackedCopy();
    const h = node(d, '--hash').stdout.trim();
    const record = `APPROVED FOR RELEASE — Reviewer: ${NAME} — Date: 2026-12-03 — Source: ${h}`;
    writeFileSync(resolve(d, 'docs/audit.md'), `# audit\n\n${record}\n`);
    const ok = node(d, 'docs/audit.md', NAME);
    expect(ok.status).toBe(0);
    expect(ok.stdout).toContain(h);
    // covered file changes without updating the manifest → blocked because the manifest does not verify
    writeFileSync(resolve(d, 'src/lib/money.ts'), readFileSync(resolve(d, 'src/lib/money.ts'), 'utf8') + '\n// later change\n');
    const blocked = node(d, 'docs/audit.md', NAME);
    expect(blocked.status).toBe(1);
    expect(blocked.stderr).toMatch(/Source manifest verification failed.*MODIFIED covered file: src\/lib\/money\.ts/);
    // manifest refreshed → verifies, but the old approval names the old source → stale
    expect(node(d, '--update-manifest').status).toBe(0);
    const stale = node(d, 'docs/audit.md', NAME);
    expect(stale.status).toBe(1);
    expect(stale.stderr).toMatch(/Stale approval/);
    // --status never fails the build but says so
    const st = node(d, '--status', 'docs/audit.md', NAME);
    expect(st.status).toBe(0);
    expect(st.stdout).toMatch(/NOT current/);
  });
  it('live docs/audit.md is valid in BOTH legitimate states: legacy/stale lines rejected, at most one line bound to the current source and it is accepted', () => {
    // Must pass before AND after the owner records an approval (deploy.yml runs npm test after the gate).
    const audit = readFileSync(resolve(ROOT, 'docs/audit.md'), 'utf8');
    const hash = verifyManifest(ROOT).hash!;
    const lines = audit.replace(/```[\s\S]*?```/g, '').split('\n').filter((l) => /^APPROVED FOR RELEASE/.test(l));
    const current = lines.filter((l) => l.endsWith(`— Source: ${hash}`));
    expect(current.length).toBeLessThanOrEqual(1);
    for (const l of lines.filter((x) => !current.includes(x))) {
      // any record not bound to the current source (e.g. the 2026-11-18 legacy line) can never authorize a deploy
      const name = /Reviewer: (.+?) — Date:/.exec(l)![1];
      expect(checkReleaseApproval(`# audit\n\n${l}\n`, name, '2030-01-01', hash).ok).toBe(false);
    }
    if (current.length === 1) {
      const name = /Reviewer: (.+?) — Date:/.exec(current[0])![1];
      expect(checkReleaseApproval(audit, name, undefined, hash)).toMatchObject({ ok: true, reviewer: name });
    } else {
      expect(lines.length === 0 || lines.every((l) => !l.includes(hash))).toBe(true);
    }
  });
});
