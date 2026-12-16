# How ostack works

ostack has five layers. Each one is small, and each can be turned off on its own.

```
 you type ─► UserPromptSubmit router ─► question / small fix / bug / feature?
              │                                   │
              │                feature ─► "Run full autopilot?" (you choose)
              ▼                                   │
   SessionStart: principles + git state + STATE.md + learnings + brand
              ▼                                   ▼
   PreToolUse guards ◄── every tool call ──► skills & agents (go → intake → plan → build → review → qa → ship → compound)
              ▼
   PostToolUse context meter · PreCompact handoff · Stop contract
              ▼
   SessionEnd ─► signals + evolution queue ─► (idle) ostack evolve ─► eval gate ─► better ostack
```

## 1. Always-on context (≈1.6k tokens)
Everything else loads on demand. What is always present:
- **Principles index.** P1–P8, one line each ("when … → rule"). The full text is read only when a principle applies.
- **Skill and agent descriptions.** These are the only thing that triggers them. Pipeline stages have one-line descriptions scoped to pipeline runs.
- **Per session.** Git state, your `STATE.md`, titles of relevant private learnings, the active brand, and a one-time note if ostack changed itself.

`ostack bill` prints the exact cost per component. `ostack health` warns when the total goes over budget.

## 2. Hooks (deterministic, no model calls)

| Event | Hook | What it does |
|---|---|---|
| SessionStart | `session-start` | Injects the context above. After compaction or resume, it also injects the handoff. |
| UserPromptSubmit | `prompt` | Classifies the prompt. For feature-sized work it tells Claude to **ask you** before starting the pipeline. Also records corrections. |
| PreToolUse | `guard` | One process runs every guard: destructive commands, force-push, `--no-verify`, secret files, linter/CI config edits, and ostack's protected files. |
| PostToolUse | `context-meter` | Warns at 50%, asks for a checkpoint at 65%, wraps up at 80%. It uses the statusline's exact percentage when available. |
| PreCompact | `handoff` | Writes a mechanical handoff: your first request verbatim plus the newest turns. It is not a lossy summary. |
| SubagentStart | `subagent-start` | Gives every subagent the principles and a worker contract: report what changed, what ran, and what wasn't checked. |
| Stop | `contract-stop` | During a pipeline stage, it blocks stopping (once) until the stage's required files exist. |
| SessionEnd | `signals` | Records facts and queues the session for self-improvement. Transcripts are never copied. |

Profiles are `minimal`, `standard` and `strict`. Turn hooks off by id with `hooks.disabled` or `OSTACK_DISABLED_HOOKS`. Hooks never crash your session: any error becomes a signal, and guards fall back to "ask".

## 3. Skills and agents

**Skills.** Every skill follows the same skeleton: Outcome → Steps → Verification → Red flags → Autonomous defaults. `ostack check` enforces it.
- Pipeline: `go` (the router), `intake`, `plan`, `build`, `review`, `qa`, `ship`, `compound`.
- Everyday: `debug`, `checkpoint`, `write-skill`, `health`, `evolve`.
- Design and marketing: `brand-kit`, `ui`, `copy`, `launch`.

**Agents.** Each has a model tier and a tool scope. Tiers live in [`harness/models.json`](../harness/models.json).

| Agent | Tier | Tools | Job |
|---|---|---|---|
| scout | haiku | read-only | Returns `path:line` pointers, never fixes |
| implementer | sonnet | edit | One task, test-first, one commit |
| reviewer | opus | read + run | Keeps only findings it can reproduce |
| critic | opus | read-only | Attacks specs and plans before code exists |
| verifier | sonnet | read + run | Goal-backward check: is it true, does it exist, is it wired? |
| design-critic | opus | read-only | Critiques screenshots against the brand kit |

## 4. The runner
`ostack run autopilot "<idea>"` runs each stage as a **fresh headless session**. Files on disk are the only handoff between stages: `.ostack/changes/<id>/`.

The runner, not the model, does three things:
- enforces each stage's required outputs;
- retries a failed stage once;
- prints a resume command if a stage still fails.

Work happens on branch `ostack/<id>`, or in a worktree if your tree is dirty. Every "ask" becomes a "deny". It ends at an open PR and never merges. Harnesses are defined in [`harness/registry.json`](../harness/registry.json): Claude Code is native, and Codex and Cursor are experimental adapters.

## 5. The self-improvement loop
See [self-improvement.md](self-improvement.md).

## Where things live

| What | Where | Shared? |
|---|---|---|
| ostack itself | your clone, e.g. `~/ostack` | yours to push or not |
| Change folders (spec, plan, ledger, review) | `<project>/.ostack/changes/<id>/` | with your project, if you commit them |
| STATE.md, handoff, private learnings | `~/.ostack/projects/<hash>/` | **never** |
| Signals, evolution queue, cycle log | `~/.ostack/signals/`, `~/.ostack/evolution/` | **never** |
| Brand kits | `~/.ostack/brands/<slug>/` | **never** (export CSS when you want it in a repo) |
