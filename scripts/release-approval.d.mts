export type ReleaseApprovalResult =
  | { ok: true; reviewer: string; date: string; sourceHash: string }
  | { ok: false; reason: string };

export const AUDITED_PATHS: string[];
export function computeSourceHash(root?: string): string;
export function checkReleaseApproval(
  markdown: string,
  reviewer: string,
  today?: string,
  currentSourceHash?: string,
): ReleaseApprovalResult;
