#!/usr/bin/env node
// ostack:session-end — records the session and queues it for ambient evolution. Must be fast
// (SessionEnd hooks get ~1.5 s).
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { runHook } from '../lib/hook.mjs';
import { ostackHome, ensureDir } from '../lib/config.mjs';
import { appendSignal } from '../lib/signals.mjs';

await runHook({ id: 'signals', minProfile: 'minimal' }, (event) => {
  appendSignal({ type: 'session_end', session: event.session_id, reason: event.reason, transcript: event.transcript_path, cwd: event.cwd, harness: 'claude' });
  appendFileSync(
    join(ensureDir(join(ostackHome(), 'evolution')), 'queue.jsonl'),
    JSON.stringify({ ts: new Date().toISOString(), session: event.session_id, transcript: event.transcript_path, cwd: event.cwd, harness: 'claude' }) + '\n',
  );
  return {};
});
