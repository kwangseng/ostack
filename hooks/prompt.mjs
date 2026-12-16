#!/usr/bin/env node
// ostack:prompt — UserPromptSubmit. Records facts (prompt class, corrections) as signals and,
// for feature-sized requests, injects one line telling Claude to ask before running autopilot.
import { runHook, addContext } from '../lib/hook.mjs';
import { classify, isCorrection, ASK_AUTOPILOT } from '../lib/router.mjs';
import { appendSignal } from '../lib/signals.mjs';

await runHook({ id: 'prompt-router', minProfile: 'standard' }, (event, config) => {
  const prompt = event.prompt ?? '';
  const cls = classify(prompt);
  const correction = isCorrection(prompt);
  appendSignal({
    type: 'prompt',
    session: event.session_id,
    cls,
    correction,
    chars: prompt.length,
    cwd: event.cwd,
    transcript: event.transcript_path,
  });
  if (process.env.OSTACK_AUTOPILOT === '1') return {};
  if (cls === 'feature' && config.autopilot?.confirmBeforeFullPipeline !== false) {
    return addContext('UserPromptSubmit', ASK_AUTOPILOT);
  }
  return {};
});
