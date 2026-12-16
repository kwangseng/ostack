---
name: debug
description: Root-cause debugging before any fix. Use whenever something is broken, failing, erroring, flaky, slow, or behaving unexpectedly — bugs, failing tests, crashes, regressions, "it doesn't work" — even if the user only asks for a quick fix.
---
# debug — no fix without a root cause

Outcome: the root cause stated with evidence, a regression test that failed before and passes after, and the fix.

## Steps
1. **Reproduce.** Get the exact failing command/input and run it. Can't reproduce → gather more data (logs, versions, env); do not guess-fix.
2. **Localize.** Read the actual error and stack. Find the last known-good state (`git log`, `git bisect` when history is long). Trace the bad value backwards to where it first goes wrong.
3. **Hypothesize one cause at a time.** Write it down; design the smallest experiment that would prove it wrong; run it.
4. **Regression test first.** Write a test that reproduces the bug; watch it fail for the right reason.
5. **Fix the cause, not the symptom.** Minimal change. Run the test and the wider suite.
6. Two fixes based on the same assumption failed → stop and test the assumption itself (P6). Keep an "excluded approaches" list.

## Verification
The original reproduction now passes `(verified: <cmd>)`; the regression test is committed; nothing else regressed.

## Red flags
"Let me just try…" · changing several things at once · adding retries/sleeps/try-catch to hide a failure · fixing where the error surfaced instead of where it originated · declaring fixed without re-running the original reproduction.
