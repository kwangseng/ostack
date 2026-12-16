#!/usr/bin/env node
// ostack:handoff — PreCompact. Writes a mechanical handoff (not an LLM summary) that
// SessionStart(source=compact) injects back.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runHook } from '../lib/hook.mjs';
import { readRows } from '../lib/transcript.mjs';
import { buildHandoff } from '../lib/handoff.mjs';
import { projectDir, ensureDir } from '../lib/config.mjs';
import { appendSignal } from '../lib/signals.mjs';

await runHook({ id: 'handoff', minProfile: 'standard' }, (event) => {
  const rows = readRows(event.transcript_path);
  const dir = ensureDir(projectDir(event.cwd || process.cwd()));
  writeFileSync(join(dir, 'handoff.md'), buildHandoff(rows));
  appendSignal({ type: 'compact', session: event.session_id, trigger: event.trigger });
  return {};
});
