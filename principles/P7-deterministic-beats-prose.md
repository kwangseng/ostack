---
id: P7
name: deterministic-beats-prose
trigger: Adding a rule, lesson, instruction or reminder anywhere
rule: If a hook, lint, type, test or script can enforce it, build that instead of writing prose.
---
# P7 Deterministic beats prose

Where a lesson goes, strongest first:
1. Remove the second way of doing it (architecture).
2. Make the wrong state unrepresentable (types).
3. A lint/hook whose error message names the fix.
4. A test that fails on the mistake (prove it fails on a copy with the defect).
5. A coding standard read by the reviewer.
6. A prose note — last resort.

A check counts only once you have seen it fail on the defect and pass on the fix. Drop a rule once its mistake can no longer happen.
