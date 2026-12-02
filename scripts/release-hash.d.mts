export const EXCLUDED_FROM_RELEASE_HASH: string[];
export function releaseFiles(root: string): string[];
export function hashEntries(entries: Record<string, string | Uint8Array>): string;
export function computeReleaseHash(root: string): string;
