# Audit log (fixture: validly approved)

## 6. Reviewer sign-off

| Review | Status |
|---|---|
| Human accuracy review | Done |

### How to record approval (for the human reviewer only)

1. Delete the bold release-status line above (the gate rejects any negated approval wording, so it must go).
2. Add exactly one line, on its own, not indented, outside any code block, in this exact form:

```text
APPROVED FOR RELEASE — Reviewer: <your full name> — Date: YYYY-MM-DD — Source-SHA256: <hash from step 1>
```

APPROVED FOR RELEASE — Reviewer: Marcus T. Hill — Date: 2026-12-01 — Source-SHA256: d40923773b460a70a9dd783e1e9125c9af9baab120e67f593985d65e9d2e0d06
