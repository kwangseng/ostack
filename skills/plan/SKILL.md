---
name: plan
description: Stage 2 of ostack:go: write the task plan. Use only inside an ostack pipeline run.
---
# plan — plans are prompts

Outcome: `.ostack/changes/<id>/plan.md` that a fresh implementer subagent can execute task by task, plus `analysis.md` showing it covers the spec.

## Steps
1. Scout in parallel (subagents, cheap model, read-only): reusable code and patterns (reuse ladder, P2), the test/lint/type commands, prior learnings that match. Ask for `path:line — what — ≤6 words` lines.
2. Draft `plan.md`:
   - Header: goal, approach in 3 sentences, commands for test/lint/typecheck, the quality baseline (current failing tests/warnings — the ratchet floor, P3).
   - Tasks, each 2–15 minutes of work, in dependency waves:
     ```
     ### T<n>: <title>   (wave <w>, depends: T<a>)
     read: <files>      write: <files>
     do: <concrete action with real names and values — never "align X with Y">
     test-first: <the failing test to write, and its expected failure>
     verify: <exact command>     done: <observable condition>
     ```
3. Independent critique (P5): dispatch the `critic` agent with only `proposal.md`, `specs/`, and `plan.md` (not your reasoning). Fix what it finds; at most 3 rounds. Same objection twice → write a Ruling and move on.
4. Write `analysis.md`: a table mapping every requirement/scenario → task(s), and every task → requirement. Any gap or orphan is a defect; fix the plan.

## Verification
Every scenario maps to a task with a verify command; every task's `write:` files are named; `ostack check-change <id>` passes.

## Red flags
Tasks without verify commands · tasks touching unnamed files · "refactor as needed" · plan that changes `<frozen>` intent.

## Autonomous defaults
Accept the critic's must-fix items; record should-fix items you skip as Rulings.
