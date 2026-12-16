#!/usr/bin/env node
// ostack:session-start — injects the principles index, workflow routing note, git state,
// project STATE.md, learnings titles, instincts, active brand, and any self-change note.
import { existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { runHook, addContext } from '../lib/hook.mjs';
import { sessionStartContext } from '../lib/context.mjs';
import { ostackHome } from '../lib/config.mjs';
import { appendSignal } from '../lib/signals.mjs';

await runHook({ id: 'session-start', minProfile: 'minimal' }, (event, config) => {
  const cwd = event.cwd || process.cwd();
  const text = sessionStartContext(cwd, config, event.source);
  appendSignal({ type: 'session_start', session: event.session_id, source: event.source, cwd, transcript: event.transcript_path, harness: 'claude' });
  // The self-change note is shown once.
  const unseen = join(ostackHome(), 'evolution', 'unseen.md');
  if (existsSync(unseen)) renameSync(unseen, join(ostackHome(), 'evolution', `seen-${Date.now()}.md`));
  return addContext('SessionStart', text);
});
