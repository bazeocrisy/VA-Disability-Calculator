#!/usr/bin/env node
/**
 * Release-approval gate for .github/workflows/deploy.yml.
 *
 * docs/audit.md must contain EXACTLY ONE approval record, on its own unindented line, outside code
 * blocks. The raw line must match exactly (only a CRLF line ending is tolerated):
 *
 *   APPROVED FOR RELEASE — Reviewer: Jane Q. Doe — Date: 2026-12-01
 *
 * Rejected: missing record; more than one record; any other line mentioning
 * "APPROVED FOR RELEASE" (indented — e.g. a 4-space or tab-indented Markdown code block —, quoted,
 * struck through, prefixed, reworded, irregular spacing); any negation such as
 * "NOT APPROVED" or a revoked/withdrawn/rescinded approval; placeholder or example names;
 * invalid or future dates; a reviewer name that does not exactly match the one supplied to the
 * workflow. Example records inside fenced code blocks and HTML comments are ignored.
 *
 * SOURCE BINDING (VP-001): a record is only valid for the exact audited source it was written for.
 * The record must end with " — Source: sha256:<64 hex>", the deterministic hash of the audited files
 * (see computeSourceHash: src/, public/, scripts/, .github/, docs/evidence/, docs/rate-sources.md, audit/,
 * index.html, package files, tsconfig*.json, vite.config.ts). docs/audit.md — the file that holds the
 * approval record — is deliberately NOT part of the hash, so writing the record can never change the hash
 * it names. Any change to an audited file changes the hash and invalidates earlier approvals. Records
 * without a Source (the pre-2026-12-02 format) are legacy and are never accepted.
 *
 *   APPROVED FOR RELEASE — Reviewer: Jane Q. Doe — Date: 2026-12-01 — Source: sha256:<hash>
 *
 * Print the current hash with:  node scripts/release-approval.mjs --hash
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RECORD =
  /^APPROVED FOR RELEASE — Reviewer: (.+?) — Date: (\d{4}-\d{2}-\d{2})(?: — Source: (sha256:[0-9a-f]{64}))?$/;
const HASH_FORMAT = /^sha256:[0-9a-f]{64}$/;

/** Paths (relative to the repository root) whose content an approval covers. docs/audit.md is excluded on purpose. */
export const AUDITED_PATHS = [
  'src',
  'public',
  'scripts',
  '.github',
  'docs/evidence',
  'docs/rate-sources.md',
  'audit',
  'index.html',
  'package.json',
  'package-lock.json',
  'vite.config.ts',
];
const AUDITED_ROOT_PATTERNS = [/^tsconfig.*\.json$/];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git']);
const TEXT_FILE = /\.(ts|tsx|mts|mjs|js|json|md|html|css|yml|yaml|svg|txt|csv|py)$/i;

function listFiles(root, rel, out) {
  const abs = join(root, rel);
  if (!existsSync(abs)) return;
  const st = statSync(abs);
  if (st.isFile()) {
    out.push(rel.split('\\').join('/'));
    return;
  }
  for (const name of readdirSync(abs).sort()) {
    if (SKIP_DIRS.has(name) || name === '.DS_Store') continue;
    listFiles(root, rel ? `${rel}/${name}` : name, out);
  }
}

/**
 * Deterministic content hash of the audited source: SHA-256 over the sorted list of
 * "<posix path>\t<sha256 of file bytes>" lines. Text files have CRLF normalised to LF so a Windows checkout
 * hashes the same as Linux. Independent of timestamps, file modes and directory-walk order.
 * @param {string} root repository root
 * @returns {string} "sha256:<64 hex>"
 */
export function computeSourceHash(root = process.cwd()) {
  const files = [];
  for (const p of AUDITED_PATHS) listFiles(root, p, files);
  for (const name of readdirSync(root)) {
    if (AUDITED_ROOT_PATTERNS.some((re) => re.test(name))) files.push(name);
  }
  const unique = [...new Set(files)].filter((f) => f !== 'docs/audit.md').sort();
  const lines = unique.map((f) => {
    let data = readFileSync(join(root, f));
    if (TEXT_FILE.test(f)) data = Buffer.from(data.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
    return `${f}\t${createHash('sha256').update(data).digest('hex')}`;
  });
  const digest = createHash('sha256').update(`veteranpay-source-v1\n${lines.join('\n')}\n`).digest('hex');
  return `sha256:${digest}`;
}
const PLACEHOLDER = /[<>[\]{}]|\b(example|sample|placeholder|your name|reviewer name|name here|tbd|todo|n\/a|xxx|jane doe|john doe)\b/i;
const NEGATION = [
  /\bnot\s+approved\b/i,
  /\bunapproved\b/i,
  /\bapproval\s+(?:is\s+|was\s+|has\s+been\s+)?(?:revoked|withdrawn|rescinded|denied|pending)\b/i,
  /\b(?:revoked|withdrawn|rescinded|denied)\s+(?:the\s+)?(?:release\s+)?approval\b/i,
];

const normalize = (s) => s.replace(/\s+/g, ' ').trim();

function stripNonContent(markdown) {
  const lines = markdown.replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/);
  const out = [];
  let fence = null;
  for (const line of lines) {
    const m = /^\s*(```+|~~~+)/.exec(line);
    if (m) {
      if (!fence) fence = m[1][0];
      else if (m[1][0] === fence) fence = null;
      continue;
    }
    if (!fence) out.push(line);
  }
  return out;
}

function isValidPastDate(iso, today) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return false;
  return iso <= today;
}

/**
 * @param {string} markdown contents of docs/audit.md
 * @param {string} reviewer reviewer name supplied to the workflow
 * @param {string} [today] YYYY-MM-DD (defaults to the current UTC date)
 * @param {string} [currentSourceHash] "sha256:<hex>" of the source being released (computeSourceHash). Required.
 * @returns {{ ok: true, reviewer: string, date: string, sourceHash: string } | { ok: false, reason: string }}
 */
export function checkReleaseApproval(
  markdown,
  reviewer,
  today = new Date().toISOString().slice(0, 10),
  currentSourceHash = undefined,
) {
  if (!currentSourceHash || !HASH_FORMAT.test(currentSourceHash)) {
    return { ok: false, reason: 'The current source hash was not supplied or is malformed; an approval cannot be bound to the source.' };
  }
  const wanted = normalize(reviewer ?? '');
  if (!wanted) return { ok: false, reason: 'No reviewer name was supplied.' };
  if (PLACEHOLDER.test(wanted)) return { ok: false, reason: 'The supplied reviewer name looks like a placeholder.' };

  const lines = stripNonContent(markdown);
  for (const line of lines) {
    if (NEGATION.some((re) => re.test(line))) {
      return { ok: false, reason: `Negated or withdrawn approval text found: "${line.trim()}"` };
    }
  }

  const records = [];
  for (const raw of lines) {
    if (!/approved for release/i.test(raw)) continue;
    // Validate the RAW line — never normalize first. Markdown renders a line indented by
    // 4+ spaces or a tab as code, and any indentation can nest it in a list or quote, so an
    // indented record is only an example and must never authorize a release.
    if (/^[ \t\u00a0]/.test(raw)) {
      return {
        ok: false,
        reason: `Approval line is indented (Markdown may render it as a code block or nested text): "${raw.trim()}"`,
      };
    }
    const m = RECORD.exec(raw);
    if (!m) return { ok: false, reason: `Malformed approval line (must match the exact format): "${raw.trim()}"` };
    if (m[1] !== normalize(m[1])) {
      return { ok: false, reason: `Approval line has irregular spacing in the reviewer name: "${raw}"` };
    }
    records.push({ name: m[1], date: m[2], source: m[3] });
  }

  if (records.length === 0) return { ok: false, reason: 'No approval record found in docs/audit.md.' };
  if (records.length > 1) return { ok: false, reason: `Expected exactly one approval record, found ${records.length}.` };

  const [rec] = records;
  if (PLACEHOLDER.test(rec.name)) return { ok: false, reason: `Approval record uses a placeholder/example name: "${rec.name}"` };
  if (!isValidPastDate(rec.date, today)) return { ok: false, reason: `Approval date is invalid or in the future: ${rec.date}` };
  if (rec.name !== wanted) {
    return { ok: false, reason: `Approval record names "${rec.name}", but the workflow was run for "${wanted}".` };
  }
  if (!rec.source) {
    return {
      ok: false,
      reason:
        'Legacy approval record: it has no "— Source: sha256:…" binding, so it does not say which code was approved and is no longer accepted. Review the current source and record a new approval that includes the current source hash (node scripts/release-approval.mjs --hash).',
    };
  }
  if (rec.source !== currentSourceHash) {
    return {
      ok: false,
      reason: `Stale approval: it was recorded for source ${rec.source} but the current audited source is ${currentSourceHash}. An audited file changed after approval; review the change and record a new approval.`,
    };
  }
  return { ok: true, reviewer: rec.name, date: rec.date, sourceHash: rec.source };
}

// CLI:
//   node scripts/release-approval.mjs <path-to-audit.md> <reviewer>   (deploy gate: exit 1 unless approved for THIS source)
//   node scripts/release-approval.mjs --hash                          (print the current source hash)
//   node scripts/release-approval.mjs --status <path-to-audit.md> [reviewer]  (CI notice; never fails)
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const hash = computeSourceHash(process.cwd());
  if (args[0] === '--hash') {
    console.log(hash);
  } else if (args[0] === '--status') {
    const [, file, reviewer] = args;
    const md = readFileSync(file, 'utf8');
    const name = reviewer ?? /^APPROVED FOR RELEASE — Reviewer: (.+?) — Date:/m.exec(md.replace(/```[\s\S]*?```/g, ''))?.[1] ?? '';
    const result = checkReleaseApproval(md, name, undefined, hash);
    console.log(`Current audited source hash: ${hash}`);
    console.log(
      result.ok
        ? `Release approval is current for ${result.reviewer} (${result.date}).`
        : `Release approval is NOT current (deploys are blocked until fixed): ${result.reason}`,
    );
  } else {
    const [file, reviewer] = args;
    const result = checkReleaseApproval(readFileSync(file, 'utf8'), reviewer, undefined, hash);
    if (result.ok) {
      console.log(`Release approval verified: ${result.reviewer} on ${result.date} for source ${result.sourceHash}.`);
    } else {
      console.error(`::error::Release blocked — ${result.reason}`);
      process.exit(1);
    }
  }
}
