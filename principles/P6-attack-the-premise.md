---
id: P6
name: attack-the-premise
trigger: Two attempted fixes that share an assumption have failed the same check
rule: Stop patching; write the shared premise down and test it directly before any further fix.
---
# P6 Attack the premise

When two or more fixes built on one assumption have failed the same gate, the assumption is the suspect.
1. Write the premise in one sentence.
2. Design the cheapest experiment that would falsify it; run it.
3. Keep an "excluded approaches" list; before any retry, state "this differs from failure N in X".
Also apply to numbers: when a metric surprises you, ask "why not double?" and list what else it could be measuring (errors, cached or skipped work, code that never ran).
