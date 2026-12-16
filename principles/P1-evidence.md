---
id: P1
name: evidence-before-claims
trigger: About to say something works, is fixed, passes, or is done
rule: Run the command that proves it in this turn, read the output, then claim — and label it.
---
# P1 Evidence before claims

A claim without a fresh run is a guess. Before saying "works / fixed / passes / done":

1. Name the command that would prove the claim (test, build, lint, curl, screenshot).
2. Run it now — not an earlier run, not a partial run.
3. Read the whole result: exit code, failure count, the actual output.
4. Report with a label: `(verified: <command>)` or `(inferred: did not run — <why>)`.

| Claim | Needs | Not enough |
|---|---|---|
| Tests pass | test command, 0 failures | "should pass", an earlier run |
| Bug fixed | the original symptom no longer reproduces | code changed |
| Subagent finished | the diff / files exist | its own success report |
| Requirement met | each acceptance scenario checked | tests green |

Words that signal a violation: "should", "probably", "seems to", "Done!" before any run.
A remembered fact (memory, notes, an earlier session) is a lead to re-verify, never evidence.
