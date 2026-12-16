---
name: review
description: Stage 4 of ostack:go: independent review. Use only inside an ostack pipeline run.
---
# review — separate eyes, cited evidence

Outcome: `.ostack/changes/<id>/review.md` — findings that each survived verification, fixes applied, and a receipt bound to the reviewed tree.

## Steps
1. Write the diff to a file: `git diff <base>...HEAD > .ostack/changes/<id>/diff.patch`. Reviewers read the file; never paste it.
2. Dispatch in parallel, each in a fresh context, each given only the diff file, `proposal.md`, `specs/` and `CODING_STANDARDS.md` if present (not the plan's reasoning, not the ledger):
   - `reviewer` — correctness, tests, error paths (always).
   - Built-in `/security-review` (or the `reviewer` with a security brief) when the diff touches auth, input parsing, SQL, shell, file paths, secrets, network or LLM output.
   - Add a focused reviewer only when the diff warrants it: data migrations, performance-critical paths, public API changes, accessibility for UI.
3. Evidence gate — keep a finding only if it has: `path:line`, a concrete failure scenario (input → wrong result), and either a reproduction you ran or a quoted line that proves it. Drop the rest. Ignore reviewers' severity labels; assign your own after reproducing.
4. Fix kept findings (test-first). Re-run the suite.
5. Write the receipt at the top of `review.md`:
   ```
   tree: <git rev-parse HEAD^{tree}>   reviewers: <models used>   author model: <yours>
   ```
   Any commit after the receipt voids it — re-review the new diff.

## Verification
Every kept finding is fixed or has a Ruling; suite green `(verified: <cmd>)`; receipt tree equals current `HEAD^{tree}`.

## Red flags
"Looks good overall" · findings without a failure scenario · reviewing your own work in the same context · reviewer given the implementer's explanation.

## Autonomous defaults
Fix all findings that pass the evidence gate; list dropped findings (one line each, why) at the end of `review.md`.
