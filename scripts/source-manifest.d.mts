export interface ManifestEntry { path: string; sha256: string }
export interface Manifest { format: string; hash: string; fileCount: number; files: ManifestEntry[] }
export const MANIFEST_PATH: string;
export const MANIFEST_FORMAT: string;
export const COVERED_DIRS: string[];
export const COVERED_FILES: string[];
export const ROOT_FILE_PATTERN: RegExp;
export const AUDIT_FILE_PATTERN: RegExp;
export const AUDITED_PATHS: string[];
export const REQUIRED_FILES: string[];
export function listCoveredFiles(root?: string): { files: string[]; errors: string[] };
export function fileDigest(root: string, rel: string): string;
export function hashOfEntries(entries: ManifestEntry[]): string;
export function scanSource(root?: string): { entries: ManifestEntry[]; errors: string[]; hash: string };
export function computeSourceHash(root?: string): string;
export function buildManifest(root?: string): { errors: string[]; manifest: Manifest };
export function verifyManifest(root?: string, opts?: { required?: string[] }): { ok: boolean; hash: string | null; errors: string[]; fileCount: number };
export function writeManifest(root?: string, opts?: { required?: string[] }): { ok: boolean; errors: string[]; manifest: Manifest };
