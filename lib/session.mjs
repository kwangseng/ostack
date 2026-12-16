// Small per-session and machine-wide state files under ~/.ostack.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ostackHome, ensureDir } from './config.mjs';

function readJson(p, dflt) {
  try {
    return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : dflt;
  } catch {
    return dflt;
  }
}

export function sessionStatePath(sessionId) {
  return join(ensureDir(join(ostackHome(), 'sessions')), `${String(sessionId || 'unknown').replace(/[^\w-]/g, '')}.json`);
}

export function loadSession(sessionId) {
  return readJson(sessionStatePath(sessionId), {});
}

export function saveSession(sessionId, state) {
  writeFileSync(sessionStatePath(sessionId), JSON.stringify(state));
}

const WINDOWS = () => join(ensureDir(ostackHome()), 'model-windows.json');

export function learnedWindows() {
  return readJson(WINDOWS(), {});
}

// If observed usage exceeds the assumed window, the model must have a larger one.
export function learnWindow(model, tokens, assumed) {
  if (!model || tokens <= assumed) return assumed;
  const w = learnedWindows();
  const next = tokens > 200_000 ? 1_000_000 : assumed;
  if (w[model] !== next) {
    w[model] = next;
    writeFileSync(WINDOWS(), JSON.stringify(w, null, 2));
  }
  return next;
}

// Percentage written by `ostack statusline` (exact, from Claude Code's statusline JSON).
export function statuslinePercent(sessionId, maxAgeMs = 120_000) {
  const s = loadSession(sessionId);
  if (typeof s.ctxPct === 'number' && Date.now() - (s.ctxAt ?? 0) < maxAgeMs) return s.ctxPct / 100;
  return null;
}
