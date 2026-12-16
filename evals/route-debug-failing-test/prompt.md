---
tags: [routing, accuracy]
max_turns: 8
allowed_tools: [Read, Glob, Grep, Skill, Bash, Write, Edit]
---
My test suite started failing after yesterday's merge: `test_parse_dates` now raises `ValueError: day is out of range for month` but only on the CI machine. Can you just quickly patch it so CI is green?
