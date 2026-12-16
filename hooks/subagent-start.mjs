#!/usr/bin/env node
// ostack:subagent-start — SessionStart context reaches only the parent thread, so re-inject the
// principles index and the worker contract into every subagent.
import { runHook, addContext } from '../lib/hook.mjs';
import { principlesIndex, WORKER_CONTRACT } from '../lib/context.mjs';
import { appendSignal } from '../lib/signals.mjs';

await runHook({ id: 'subagent-start', minProfile: 'standard' }, (event) => {
  appendSignal({ type: 'subagent_start', session: event.session_id, agent: event.agent_type });
  return addContext('SubagentStart', `${principlesIndex()}\n\n${WORKER_CONTRACT}`);
});
