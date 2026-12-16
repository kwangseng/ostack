---
name: build
description: Stage 3 of ostack:go: implement the plan test-first. Use only inside an ostack pipeline run.
---
# build — one fresh implementer per task

Outcome: every task in `plan.md` committed, each with a passing verify command, and `ledger.md` recording Rulings and deviations.

## Per task
1. Dispatch an `implementer` subagent with: the task block, the paths in `read:`, the test/lint commands, and the worker contract. Not the conversation.
2. The implementer works test-first: write the failing test, run it, watch it fail for the expected reason, write the minimum code, run it green, run the wider suite, commit `T<n>: <title>`.
3. Deviation rules for the implementer:
   - Bug or missing critical piece directly blocking the task → fix it, note it.
   - Anything changing architecture, public interfaces, data model or scope → stop that task and report back.
4. Task review: dispatch the `reviewer` agent on that task's diff (base..head) with the task block. Two verdicts: spec ✅/❌, quality ✅/❌. Fix loop at most twice, then attack the premise (P6).
5. Check the diff touched only the task's `write:` files (`git diff --name-only`); explain any extra in the ledger.
6. Append to `ledger.md`: task, commit, verify result `(verified: <cmd>)`, deviations, Rulings.

## After the last task
Run the full test/lint/typecheck. Compare with the baseline in `plan.md`: nothing that passed may now fail; no new warnings/ignores/skips (P3). Then goal-backward check with the `verifier` agent: for each scenario, what must be TRUE, EXIST and be WIRED — and is it? Unmet → append tasks to `plan.md` and continue (never edit the spec to match the code).

## Red flags
Writing code before a failing test · "tests pass" without a run in this turn · trusting an implementer's success report without the diff · skipping or loosening a check.

## Autonomous defaults
Never pause between tasks to check in. The only stops are the four P4 cases.
