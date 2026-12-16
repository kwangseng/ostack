---
name: intake
description: Stage 1 of ostack:go: write the change spec. Use only inside an ostack pipeline run.
---
# intake — from request to change spec

Outcome: `.ostack/changes/<id>/proposal.md` and `specs/<capability>.md` that a planner can work from without asking anything.

## Steps
1. Read what exists first: the request, `.ostack/specs/` (living specs), relevant code (send a scout subagent; get `path:line` pointers back), and the private learnings titles in your context.
2. Write `proposal.md`:
   - **Why** (problem from the user's side, 2–4 sentences) · **What changes** (bullets) · **Out of scope**.
   - **Intent & boundaries** inside `<frozen>` … `</frozen>`: what must stay true, what must never happen. Later stages may not edit this block.
   - **Assumptions**: every guess you made, one line each.
3. Write delta specs `specs/<capability>.md` (capability = durable system behaviour, not this task's name):
   ```
   ## ADDED Requirements            (or MODIFIED / REMOVED / RENAMED)
   ### Requirement: <name>
   The system SHALL <behaviour>.
   #### Scenario: <name>
   - WHEN <condition>
   - THEN <observable result>
   ```
   Every requirement has ≥1 scenario. Scenarios are the acceptance tests — make them observable.
4. Ambiguity: mark at most **3** items `[NEEDS CLARIFICATION: <question>]` — only those where a wrong guess would waste the build. Ask them in ONE question-tool call with concrete options. Everything else becomes a recorded assumption.
5. Large effort (more than one session of build)? Split into sequential changes and say so in `proposal.md`.

## Verification
`ostack check-change <id>` passes (structure, scenarios present, ≤3 clarifications, frozen block present).

## Red flags
Requirements without scenarios · "handle errors appropriately" (vague — name the error and result) · scope creep beyond the request · asking more than 3 questions.

## Autonomous defaults
Answer your own clarifications with the most conservative reasonable choice; record each as an assumption and a Ruling.
