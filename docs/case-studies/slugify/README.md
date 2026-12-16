# Case study: one sentence → reviewed, tested branch in 7½ minutes

The first live `ostack run autopilot` run (2026-12-11), on a tiny Python repo with nobody watching. Every file it produced is in [`artifacts/`](artifacts/), unedited apart from temporary paths.

```bash
ostack run autopilot "add a slugify(text) function to textkit that lowercases, strips accents, and joins words with hyphens"
```

## What happened

| Stage | Time | Cost | What it produced |
|---|---:|---:|---|
| intake | 52 s | $0.32 | [`proposal.md`](artifacts/proposal.md): why, scope, out of scope, a **frozen** block of things that must stay true, and 7 assumptions written down instead of asked. Plus [delta specs](artifacts/specs/) with WHEN/THEN scenarios. |
| plan | 134 s | $0.68 | [`plan.md`](artifacts/plan.md): 2 tasks, each with files, a failing test to write first, and a verify command. An independent **critic** raised 7 items; 5 were accepted and 2 were turned down with a logged reason. [`analysis.md`](artifacts/analysis.md) maps every scenario to a task. |
| build | 111 s | $0.51 | Test-first commits: `T1: Add slugify tests (red)`, then `T2: Implement slugify (green)`. |
| review | 112 s | $0.62 | Two fresh **reviewer** agents. They found a bug the author missed: some Unicode whitespace characters (U+0085, U+1680, U+2028, U+2029) glued words together, so `slugify('Hello\u2028World')` returned `helloworld`. The reviewer reproduced it, fixed it test-first, re-reviewed in a fresh context, then **swept every Unicode code point** with zero bad outputs. Three other findings were dropped, each with a reason (already decided, out of scope, or no failure scenario). The receipt is bound to the git tree hash. |
| qa | 8 s | $0.09 | Recorded "N/A: pure library function, no UI". It did not invent work. |
| ship | 19 s | $0.11 | Checked every precondition. There was no git remote, so it **stopped and reported** instead of improvising. It did not merge or push to main. |
| compound | 13 s | $0.11 | "Sediment: none": the lesson was already captured as a regression test. It did not add a note for the sake of having one. |
| **total** | **~7½ min** | **$2.45** | 4 commits, 50 lines, 24 logged Rulings, 0 questions asked |

## Why this matters

- **Right the first time is the point.** The bug the reviewer caught is the kind a single-pass agent ships. The reviewer was a separate agent that never saw the author's reasoning (principle P5), and it had to *reproduce* every finding before keeping it.
- **Nothing was asked, and nothing was hidden.** Each judgement call became a `Ruling: what — why — cost if wrong` line in [`ledger.md`](artifacts/ledger.md). A PR body would list them under "Decisions for the human".
- **It knew when to stop.** No remote meant no PR, and it said so. No UI meant no QA theatre. No real lesson meant no new rule.
- **It found a bug in ostack itself.** The run before this one failed: the stage skills were hidden from the model, and the stage sessions **refused to fake the skill's workflow**, explaining why in the ledger. That one-line fix is commit `d5ad62d`. This is how the self-improvement loop is meant to work: real usage exposes the problem, and the fix is small and checked.
