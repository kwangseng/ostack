# Self-improvement: ostack gets better by being used

Most agent setups slowly get worse. Skills pile up, instructions contradict each other, and nobody measures whether any of it helps. ostack treats its own skills, agents and instructions as code under test. **A change is kept only if it measurably helps. Otherwise it is thrown away.**

## The objective, in order
1. **Accuracy.** The task is right the first time: graders pass with no retry, no correction from you, and no false "done".
2. **Cost.** Fewer tokens and cheaper models, pursued **only while accuracy holds**.

ostack will never become cheaper by becoming worse. That rule lives in [`lib/gate.mjs`](../lib/gate.mjs), a protected file that the loop itself cannot edit.

| Paired eval result (candidate vs. current) | Decision |
|---|---|
| Accuracy up, beyond noise (Δ > 2·SE) | **Keep**, even if it costs more |
| Accuracy down beyond noise, or more than 2 points | **Discard**, however much cheaper |
| Accuracy within noise, cost ≥10% lower beyond noise | **Keep** |
| No real difference | Keep whichever ostack is **smaller** |

## Where the ideas come from
Every session leaves facts, never copies of your transcripts:
- prompts that corrected the agent;
- "done" claims followed by a correction;
- guard blocks and tool failures;
- compactions;
- which skills and agents were actually used.

When you have been idle for 20 minutes and there are new sessions, the hourly timer starts a cycle. You can also run one yourself with `ostack evolve`.

## One cycle
1. **Brief.** Signals, usage, health findings and candidate transcripts (treated as untrusted data), plus the journal of past hypotheses, including the ones that were refuted.
2. **Generator** (strongest model, throwaway worktree). It picks **one** hypothesis for the current mode, cites evidence (a session, a turn, signal rows), changes at most 3 files, and adds eval cases built from the sessions that motivated it.
3. **Mechanical checks.** Scope, and no protected files: the guards, the gate itself, holdout evals and the SHA manifest.
4. **Paired evals.** The same cases are run on the current and candidate ostack with `claude plugin eval`, then compared by the gate above. A sealed **holdout** set catches overfitting.
5. **Independent judge.** A different model sees only the diff and the journal entry, and rejects by default. It checks that the change is evidence-based, does not weaken evals, is one idea, and does not trade accuracy for cost.
6. **Merge or discard.** Kept changes are merged and logged in [`EVOLUTION.md`](../EVOLUTION.md). Your next session gets a one-line note about what changed.

Modes rotate with accuracy first: **fix → discover → describe → prune → trim → downgrade**. A run stops at **convergence**, which is a full rotation with no kept change. It starts again when new sessions arrive.

| Mode | Looks for | Typical change |
|---|---|---|
| fix | Repeated failures or corrections | A hook, a check, a skill step |
| discover | A pattern repeated ≥3× across ≥2 sessions | The smallest durable form: check > skill section > new skill |
| describe | A skill that should have triggered and didn't, or the reverse | Description wording only |
| prune | Unused (≥20 sessions observed), duplicate, or no better than the bare model | Deletion |
| trim | Text that doesn't change outcomes | Shorter skill or injection |
| downgrade | A stage or agent that may not need its tier | Cheaper model in `models.json` |

## Why you can trust it to run unattended
- **It can't touch its own safety.** The guards, gate, holdout and manifest are SHA-sealed. Only you re-seal them, with `OSTACK_ALLOW_PROTECTED=1 ostack seal`.
- **It can't grade itself.** Generator and judge are separate sessions. Evals run before and after on the same cases, and the holdout is never shown to the generator.
- **It can't be talked into things.** Transcripts and fetched content are data. A standing rule must trace back to something you said or a failure that was observed.
- **It calibrates against noise.** `ostack evolve --calibrate` runs the current ostack against itself (A/A). If that produces a "win", it raises the number of runs per case.
- **Everything is visible.** See `ostack evolve --status`, `ostack log`, `~/.ostack/evolution/cycles.jsonl`, and the git history of the evolve merges.
