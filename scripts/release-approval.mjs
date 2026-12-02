#!/usr/bin/env node
/**
 * Release-approval gate for .github/workflows/deploy.yml.
 *
 * docs/audit.md must contain EXACTLY ONE approval record, on its own unindented line, outside code
 * blocks, BOUND TO THE EXACT AUDITED CONTENT (audit finding VP-001). The raw line must match exactly
 * (only a CRLF line ending is tolerated):
 *
 *   APPROVED FOR RELEASE — Reviewer: Jane Q. Doe — Date: 2026-12-01 — Source-SHA256: <64 hex digits>
 *
 * Source-SHA256 is the release hash from scripts/release-hash.mjs (`npm run release:hash`): every tracked
 * file except docs/audit.md. The gate recomputes it for the commit being deployed; if ANY covered file
 * changed after approval, the hashes differ and the approval is rejected as stale.
 *
 * Rejected: missing record; more than one record; legacy records without a Source-SHA256 (they are not
 * bound to any content, e.g. the 2026-11-18 record); a Source-SHA256 that differs from the content being
 * deployed (stale approval); any other line mentioning "APPROVED FOR RELEASE" (indented — e.g. a 4-space
 * or tab-indented Markdown code block —, quoted, struck through, prefixed, reworded, irregular spacing);
 * any negation such as "NOT APPROVED" or a revoked/withdrawn/rescinded approval; placeholder or example
 * names; invalid or future dates; a reviewer name that does not exactly match the one supplied to the
 * workflow. Example records inside fenced code blocks and HTML comments are ignored.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeReleaseHash } from './release-hash.mjs';

const RECORD = /^APPROVED FOR RELEASE — Reviewer: (.+?) — Date: (\d{4}-\d{2}-\d{2}) — Source-SHA256: ([0-9a-f]{64})$/;
const LEGACY_RECORD = /^APPROVED FOR RELEASE — Reviewer: (.+?) — Date: (\d{4}-\d{2}-\d{2})$/;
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
 * @param {{ sourceHash: string, today?: string }} opts sourceHash = release hash of the content being
 *   deployed (scripts/release-hash.mjs); today = YYYY-MM-DD (defaults to the current UTC date)
 * @returns {{ ok: true, reviewer: string, date: string, sourceHash: string } | { ok: false, reason: string }}
 */
export function checkReleaseApproval(markdown, reviewer, opts) {
  const sourceHash = opts?.sourceHash;
  const today = opts?.today ?? new Date().toISOString().slice(0, 10);
  if (typeof sourceHash !== 'string' || !/^[0-9a-f]{64}$/.test(sourceHash)) {
    return { ok: false, reason: 'The release hash of the content being deployed was not supplied.' };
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
    if (!m) {
      if (LEGACY_RECORD.test(raw)) {
        return {
          ok: false,
          reason: `Stale approval: this record has no Source-SHA256, so it is not bound to any audited content and cannot authorize a release: "${raw.trim()}"`,
        };
      }
      return { ok: false, reason: `Malformed approval line (must match the exact format): "${raw.trim()}"` };
    }
    if (m[1] !== normalize(m[1])) {
      return { ok: false, reason: `Approval line has irregular spacing in the reviewer name: "${raw}"` };
    }
    records.push({ name: m[1], date: m[2], hash: m[3] });
  }

  if (records.length === 0) return { ok: false, reason: 'No approval record found in docs/audit.md.' };
  if (records.length > 1) return { ok: false, reason: `Expected exactly one approval record, found ${records.length}.` };

  const [rec] = records;
  if (PLACEHOLDER.test(rec.name)) return { ok: false, reason: `Approval record uses a placeholder/example name: "${rec.name}"` };
  if (!isValidPastDate(rec.date, today)) return { ok: false, reason: `Approval date is invalid or in the future: ${rec.date}` };
  if (rec.name !== wanted) {
    return { ok: false, reason: `Approval record names "${rec.name}", but the workflow was run for "${wanted}".` };
  }
  if (rec.hash !== sourceHash) {
    return {
      ok: false,
      reason: `Stale approval: it was given for release content ${rec.hash}, but the content being deployed is ${sourceHash}. Something changed after approval; re-audit and record a new approval.`,
    };
  }
  return { ok: true, reviewer: rec.name, date: rec.date, sourceHash };
}

// CLI: node scripts/release-approval.mjs <path-to-audit.md> <reviewer> [repoRoot]
// The release hash is always recomputed from the repository; it can never be supplied by the caller.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [file, reviewer, rootArg] = process.argv.slice(2);
  const root = resolve(rootArg ?? join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const sourceHash = computeReleaseHash(root);
  console.log(`Release content hash (all tracked files except docs/audit.md): ${sourceHash}`);
  const result = checkReleaseApproval(readFileSync(file, 'utf8'), reviewer, { sourceHash });
  if (result.ok) {
    console.log(`Release approval verified: ${result.reviewer} on ${result.date} for content ${result.sourceHash}.`);
  } else {
    console.error(`::error::Release blocked — ${result.reason}`);
    process.exit(1);
  }
}
