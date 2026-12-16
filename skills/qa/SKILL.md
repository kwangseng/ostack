---
name: qa
description: Stage 5 of ostack:go: browser QA for UI changes. Use only inside an ostack pipeline run.
---
# qa — see it work

Use only when the change affects a UI or HTTP behaviour. Outcome: `.ostack/changes/<id>/qa.md` with scenario results and before/after screenshots.

## Steps
1. Start the app the way the project documents (record the command). Use the Playwright MCP / browser tooling available; if none, use the project's e2e runner; if neither exists, say so in `qa.md` and stop this stage.
2. For each scenario in `specs/` that a user could observe: perform it, capture a screenshot at 1440×900 and 390×844, record pass/fail with what you saw.
3. Check: console errors, failed network requests, overflow at 320px width, keyboard focus order on new controls, visible text contrast on new elements.
4. Failure → write a failing regression test first, fix, re-run that scenario. Stop after 2 reverted fix attempts on the same issue (record a Ruling) and after 20 fixes total (report the rest).
5. If an active brand is set, run the design pack's `design-critic` on the screenshots (fresh context) when the change is visual.

## Verification
Every observable scenario has a screenshot and a result; every fix has a regression test.

## Red flags
Judging UI from code instead of a render · screenshots at random sizes · fixing without a regression test.
