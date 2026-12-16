---
name: go
description: Run ostack's pipeline for feature-sized work — spec → plan → build → verify → review → QA → PR → lesson. Use when the user confirms they want autopilot / the full pipeline, says "ostack go", or asks to take an idea to a pull request. Do not use for questions or one-line fixes.
argument-hint: "<what to build>"
---
# ostack go — the pipeline router

Outcome: an open pull request whose description shows what was verified, every Ruling made, and the assumptions taken — or a clear blocker. Never merge.

## Before starting
1. If the user has not explicitly chosen the full pipeline in this conversation, ask once with the question tool: "Run full ostack autopilot? (Recommended)" / "Lighter: build + verify only" / "Just answer or plan". Lighter → follow `build` then `review` on the current branch, skip the rest.
2. Pick a change id: short kebab-case slug of the goal. Work dir: `.ostack/changes/<id>/`. Create a branch `ostack/<id>` (or a worktree if the tree is dirty).
3. Record the run so the Stop contract can hold you to each stage's outputs:
   `ostack stage <id> <stage>` (writes the run file; see each stage's "Produces").

## Stages (invoke each skill in order; each produces files the next one reads)
| Stage | Skill | Produces |
|---|---|---|
| intake | `ostack:intake` | `proposal.md`, `specs/*.md` (delta scenarios) |
| plan | `ostack:plan` | `plan.md`, `analysis.md` |
| build | `ostack:build` | commits, `ledger.md` |
| review | `ostack:review` | `review.md` (receipt with tree SHA) |
| qa | `ostack:qa` (web/UI changes only) | `qa.md` + screenshots |
| ship | `ostack:ship` | open PR URL in `ledger.md` |
| compound | `ostack:compound` | ≤1 lesson, in its strongest form |

Run heavy stages (build tasks, review, critic) in subagents with fresh context; pass file paths, never pasted content. You orchestrate and collect — never end a turn waiting on background work.

## Rules while running
- Decide, don't stall (P4): log `Ruling: <what> — <why> — <cost if wrong>` in `ledger.md` and continue. Stop only for the four P4 cases.
- If the same stage fails its gate twice for the same reason, attack the premise (P6) before a third attempt.
- At 65% context: update `STATE.md` with `ostack:checkpoint`, then continue in subagents.

## Red flags
"I'll skip the spec, it's obvious" · "review can wait" · merging because CI is green · editing the spec to match what was built.

## Autonomous defaults (headless `ostack run autopilot`)
No question tool: take the recommended option at every choice, record it as a Ruling, and list it under "Decisions for the human" in the PR.
