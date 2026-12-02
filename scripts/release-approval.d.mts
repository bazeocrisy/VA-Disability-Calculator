export type ReleaseApprovalResult =
  | { ok: true; reviewer: string; date: string; sourceHash: string }
  | { ok: false; reason: string };

export function checkReleaseApproval(
  markdown: string,
  reviewer: string,
  opts: { sourceHash: string; today?: string },
): ReleaseApprovalResult;
