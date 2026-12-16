# Safety model

ostack is built for maximum autonomy, so its safety comes from deterministic hooks, not from asking the model to be careful.

## Guards (PreToolUse, every tool call)

| Guard | Denies | Asks (denies in autopilot) |
|---|---|---|
| destructive | `rm -rf /` or `~`, force-push to main/master or an implicit branch, `gh repo delete`, `mkfs`, `dd` to a device, fork bombs | Other recursive deletes, `reset --hard`, `clean -f`, `branch -D`, `push --delete`, `gh pr merge`, `terraform destroy`, `kubectl delete`, destructive SQL |
| no-verify | `--no-verify`, `commit -n`, `--no-gpg-sign`, `core.hooksPath` overrides | — |
| secrets | Reading `.env*`, keys, credentials or `~/.ssh` contents, by tool or by shell (`cat`, `grep`…). Templates like `.env.example` are allowed. | — |
| config | — | Editing existing lint, type, test and CI configs (P3: fix the code, not the check) |
| protected | Edits to ostack's guards, gate, holdout and manifest, including through `sed -i`, redirects or `tee` | — |

Commands are parsed, not pattern-matched on raw text. Pipelines, `;`, `&&`, `$(…)`, backticks and `bash -c "…"` are split apart, and wrappers like `sudo`, `env`, `nohup` and `xargs` are stripped before the rules run. Unit and end-to-end tests in [`tests/`](../tests/) run each guard as a real hook process.

## Autopilot limits
- It works on `ostack/<id>` or in a worktree. It **never merges**, never pushes to main, and never deploys.
- `OSTACK_AUTOPILOT=1` turns every "ask" into "deny", because nobody is there to answer.
- Before starting the full pipeline in an interactive session, Claude **asks you**. An explicit `ostack run autopilot` counts as your yes.

## Privacy
- Signals store facts and transcript paths. Transcripts are read in place and never copied.
- Learnings, STATE.md, signals and brand kits live in `~/.ostack/`, outside your repos.
- No telemetry. Nothing leaves your machine except the model calls your harness already makes.

## Escape hatches
| Need | Do |
|---|---|
| A guard is wrong for this session | `OSTACK_DISABLED_HOOKS=guard-config claude` |
| Lighter hooks | `{"hooks":{"profile":"minimal"}}` in `.ostack.json` |
| Change a protected file | Edit it yourself with `OSTACK_ALLOW_PROTECTED=1`, review, then `ostack seal` |
| Stop self-improvement | `ostack install --uninstall`, or delete the cron line |
