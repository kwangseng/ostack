#!/usr/bin/env node
// ostack:context-meter — PostToolUse. Measures context fill and warns once per threshold.
// Source of truth, in order: `ostack statusline` percentage (exact) → transcript usage / window.
import { runHook } from '../lib/hook.mjs';
import { levelFor, MESSAGES } from '../lib/meter.mjs';
import { readRows, latestUsage, contextWindow } from '../lib/transcript.mjs';
import { loadSession, saveSession, learnedWindows, learnWindow, statuslinePercent } from '../lib/session.mjs';

await runHook({ id: 'context-meter', minProfile: 'standard' }, (event, config) => {
  const c = config.context ?? {};
  let frac = statuslinePercent(event.session_id);
  if (frac == null) {
    const usage = latestUsage(readRows(event.transcript_path, { tailBytes: 256 * 1024 }));
    if (!usage) return {};
    const assumed = c.window ?? contextWindow(usage.model, learnedWindows());
    const win = learnWindow(usage.model, usage.tokens, assumed);
    frac = usage.tokens / win;
  }
  const level = levelFor(frac, c);
  const s = loadSession(event.session_id);
  const prev = s.ctxLevel ?? 0;
  if (level === prev) return {};
  s.ctxLevel = level; // re-arms automatically after compaction drops the level
  saveSession(event.session_id, s);
  if (level <= prev) return {};
  return { hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: MESSAGES[level](Math.round(frac * 100)) } };
});
