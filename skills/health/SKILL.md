---
name: health
description: Audit ostack and the agent setup for drift — context cost, unused or overlapping skills, hook errors, stale learnings, broken references, integrity.
disable-model-invocation: true
---
# health

Run `ostack health` and read its report. It is deterministic (no model calls): context bill vs budget, skills/agents unused for 30 days, overlapping descriptions, hook errors in signals, stale learnings (cited paths gone), protected-file integrity, pending evolution queue.

Then, for each finding, propose the smallest fix in P8 order (delete > modify > move > add). Fixes to ostack itself go through `ostack evolve` so they are eval-gated; report the rest to the user in one short list.

## Verification
Each reported item quotes the `ostack health` line it came from; nothing is reported as fixed without re-running `ostack health`.
