---
name: ship
description: Stage 6 of ostack:go: open the PR, never merge. Use only inside an ostack pipeline run.
---
# ship — PR, never merge

Outcome: a pushed branch and an open PR; URL recorded in `ledger.md`.

## Steps
1. Preconditions (stop and fix if any fails): review receipt tree == `git rev-parse HEAD^{tree}`; full suite green in this turn; no new skips/ignores vs baseline; branch is not main/master.
2. Push the branch (`git push -u origin ostack/<id>`). If there is no remote, stop here and report the branch.
3. Open the PR (`gh pr create`) with this body:
   ```
   ## Why            <from proposal.md>
   ## What changed   <bullets, by capability>
   ## Scope          <in / out>
   ## Verification   <each scenario → how it was verified (command or screenshot)>
   ## Tradeoffs & blast radius
   ## Decisions for the human   <Rulings and assumptions worth a look, one line each>
   ## Not verified   <anything you did not or could not check>
   ```
   Lead with the problem, not the code. Mark agent authorship plainly.
4. Do not merge, approve, or enable auto-merge. The human merges.
5. After merge (a later session may notice): archive the change — apply its delta specs into `.ostack/specs/` and move the folder to `.ostack/changes/archive/<date>-<id>/`.

## Red flags
"CI is green so I merged" · a PR body that claims checks not run in this turn · hiding Rulings.
