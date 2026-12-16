# ostack

**An engineering setup for Claude Code that gets it right the first time, and gets better every time you use it.**

ostack turns Claude Code into a disciplined engineer:
- It asks before starting big work.
- It writes the spec it builds against.
- It writes tests first, and an independent reviewer must reproduce every bug it reports.
- It stops at an open pull request.

Then it quietly studies how your sessions went and improves itself. It keeps a change **only when evals prove it is more accurate**, or equally accurate and cheaper.

```bash
ostack run autopilot "add a slugify(text) function that strips accents and joins words with hyphens"
```
> 7½ minutes, $2.45, no questions asked. The result: a spec with a frozen intent block, a critiqued plan, red→green commits, and a reviewer that caught a Unicode bug the author missed, then swept every Unicode code point to confirm the fix. It stopped at the PR step because the repo had no remote. **[See every artifact from that run →](docs/case-studies/slugify/)**

---

## Why ostack

### 🎯 Accuracy first, cost second, enforced in code
Most setups optimise for looking busy. ostack's self-improvement gate ranks the objectives in a protected file the loop cannot edit:
1. **Is it right the first time?** Graders pass, with no retry, no correction from you, and no false "done".
2. **Is it cheaper?** Considered only when accuracy is unchanged within noise.

A change that saves tokens but loses accuracy is discarded every time. → [How the gate works](docs/self-improvement.md)

### 🔁 It improves itself, and proves it
Every session leaves signals: corrections, false "done" claims, guard blocks, failures, unused skills. When you're idle, `ostack evolve` makes **one** evidence-backed change at a time. It might fix a failure, add a missing skill, reword a trigger, prune dead weight, trim text, or try a cheaper model. Each change runs against **paired evals**, a **sealed holdout** and an **independent judge**. It is kept only if it wins. A run stops when it converges, and the next session tells you what changed.

### 🧹 It deletes as eagerly as it adds
Setups usually rot by accumulation. ostack has dedicated prune, trim and downgrade modes. "Delete by default" is one of its eight principles, and on a tie it keeps the **smaller** version. The always-on footprint is about **1.6k tokens**; `ostack bill` shows exactly where they go.

### 🛡️ Max autonomy, with safety you don't have to trust the model for
Deterministic hooks parse every shell command, including pipes, `$(…)`, `bash -c` and `sudo`. They block destructive commands, force-pushes to main, `--no-verify`, secret reads, and weakening your linters and CI. Autopilot works on a branch, turns every "ask" into "deny", and **never merges**. The safety layer is SHA-sealed, so the self-improvement loop can't loosen its own guardrails. → [Safety model](docs/safety.md)

### 👀 Separation of powers
Authors don't review their own work. Reviewers never see the author's reasoning and must reproduce every finding. Critics attack the plan before code exists. The generator of a self-change never judges it.

### 🤫 Ambient, not another thing to remember
No slash commands to memorise:
- **Bugs** route to root-cause debugging.
- **Feature-sized requests** get one question: run full autopilot, a lighter build, or just a plan?
- **When context fills up**, it checkpoints for you.
- **After compaction**, it resumes from a mechanical handoff, not a lossy summary.

### 🎨 Beyond code: design, brand, marketing
Keep multiple brand kits (DTCG tokens, voice, logos) with automatic WCAG contrast checks. The `ui` skill avoids generic AI-looking design, and an independent `design-critic` reviews the screenshots. `copy` and `launch` work from your brand voice and never invent social proof. → [Design & marketing](docs/design-and-marketing.md)

### 🔒 Private and yours
Learnings, state, signals and brands live in `~/.ostack/`, never in your repos. There is no telemetry. Transcripts are read in place, never copied.

---

## How it compares

| | Typical setup | **ostack** |
|---|---|---|
| Grows over time | By accumulation | **Only when evals prove the change helps** |
| Unused skills | Stay forever | **Pruned, gated the same way** |
| Cost optimisation | None, or at the expense of quality | **Only when accuracy holds** |
| Review | Same context, takes the author's word | **Fresh context, must reproduce, receipt bound to the git tree** |
| Safety | Prose ("be careful") | **Parsed, deterministic hooks that protect themselves** |
| Autopilot ends at | "Done!" | **An open PR listing every judgement call it made** |

Detailed comparison with superpowers, gstack, everything-claude-code, compound-engineering and GSD: **[docs/comparison.md](docs/comparison.md)**

---

## Install

**Requirements:** Node ≥ 20, git, and the [Claude Code](https://claude.com/claude-code) CLI.

### Recommended: from a git clone (enables self-improvement)
```bash
git clone https://github.com/kwangseng/ostack.git ~/ostack
cd ~/ostack && node bin/ostack install --statusline --timer
```
Restart Claude Code, then work normally. The install does three things:
- registers the clone as a local plugin marketplace and installs `ostack@ostack`, so Claude Code runs ostack straight from `~/ostack`;
- `--statusline` adds an exact context-% statusline. Your existing statusline is kept unless you add `--force`.
- `--timer` adds an hourly cron job that runs a self-improvement cycle only when you've been idle and there are new sessions.

Self-improvement commits to your clone's `main`, so you need a clone of your own. Fork first if you want to push those changes somewhere.

### Quick try: without a clone (no self-improvement)
```bash
claude plugin marketplace add kwangseng/ostack
claude plugin install ostack@ostack
```
Hooks, skills, agents and the `ostack` command all work. `ostack evolve` needs the git-clone install.

### Update / uninstall
```bash
cd ~/ostack && git pull                          # your local self-improvement commits are merged with upstream
node bin/ostack install --uninstall              # removes the timer and the plugin
```

### First steps
```bash
ostack health                     # inside a Claude Code session ostack is on PATH; elsewhere use node ~/ostack/bin/ostack
ostack brand new my-brand         # optional: a brand kit for design and copy work
ostack run autopilot "<idea>"     # headless pipeline → PR, in a git repo
```

| You… | ostack… |
|---|---|
| Ask a question or a small fix | Gets out of the way. Guards and principles still apply. |
| Report a bug | Reproduce → root cause → failing regression test → fix |
| Ask for a feature | Asks once: full autopilot, lighter build + verify, or plan only |
| Run `ostack run autopilot "…"` | Headless pipeline on `ostack/<id>`, ending at an open PR |
| Do UI, brand or marketing work | Uses your active brand kit and gets an independent design critique |
| Fill the context window | 50% warn · 65% checkpoint · 80% wrap up; survives compaction |

Using **Codex or Cursor**? From the clone: `ostack export --harness codex|cursor` writes the skills plus an `AGENTS.md` block or a Cursor rule. These exports are experimental.

## Commands
```
ostack run autopilot "<idea>" [--from stage]   headless pipeline → PR
ostack stage | check-change                    pipeline contracts and spec structure
ostack state | learn | learnings               private project memory
ostack brand new|use|list|check|css            brand kits
ostack evolve [--once|--status|--calibrate]    self-improvement
ostack health | bill | check | log             drift audit, context cost, shape, change log
ostack seal | verify-integrity                 protected-file manifest (sealing is a human action)
ostack install | export                        setup
```

## Documentation
- **[How it works](docs/how-it-works.md)**: layers, hooks, skills, agents, the runner, where data lives
- **[Self-improvement](docs/self-improvement.md)**: the gate, modes, and why it is safe unattended
- **[Safety model](docs/safety.md)**: guards, autopilot limits, privacy, escape hatches
- **[Design & marketing](docs/design-and-marketing.md)**: brand kits and creative skills
- **[Comparison](docs/comparison.md)**: against the popular setups
- **[Case study](docs/case-studies/slugify/)**: a real autopilot run, every artifact included
- **[Sources](SOURCES.md)**: where each idea came from
- **[Landing page](docs/site/index.html)**: one-page overview for sharing

## Status and honest limits
- Verified on Claude Code 2.1.x:
  - 41 tests;
  - live hook checks;
  - a full live autopilot run;
  - 11 eval cases plus a holdout.
- Not yet verified:
  - The self-improvement loop has been tested end to end with a fake model, but not yet with real cycles. Usage-based pruning starts after 20 sessions.
  - The Codex and Cursor adapters haven't been run on those tools.
  - Shell-based eval cases need Claude Code's sandbox: bubblewrap and socat, with unprivileged user namespaces on Linux.

## Development
`node --test tests/*.test.mjs` · `node bin/ostack check` · `node bin/ostack bill` · `claude plugin validate .` · `claude plugin eval . --runs 1`
