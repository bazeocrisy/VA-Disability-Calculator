#!/usr/bin/env node
/**
 * Deterministic release-content hash (fixes audit finding VP-001: stale approvals).
 *
 * The hash covers EVERY git-tracked file in the repository — source, data, tests, evidence, scripts,
 * workflows, package-lock, docs — except `docs/audit.md`, which is where the approval record itself lives
 * (including it would make an approval impossible to write). Each file contributes its path and the
 * SHA-256 of its exact bytes; files are sorted by path (byte order), so the result does not depend on
 * file-system order, timestamps, or the machine.
 *
 *   releaseHash = sha256( for each path in sorted(tracked − {docs/audit.md}):
 *                           path + "\0" + sha256(bytes) + "\n" )
 *
 * Any change to any covered file — even one byte — changes the hash, so an approval recorded for an
 * earlier hash can never authorize later content. Print the current hash with `npm run release:hash`.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const EXCLUDED_FROM_RELEASE_HASH = ['docs/audit.md'];

/** Tracked files (git index) relative to `root`, sorted by byte order, excluding the approval file. */
export function releaseFiles(root) {
  const out = execFileSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 });
  return out
    .toString('utf8')
    .split('\0')
    .filter((p) => p && !EXCLUDED_FROM_RELEASE_HASH.includes(p))
    .sort((a, b) => (Buffer.from(a) < Buffer.from(b) ? -1 : Buffer.from(a) > Buffer.from(b) ? 1 : 0));
}

/** Hash an explicit { path: Buffer|string } map (used by tests and by computeReleaseHash). */
export function hashEntries(entries) {
  const outer = createHash('sha256');
  const paths = Object.keys(entries)
    .filter((p) => !EXCLUDED_FROM_RELEASE_HASH.includes(p))
    .sort((a, b) => (Buffer.from(a) < Buffer.from(b) ? -1 : Buffer.from(a) > Buffer.from(b) ? 1 : 0));
  for (const p of paths) {
    const inner = createHash('sha256').update(entries[p]).digest('hex');
    outer.update(`${p}\0${inner}\n`);
  }
  return outer.digest('hex');
}

/** SHA-256 release hash of the working tree's tracked files under `root`. */
export function computeReleaseHash(root) {
  const entries = {};
  for (const p of releaseFiles(root)) entries[p] = readFileSync(join(root, p));
  return hashEntries(entries);
}

// CLI: node scripts/release-hash.mjs [repoRoot]
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = resolve(process.argv[2] ?? join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  console.log(computeReleaseHash(root));
}
