# Contributing

1. `npm test`, `node bin/ostack check` and `node bin/ostack bill` must pass (the last stays at ≤ 1700 always-on tokens).
2. Hooks must never throw: put logic in `lib/` with tests, and keep the hook a thin `runHook` wrapper.
3. A new model-invocable skill needs a routing eval in `evals/` (see existing cases) and the skeleton Outcome → Steps → Verification → Red flags → Autonomous defaults.
4. Prefer deleting to adding. Credit borrowed ideas in `SOURCES.md`.
5. Protected files (`lib/config.mjs` → `protected`) need a maintainer to re-seal with `OSTACK_ALLOW_PROTECTED=1 node bin/ostack seal`; include the updated `ostack.protected.sha256` in your PR.
