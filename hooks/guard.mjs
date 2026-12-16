#!/usr/bin/env node
// ostack:guard — single PreToolUse entry point for all safety rules (one process per tool call).
// Rules (each disable-able by id via config hooks.disabled / OSTACK_DISABLED_HOOKS):
//   guard-destructive  rm -rf, force-push, reset --hard, DROP TABLE, terraform destroy, ...
//   guard-no-verify    git --no-verify / core.hooksPath bypass
//   guard-secrets      reading/moving .env, keys, credentials
//   guard-config       editing existing lint/type/test/format configs (P3)
//   guard-protected    ostack's own protected paths (safety hooks, holdout evals, eval gate)
// In autopilot (OSTACK_AUTOPILOT=1) every "ask" becomes "deny" — nobody is there to answer.
import { existsSync } from 'node:fs';
import { runHook, preToolDecision, hookEnabled } from '../lib/hook.mjs';
import { checkDestructive, checkNoVerify, checkSecretsTool, checkConfigEdit } from '../lib/rules.mjs';
import { checkProtectedEdit } from '../lib/protect.mjs';
import { appendSignal } from '../lib/signals.mjs';

await runHook({ id: 'guard', minProfile: 'minimal', onError: 'ask' }, (event, config) => {
  const tool = event.tool_name;
  const input = event.tool_input ?? {};
  const autopilot = process.env.OSTACK_AUTOPILOT === '1';
  const findings = [];
  const on = (id, min = 'minimal') => hookEnabled(id, min, config);

  if (tool === 'Bash') {
    if (on('guard-destructive')) findings.push(checkDestructive(input.command));
    if (on('guard-no-verify')) findings.push(checkNoVerify(input.command));
  }
  if (on('guard-secrets')) findings.push(checkSecretsTool(tool, input));
  if (on('guard-config', 'standard')) {
    findings.push(checkConfigEdit(tool, input, { exists: input.file_path ? existsSync(input.file_path) : false, autopilot }));
  }
  if (on('guard-protected')) findings.push(checkProtectedEdit(tool, input, config));

  const hits = findings.filter(Boolean);
  if (!hits.length) return {};
  const deny = hits.find((h) => h.decision === 'deny');
  const worst = deny ?? hits[0];
  const decision = worst.decision === 'ask' && autopilot ? 'deny' : worst.decision;
  try {
    appendSignal({ type: 'guard', rule: worst.id, decision, tool, session: event.session_id, cwd: event.cwd });
  } catch {}
  return preToolDecision(decision, `ostack:${worst.id} — ${worst.reason}`);
});
