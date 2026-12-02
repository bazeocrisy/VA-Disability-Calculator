# Audit log (fixture: validly approved)

## 6. Reviewer sign-off

| Review | Status |
|---|---|
| Human accuracy review | Done |

### How to record approval (for the human reviewer only)

1. Delete the bold release-status line above (the gate rejects any negated approval wording, so it must go).
2. Add exactly one line, on its own, not indented, outside any code block, in this exact form:

```text
APPROVED FOR RELEASE — Reviewer: <your full name> — Date: YYYY-MM-DD — Source: sha256:<64 hex digits printed by: node scripts/release-approval.mjs --hash>
```

APPROVED FOR RELEASE — Reviewer: Marcus T. Hill — Date: 2026-12-01 — Source: sha256:abababababababababababababababababababababababababababababababab
