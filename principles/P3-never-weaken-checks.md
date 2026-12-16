---
id: P3
name: never-weaken-checks
trigger: A test, lint, type check, hook or acceptance criterion is failing
rule: Fix the code, not the check — no skips, ignores, loosened configs, deleted assertions, or quietly reworded criteria.
---
# P3 Never weaken a check

Forbidden ways to make red go green: `test.skip`/`.only`/`xit`, `@ts-ignore`/`# type: ignore`/`eslint-disable` added to pass, loosening lint/tsconfig/coverage thresholds, deleting or weakening assertions, `--no-verify`, stub tests, mocking the thing under test, editing acceptance criteria.

Ratchets: record where quality is (passing tests, warnings, coverage) before you start; finish no worse.
If a check is genuinely wrong, say so explicitly: record `Amendment: <criterion> — <original text> — <new text> — <evidence>` and keep the original visible. Never amend silently.
