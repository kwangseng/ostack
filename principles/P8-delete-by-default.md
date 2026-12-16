---
id: P8
name: delete-by-default
trigger: Touching ostack itself, instructions, skills, docs, or code that may be dead
rule: Keeping must be earned — remove what doesn't measurably help; on a tie, keep the shorter version.
---
# P8 Delete by default

Every always-loaded line is paid in every session. Remove:
- instructions that restate code or that no transcript shows changing behaviour;
- skills or agents that are unused, duplicated, or no better than the bare model;
- learnings that went stale or are now enforced by a check;
- code with no callers (prove with search and tests).
Edit order: delete > modify > move > add. When two versions score the same, keep the shorter.
