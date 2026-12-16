// Launch headless sessions on any registered harness. Tests (and power users) can override the
// whole command with OSTACK_HARNESS_CMD='["node","fake.mjs","{prompt}"]'.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { OSTACK_ROOT } from './protect.mjs';

export function registry() {
  return JSON.parse(readFileSync(join(OSTACK_ROOT, 'harness', 'registry.json'), 'utf8'));
}

export function models() {
  return JSON.parse(readFileSync(join(OSTACK_ROOT, 'harness', 'models.json'), 'utf8'));
}

export function modelFor(role, harness) {
  const m = models();
  const tier = m.stages[role] ?? role;
  return m.tiers[tier]?.[harness] ?? m.tiers.worker[harness];
}

export function buildCommand(harness, { prompt, root = OSTACK_ROOT, model, permissionMode = 'auto' }) {
  const override = process.env.OSTACK_HARNESS_CMD;
  const reg = registry()[harness];
  if (!reg && !override) throw new Error(`unknown harness "${harness}" (known: ${Object.keys(registry()).filter((k) => !k.startsWith('$')).join(', ')})`);
  const tmpl = override ? JSON.parse(override) : reg.command;
  const sub = { prompt, root, model: model ?? 'sonnet', permissionMode };
  return tmpl.map((t) => t.replace(/\{(\w+)\}/g, (_, k) => sub[k] ?? ''));
}

// Runs one headless session. Returns { ok, status, output, costUsd, durationMs }.
export function runSession(harness, opts) {
  const [bin, ...args] = buildCommand(harness, opts);
  const t0 = Date.now();
  const r = spawnSync(bin, args, {
    cwd: opts.cwd,
    env: { ...process.env, OSTACK_AUTOPILOT: '1', ...(opts.env ?? {}) },
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: opts.timeoutMs ?? 60 * 60 * 1000,
  });
  let output = r.stdout ?? '';
  let costUsd = null;
  const reg = registry()[harness];
  if (reg?.output === 'claude-json' && !process.env.OSTACK_HARNESS_CMD) {
    try {
      const j = JSON.parse(output);
      output = j.result ?? output;
      costUsd = j.total_cost_usd ?? null;
      if (j.is_error) return { ok: false, status: r.status, output, costUsd, durationMs: Date.now() - t0, error: j.subtype };
    } catch {}
  }
  return { ok: r.status === 0, status: r.status, output, stderr: r.stderr, costUsd, durationMs: Date.now() - t0, error: r.error?.message };
}
