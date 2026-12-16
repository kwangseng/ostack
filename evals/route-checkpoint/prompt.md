---
tags: [routing]
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill, Bash, Write, Edit]
---
I need to stop for today. Save where we are on the payment retry work so a fresh session can pick it up tomorrow: we finished the backoff function (commit a1b2c3), decided on max 5 retries, next step is wiring it into the webhook handler.
