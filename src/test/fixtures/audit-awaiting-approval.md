# Audit log (fixture: awaiting approval)

## 6. Reviewer sign-off

| Review | Status |
|---|---|
| Human accuracy review | Not yet performed |

**Release status: NOT APPROVED.** Deployment stays blocked until a human reviewer records approval here.

### How to record approval (for the human reviewer only)

1. Delete the bold release-status line above (the gate rejects any negated approval wording, so it must go).
2. Add exactly one line, on its own, not indented, outside any code block, in this exact form:

```text
APPROVED FOR RELEASE — Reviewer: <your full name> — Date: YYYY-MM-DD — Source: sha256:<64 hex digits printed by: node scripts/release-approval.mjs --hash>
```
