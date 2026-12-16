---
id: P2
name: smallest-complete-change
trigger: About to write new code, a new file, a dependency, or an abstraction
rule: Climb the reuse ladder first; ship the smallest change that fully solves the goal — never by cutting validation, error handling, security, or accessibility.
---
# P2 Smallest complete change

Reuse ladder — stop at the first rung that works:
1. Does this need to exist at all? (Ask what breaks if it doesn't.)
2. Does it already exist in this codebase? Search before writing.
3. Does the standard library do it?
4. Does an already-installed dependency do it?
5. Can an existing function be extended by a few lines?
6. Only then write new code — the minimum that is complete.

"Complete" is not negotiable: validation, error paths, security checks, a11y and the test that proves it ship with the change. Lazy code without its check is unfinished.
No speculative abstraction, no "for later" options, no TODO stubs. If you knowingly take a shortcut, mark it in code: `shortcut: <the limit>, upgrade when <trigger>`.
