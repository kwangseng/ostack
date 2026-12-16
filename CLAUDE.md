# Working on ostack itself

- Tests: `node --test tests/*.test.mjs` (must stay green). Shape: `node bin/ostack check` (0 errors). Context cost: `node bin/ostack bill` (≤ 1700 tokens always-on).
- Hooks must never throw: wrap in `runHook`; pure logic lives in `lib/` so it can be unit-tested.
- Protected files (see `lib/config.mjs` `protected`) change only with human review, then `OSTACK_ALLOW_PROTECTED=1 node bin/ostack seal`.
- Every new model-invocable skill needs a routing eval in `evals/` and must fit the skeleton: Outcome → Steps → Verification → Red flags → Autonomous defaults.
- Prefer deleting to adding (P8). Record where an idea came from in `SOURCES.md`.
