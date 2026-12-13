#!/usr/bin/env node
/**
 * Stable release source manifest (replaces the earlier "hash whatever is on disk" approach).
 *
 * WHAT IS COVERED  (see COVERED_DIRS, COVERED_FILES, ROOT_FILE_PATTERN, AUDIT_FILE_PATTERN)
 *   - application source and tests ........ src/**        (every file; nothing is ignored in here)
 *   - static assets ....................... public/**
 *   - release controls .................... scripts/**, .github/**
 *   - required evidence ................... docs/evidence/**, docs/rate-sources.md
 *   - configuration ....................... index.html, package.json, package-lock.json, tsconfig*.json,
 *                                           vite.config.*, (vitest|postcss|eslint).config.*, .npmrc
 *   - independent audit tooling and inputs .. audit/*.py, audit/*.csv, audit/*.mjs, audit/browser/*.mjs
 *
 * WHAT IS NOT COVERED (never changes the hash, never reported as "unexpected")
 *   - docs/audit.md (holds the approval record), other docs, README, CLAUDE.md
 *   - regenerated audit output: audit/browser/screenshots, *.pdf, *.json, *.log, copied-summary-*.txt, ...
 *   - node_modules, dist, .git, *.tsbuildinfo, *.log and .DS_Store outside the covered source folders
 *
 * The committed manifest is release/source-manifest.json. verifyManifest() recomputes everything from the
 * files in the folder it is given, so it works in a clean Git checkout and in an unpacked ZIP (no Git needed),
 * and reports: modified files, missing files, unexpected files, missing REQUIRED files, symbolic links,
 * and a manifest whose own hash does not match its list.
 *
 * Hash = sha256 over "veteranpay-source-v2\n" + sorted "<path>\t<sha256 of content>\n" lines.
 * Text files (outside docs/evidence) are hashed with CRLF normalised to LF; evidence files are hashed byte for byte.
 */
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export const MANIFEST_PATH = 'release/source-manifest.json';
export const MANIFEST_FORMAT = 'veteranpay-source-manifest-v2';
const HASH_DOMAIN = 'veteranpay-source-v2';

export const COVERED_DIRS = ['src', 'public', 'scripts', '.github', 'docs/evidence'];
export const COVERED_FILES = ['docs/rate-sources.md'];
export const ROOT_FILE_PATTERN =
  /^(?:tsconfig[^/]*\.json|vite\.config\.[cm]?[jt]s|vitest\.config\.[cm]?[jt]s|postcss\.config\.[cm]?[jt]s|eslint\.config\.[cm]?[jt]s|\.npmrc|index\.html|package(?:-lock)?\.json)$/;
export const AUDIT_FILE_PATTERN = /^audit\/(?:[^/]+\.(?:py|csv|mjs)|browser\/[^/]+\.mjs)$/;
/** Kept for callers that list the audited roots. docs/audit.md is deliberately absent. */
export const AUDITED_PATHS = [...COVERED_DIRS, ...COVERED_FILES, 'audit', 'index.html', 'package.json', 'package-lock.json', 'tsconfig*.json', 'vite.config.*'];

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git']);
const SKIP_NAMES = new Set(['.DS_Store']);
const NO_NORMALIZE = /^docs\/evidence\/|\.(pdf|png|jpe?g|gif|woff2?)$/i;
const TEXT_FILE = /\.(ts|tsx|mts|mjs|js|json|md|html|css|yml|yaml|svg|txt|csv|py|htm)$/i;

/** Files that MUST be in the manifest and on disk. A manifest cannot be "fixed" by dropping them. */
export const REQUIRED_FILES = [
  '.github/workflows/ci.yml',
  '.github/workflows/deploy.yml',
  'scripts/release-approval.mjs',
  'scripts/source-manifest.mjs',
  'package.json',
  'package-lock.json',
  'index.html',
  'tsconfig.json',
  'vite.config.ts',
  'docs/rate-sources.md',
  'src/App.tsx',
  'src/main.tsx',
  'src/data/rates2026.ts',
  'src/data/rates2027.ts',
  'src/data/provenance.ts',
  'src/data/anomalies.ts',
  'src/data/cola.ts',
  'src/data/combinedRatingsTable.ts',
  'src/lib/compensation.ts',
  'src/lib/combined.ts',
  'src/lib/advisories.ts',
  'src/lib/summary.ts',
  'docs/evidence/ecfr-38cfr4.25-retrieved-2026-11-18.html',
  'docs/evidence/ecfr-38cfr4.26-retrieved-2026-11-18.html',
  'docs/evidence/ecfr-38cfr4.25-versions-retrieved-2026-12-02.json',
  'docs/evidence/va-veteran-rates-2026-retrieved-2026-11-18.html',
  'docs/evidence/va-veteran-rates-2026-past-rates-retrieved-2026-12-02.html',
  'docs/evidence/va-veteran-rates-2027-retrieved-2026-12-02.html',
  'docs/evidence/va-live-readings-2026-12-02.json',
  'docs/evidence/va-veteran-rates-2027-transcribed-2026-12-02.md',
  'docs/evidence/HR8552-enrolled-retrieved-2026-12-02.htm',
  'docs/evidence/HR8552-enrolled-retrieved-2026-12-02.pdf',
  'audit/independent_oracle.py',
  'audit/ecfr_oracle.py',
  'audit/independent-household-matrix.csv',
  'audit/ecfr-table-I.csv',
  'audit/browser/browser-audit.mjs',
];

const posix = (p) => p.split('\\').join('/');

function walk(root, rel, out, errors) {
  const abs = join(root, rel);
  if (!existsSync(abs)) return;
  for (const name of readdirSync(abs).sort()) {
    if (SKIP_NAMES.has(name)) continue;
    const r = rel ? `${rel}/${name}` : name;
    const st = lstatSync(join(root, r));
    if (st.isSymbolicLink()) {
      errors.push(`Symbolic link not allowed in a covered folder: ${r}`);
    } else if (st.isDirectory()) {
      if (SKIP_DIRS.has(name)) continue;
      walk(root, r, out, errors);
    } else if (st.isFile()) {
      out.push(r);
    }
  }
}

/** Every file on disk that the manifest rules cover, as sorted posix paths. */
export function listCoveredFiles(root = process.cwd()) {
  const errors = [];
  const found = [];
  for (const d of COVERED_DIRS) walk(root, d, found, errors);
  for (const f of COVERED_FILES) if (existsSync(join(root, f))) found.push(f);
  const auditFiles = [];
  walk(root, 'audit', auditFiles, errors);
  for (const f of auditFiles) if (AUDIT_FILE_PATTERN.test(posix(f))) found.push(f);
  for (const name of readdirSync(root)) {
    if (!ROOT_FILE_PATTERN.test(name)) continue;
    const st = lstatSync(join(root, name));
    if (st.isFile()) found.push(name);
    else if (st.isSymbolicLink()) errors.push(`Symbolic link not allowed in a covered folder: ${name}`);
  }
  return { files: [...new Set(found.map(posix))].sort(), errors };
}

export function fileDigest(root, rel) {
  let data = readFileSync(join(root, rel));
  if (!NO_NORMALIZE.test(rel) && TEXT_FILE.test(rel)) data = Buffer.from(data.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
  return createHash('sha256').update(data).digest('hex');
}

export function hashOfEntries(entries) {
  const sorted = [...entries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const lines = sorted.map((e) => `${e.path}\t${e.sha256}`);
  return `sha256:${createHash('sha256').update(`${HASH_DOMAIN}\n${lines.join('\n')}\n`).digest('hex')}`;
}

/** Entries recomputed from disk. */
export function scanSource(root = process.cwd()) {
  const { files, errors } = listCoveredFiles(root);
  const entries = files.map((path) => ({ path, sha256: fileDigest(root, path) }));
  return { entries, errors, hash: hashOfEntries(entries) };
}

/** Hash of the covered files on disk (no manifest needed). Used by the gate only through verifyManifest. */
export function computeSourceHash(root = process.cwd()) {
  return scanSource(root).hash;
}

export function buildManifest(root = process.cwd()) {
  const { entries, errors, hash } = scanSource(root);
  return { errors, manifest: { format: MANIFEST_FORMAT, hash, fileCount: entries.length, files: entries } };
}

/**
 * @returns {{ ok: boolean, hash: string | null, errors: string[], fileCount: number }}
 * ok only when the committed manifest, the files on disk, and the REQUIRED list all agree.
 */
export function verifyManifest(root = process.cwd(), { required = REQUIRED_FILES } = {}) {
  const errors = [];
  const path = join(root, MANIFEST_PATH);
  if (!existsSync(path)) return { ok: false, hash: null, errors: [`Missing ${MANIFEST_PATH}. Run: node scripts/release-approval.mjs --update-manifest`], fileCount: 0 };
  let m;
  try {
    m = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    return { ok: false, hash: null, errors: [`${MANIFEST_PATH} is not valid JSON: ${e.message}`], fileCount: 0 };
  }
  if (m.format !== MANIFEST_FORMAT || !Array.isArray(m.files)) {
    return { ok: false, hash: null, errors: [`${MANIFEST_PATH} has an unsupported format.`], fileCount: 0 };
  }
  const listed = new Map();
  for (const e of m.files) {
    if (!e || typeof e.path !== 'string' || !/^[0-9a-f]{64}$/.test(e.sha256 ?? '')) {
      errors.push(`Malformed manifest entry: ${JSON.stringify(e)}`);
      continue;
    }
    if (listed.has(e.path)) errors.push(`Duplicate manifest entry: ${e.path}`);
    listed.set(e.path, e.sha256);
  }
  const { entries, errors: scanErrors, hash: diskHash } = scanSource(root);
  errors.push(...scanErrors);
  const onDisk = new Map(entries.map((e) => [e.path, e.sha256]));
  for (const [p, sha] of listed) {
    if (!onDisk.has(p)) errors.push(`MISSING covered file: ${p}`);
    else if (onDisk.get(p) !== sha) errors.push(`MODIFIED covered file: ${p}`);
  }
  for (const p of onDisk.keys()) if (!listed.has(p)) errors.push(`UNEXPECTED file not in the manifest: ${p}`);
  for (const p of required) {
    if (!listed.has(p)) errors.push(`REQUIRED file is not in the manifest: ${p}`);
    if (!onDisk.has(p)) errors.push(`REQUIRED file is missing from disk: ${p}`);
  }
  const manifestHash = hashOfEntries([...listed].map(([path, sha256]) => ({ path, sha256 })));
  if (m.hash !== manifestHash) errors.push(`Manifest hash field (${m.hash}) does not match its own file list (${manifestHash}).`);
  if (errors.length === 0 && diskHash !== manifestHash) errors.push('Disk hash differs from the manifest hash.');
  return { ok: errors.length === 0, hash: errors.length === 0 ? manifestHash : null, errors, fileCount: listed.size };
}

/** Developer action (never an approval): rewrite the manifest from the files on disk. */
export function writeManifest(root = process.cwd(), { required = REQUIRED_FILES } = {}) {
  const { manifest, errors } = buildManifest(root);
  const paths = new Set(manifest.files.map((f) => f.path));
  for (const p of required) if (!paths.has(p)) errors.push(`REQUIRED file is missing: ${p}`);
  if (errors.length) return { ok: false, errors, manifest };
  mkdirSync(join(root, 'release'), { recursive: true });
  writeFileSync(join(root, MANIFEST_PATH), JSON.stringify(manifest, null, 2) + '\n');
  return { ok: true, errors, manifest };
}
