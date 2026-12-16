// Shared runtime for ostack hooks. Zero dependencies; Node >= 18.
// Contract: a hook reads one JSON event on stdin and writes at most one JSON object on stdout.
import { readFileSync } from 'node:fs';
import { loadConfig } from './config.mjs';
import { appendSignal } from './signals.mjs';

export const PROFILES = ['minimal', 'standard', 'strict'];

export function readEvent() {
  try {
    const raw = readFileSync(0, 'utf8');
    return raw.trim() ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

// Is hook `id` enabled for the active profile? `minProfile` is the lowest profile that runs it.
export function hookEnabled(id, minProfile, config = loadConfig()) {
  const disabled = new Set(
    [...(config.hooks?.disabled ?? []), ...(process.env.OSTACK_DISABLED_HOOKS ?? '').split(',')]
      .map((s) => s.trim())
      .filter(Boolean),
  );
  if (disabled.has(id)) return false;
  const profile = process.env.OSTACK_HOOK_PROFILE || config.hooks?.profile || 'standard';
  return PROFILES.indexOf(profile) >= PROFILES.indexOf(minProfile);
}

export function emit(obj) {
  if (obj && Object.keys(obj).length) process.stdout.write(JSON.stringify(obj));
}

export function preToolDecision(decision, reason) {
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: decision, // 'allow' | 'deny' | 'ask'
      permissionDecisionReason: reason,
    },
  };
}

export function addContext(eventName, text) {
  if (!text) return {};
  return { hookSpecificOutput: { hookEventName: eventName, additionalContext: text } };
}

// Run a hook body with the standard envelope: profile gate, error policy, signal on failure.
// onError: 'ask' for guards (never silently allow), 'silent' for advisory hooks.
export async function runHook({ id, minProfile = 'standard', onError = 'silent' }, body) {
  const event = readEvent();
  let config;
  try {
    config = loadConfig();
  } catch {
    config = {};
  }
  if (!hookEnabled(id, minProfile, config)) return;
  try {
    const out = await body(event, config);
    emit(out);
  } catch (err) {
    try {
      appendSignal({ type: 'hook_error', hook: id, message: String(err?.message ?? err), session: event.session_id });
    } catch {}
    if (onError === 'ask' && event.hook_event_name === 'PreToolUse') {
      emit(preToolDecision('ask', `ostack:${id} could not check this call (${err?.message ?? err}); confirm manually.`));
    }
  }
}
