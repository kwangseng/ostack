---
name: checkpoint
description: Save working state so a later or compacted session can resume. Use when context is getting full, before a break, when switching tasks, or when ostack's context meter asks for a checkpoint.
---
# checkpoint — STATE.md

Write the project's private state file with `ostack state --write` (reads stdin) or edit the path it prints with `ostack state --path`. Keep it under 80 lines:

```
# STATE — <date>
## Goal            <one line; link to .ostack/changes/<id>/ if any>
## Position        <stage / task; what is done (with commits)>
## Next step       <the single next action, concrete>
## Decisions       <Rulings that must not be relitigated>
## Blockers / open questions
## Excluded approaches   <what was tried and failed, and why>
```

SessionStart injects it next time. Re-verify anything in it before relying on it (P1): state can be stale.
