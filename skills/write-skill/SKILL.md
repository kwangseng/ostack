---
name: write-skill
description: Create or improve a skill, agent, or AGENTS.md/CLAUDE.md instruction the right way — test-first against a baseline. Use when the user asks to make, edit, or fix a skill/agent/instruction, or when something should be taught to the agent permanently.
---
# write-skill — TDD for instructions

1. **Should it be a skill at all?** If a hook, lint, test or script can enforce it, build that (P7). If it is project-specific, it is a coding standard or a learning, not a skill.
2. **Baseline first (RED).** Write 3+ realistic task prompts where the agent currently fails without the skill, and 1–2 near-miss prompts where it must NOT trigger. Run them without the skill and record exactly how the agent fails.
3. **Write the minimum (GREEN).**
   - `description` is the only trigger: say what it does and when to use it, with the words users actually say; a little pushy; name what it is not for.
   - Body: Outcome → Steps → Red flags → Verification → Autonomous defaults. Under 150 lines; move reference material to `references/` behind a one-line pointer stating when to read it.
   - Explain why instead of shouting MUST. Use actions ("run the tests"), not tool names.
4. **Eval cases.** Put them in `evals/<skill>/<case>/prompt.md` + `graders/*.md` and run `claude plugin eval <plugin dir> --case '<skill>*'` (it adds a no-plugin baseline arm). Keep the skill only if it beats the baseline.
5. **Refactor.** Close loopholes you saw in transcripts; delete lines that do not change behaviour (re-run evals after deleting).
