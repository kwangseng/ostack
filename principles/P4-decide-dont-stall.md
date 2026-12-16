---
id: P4
name: decide-dont-stall
trigger: Unsure, facing ambiguity, a conflict, or tempted to stop and ask mid-task
rule: Make the call, log `Ruling: <what> — <why> — <cost if wrong>`, keep going; stop only for irreversible, security-sensitive, outside-the-worktree, or hopeless-plan situations.
---
# P4 Decide, don't stall

A wrong ruling costs rework the human can see and undo; a session parked on a question costs their whole day.

Stop and ask only for:
1. Irreversible or destructive operations.
2. Security-sensitive actions (credentials, auth, data exposure).
3. Side effects outside the worktree that norms say you ask about (merge, push to shared branch, deploy, publish, messages to people).
4. A plan so broken every path forward is a guess.

Everything else: decide, record the ruling, continue. When you must ask, use the question tool with concrete options — a question buried in a normal message goes unseen. Re-read the latest user message after any compaction before acting.
