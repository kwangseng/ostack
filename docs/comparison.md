# How ostack compares

ostack started as a study of the popular Claude Code setups ([research notes](../SOURCES.md)). Each one has a real insight. ostack keeps those insights, makes them measurable, and drops the parts that cost context without improving results.

| | superpowers | gstack | everything-claude-code | compound-engineering | GSD | **ostack** |
|---|---|---|---|---|---|---|
| Core idea | Methodology as auto-triggering skills | A virtual team of roles | A specialist for everything | Each task makes the next easier | Fight context rot | **Accuracy first, measured, self-improving** |
| Always-on context* | ~0.7k | ~2.2k (core 10) | ~40k+ (full) | ~6–9k | ~5–7k | **~1.6k** |
| Spec → plan → build → review → PR | Partial (plans, two-stage review) | Yes (role skills) | Partial | Yes | Yes | **Yes, headless or interactive, one fresh session per stage** |
| Independent review with a reproduction requirement | Two-stage review | Checklist + confidence | Evidence gate | Many parallel reviewers | Plan checker | **Fresh-context reviewer must reproduce; receipt bound to the tree hash** |
| Deterministic safety hooks | Minimal | Some | Many (64 scripts) | Few | Context monitor | **One process, shell-parsed, self-protecting** |
| Learns from your sessions | — | — | "Instincts" (observes every tool call) | Solutions docs | — | **Signals → eval-gated changes to itself** |
| Proves a change helps before keeping it | — | Cuts skills that lose evals (manual) | Approval gate | — | — | **Paired evals + holdout + independent judge, automatic** |
| Removes what doesn't help | — | Manual | Profiles | Refresh pass | — | **Prune, trim and downgrade modes, gated the same way** |
| Optimises cost | — | — | — | — | — | **Yes, but only when accuracy holds** |
| Design, brand and marketing | — | Design skills | Many skills | — | — | **Multi-brand DTCG kits, contrast checks, design critic** |
| Codex / Cursor | Ports exist | — | Partial | — | — | **Exports (experimental)** |

\* As measured or estimated in our research. For ostack, `ostack bill` gives the exact number.

## What ostack does differently

1. **It measures instead of accumulating.** Every popular setup grows. ostack can only grow when evals show the growth helps, and it actively looks for things to delete.
2. **Accuracy beats cost, explicitly.** "Cheaper" is a second-place objective, enforced in code that the loop cannot edit.
3. **Hooks, not hope.** Anything that can be enforced deterministically is enforced that way (principle P7). Prose rules are kept for what actually needs judgement.
4. **Separation of powers.** The author never reviews its own work, the generator never judges its own change, and reviewers never see the author's reasoning.
5. **It asks once, then gets out of the way.** Feature-sized work gets one question ("run the full pipeline?"). After that, judgement calls become logged Rulings instead of interruptions.
6. **It is yours.** Private learnings, multiple brands, your stacks. And it adapts to how *you* work, not to an average user.

## Where others are still ahead
- **superpowers** has a smaller always-on footprint. ostack's evolve `trim` mode is designed to close that gap, but only when the evals show trimming doesn't hurt.
- **gstack** has much deeper real-browser QA tooling.
- **ECC** has far more specialist skills, if you want breadth over measurement.
- ostack's Codex and Cursor adapters are generated but not yet verified on those tools.
