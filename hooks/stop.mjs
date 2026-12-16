#!/usr/bin/env node
// ostack:contract-stop — Stop. If an ostack pipeline stage is active for this project and its
// required artifacts don't exist yet, block the stop once with the list (skill contract).
// Records a 'stop' fact either way.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runHook } from '../lib/hook.mjs';
import { projectDir } from '../lib/config.mjs';
import { missingArtifacts } from '../lib/contract.mjs';
import { appendSignal } from '../lib/signals.mjs';

const CLAIM = /\b(done|complete[d]?|fixed|all tests pass|ready for review|shipped|implemented)\b/i;


await runHook({ id: 'contract-stop', minProfile: 'standard' }, (event) => {
  const cwd = event.cwd || process.cwd();
  const msg = event.last_assistant_message ?? '';
  appendSignal({ type: 'stop', session: event.session_id, claimsDone: CLAIM.test(msg), cwd });
  if (event.stop_hook_active) return {}; // never block twice in a row
  const runFile = join(projectDir(cwd), 'run.json');
  if (!existsSync(runFile)) return {};
  let run;
  try {
    run = JSON.parse(readFileSync(runFile, 'utf8'));
  } catch {
    return {};
  }
  if (run.session && run.session !== event.session_id) return {};
  const missing = missingArtifacts(run, cwd);
  if (!missing.length) return {};
  return {
    decision: 'block',
    reason: `ostack contract for stage "${run.stage}": required output(s) missing: ${missing.join(', ')}. Produce them, or record why not in the rulings ledger, then stop.`,
  };
});
