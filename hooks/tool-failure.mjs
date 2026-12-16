#!/usr/bin/env node
// ostack:signals-failure — PostToolUseFailure. Records the fact of a failed tool call (no content).
import { runHook } from '../lib/hook.mjs';
import { appendSignal } from '../lib/signals.mjs';

await runHook({ id: 'signals', minProfile: 'minimal' }, (event) => {
  appendSignal({
    type: 'tool_failure',
    session: event.session_id,
    tool: event.tool_name,
    interrupt: !!event.is_interrupt,
    cmd: event.tool_name === 'Bash' ? String(event.tool_input?.command ?? '').slice(0, 120) : undefined,
  });
  return {};
});
