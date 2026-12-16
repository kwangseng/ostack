# Source map

ostack ports **ideas**, not code. Each row shows the source of an ostack mechanism and what was changed when porting it. Tool plugins are depended on, not copied (see "Depends on").

| ostack mechanism | Where | Source(s) | What changed |
|---|---|---|---|
| Methodology as skills; description is the only trigger | `skills/` | obra/superpowers, anthropics/skills | No ALL-CAPS pressure and no "1% → must invoke". Pipeline stages are hidden (`disable-model-invocation`) behind one router. |
| Writing skills test-first against a baseline | `skills/write-skill` | superpowers (writing-skills), anthropics/skills (skill-creator) | Uses `claude plugin eval` with a no-plugin baseline arm. |
| Rulings, not stalls; 4 stop conditions | P4, `go`, `build` | superpowers, gstack (autoplan decisions) | Rulings are logged in `ledger.md` and surfaced in the PR. |
| Delegation/worker contract; reviewer evidence gate | `WORKER_CONTRACT`, `review`, `agents/reviewer` | affaan-m/everything-claude-code | Gate requires path:line + failure scenario + reproduction. |
| Config-protection, secrets, destructive-command guards; hook profiles + kill switches | `hooks/guard.mjs`, `lib/rules.mjs` | ECC, disler/claude-code-hooks-mastery | One process for all guards; autopilot turns "ask" into "deny". |
| PreCompact save → SessionStart re-inject | `hooks/pre-compact.mjs`, `lib/handoff.mjs` | ECC, hooks-mastery | Mechanical (first request verbatim + newest turns), not an LLM summary. |
| Context meter | `hooks/post-tool.mjs` | ECC, GSD context monitor | Exact % from statusline when available; learns the model's window size. |
| Skill-contract Stop hook | `hooks/stop.mjs`, `lib/change.mjs` | garrytan/gstack | Contract = files each stage must produce. |
| Context bill; cut skills that lose evals | `ostack bill`, `lib/gate.mjs` | gstack | Budget 1.7k tokens always-on; gate is accuracy-first, then cost. |
| STATE.md; plans-as-prompts with verify/done; goal-backward verification; deviation rules | `checkpoint`, `plan`, `build`, `agents/verifier` | gsd-build/get-shit-done | Markdown tasks, not XML. |
| Learnings with frontmatter, update-not-duplicate, refresh/prune | `lib/learn.mjs`, `compound` | EveryInc/compound-engineering-plugin | Private store `~/.ostack/projects/<hash>/`; staleness via cited paths. |
| Conditional reviewer dispatch by diff content | `review` | compound-engineering | At most 1–3 reviewers, not 6–15. |
| Delta specs with WHEN/THEN scenarios; archive into living specs | `intake`, `ship` | Fission-AI/OpenSpec | Checked by `ostack check-change`. |
| ≤3 NEEDS CLARIFICATION; spec↔plan coverage analysis | `intake`, `plan` | github/spec-kit | — |
| Reuse ladder; `shortcut:` markers | P2 | DietrichGebert/ponytail | — |
| Generator/judge separation; default-reject judge | `lib/evolve.mjs` | theprint/nfh-self-improvement-loop | Judge is AND-gated with paired evals. |
| Eval-gated self-modification, keep-if-better loop | `lib/evolve.mjs`, `lib/gate.mjs` | karpathy/autoresearch, NousResearch/hermes-agent-self-evolution, skillberry-ai/cap-evolve, alchaincyf/darwin-skill | Lexicographic objective (accuracy, then cost); A/A calibration; sealed holdout; protected-file manifest. |
| Model tiering per role | `harness/models.json`, agent `model:` | wshobson/agents, oh-my-claudecode | Tiers, not model ids; `downgrade` evolve mode tests cheaper tiers. |
| Critic before code; pre-mortem attitude | `agents/critic` | oh-my-claudecode (planner↔critic), BMAD (elicitation) | — |
| Brand kit, DTCG tokens, anti-generic UI rules, design critic | `brand-kit`, `ui`, `agents/design-critic`, `lib/brand.mjs` | anthropics/skills (frontend-design), Leonxlnx/taste-skill, nextlevelbuilder/ui-ux-pro-max-skill, fatihaydost/brand-identity-skill | Deterministic contrast check in `ostack brand check`. |
| Marketing copy and launch | `copy`, `launch` | coreyhaines31/marketingskills, blader/humanizer | Brand voice from kit; no invented proof. |
| *stack naming/packaging inspiration | — | t3dotgg/tstack, pstack variants, mstack variants | Name chosen to avoid collisions (kstack is taken). |

## Depends on (not copied)
Built-in `/code-review`, `/security-review`, `claude plugin eval`. Optional: Playwright MCP (qa), language-server plugins, context7 (docs lookups).
