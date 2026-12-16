// Deterministic setup audit (no model calls).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig, ostackHome } from './config.mjs';
import { skills, agents, contextBill } from './inventory.mjs';
import { usage } from './usage.mjs';
import { readSignals } from './signals.mjs';
import { verifyManifest } from './protect.mjs';
import { staleLearnings } from './learn.mjs';
import { shellSandboxAvailable } from './evolve.mjs';

const words = (s) => new Set(s.toLowerCase().match(/[a-z]{4,}/g) ?? []);
export function jaccard(a, b) {
  const A = words(a), B = words(b);
  const inter = [...A].filter((x) => B.has(x)).length;
  return inter / (A.size + B.size - inter || 1);
}

export const MIN_SESSIONS_FOR_USAGE = 20;

export function health({ cwd = process.cwd(), usageData } = {}) {
  const config = loadConfig(cwd);
  const ev = config.evolve ?? {};
  const findings = [];
  const add = (severity, area, message, action) => findings.push({ severity, area, message, action });

  const bill = contextBill();
  if (bill.total > (ev.alwaysOnTokenBudget ?? 1700)) add('warn', 'context', `always-on context ≈${bill.total} tokens > budget ${ev.alwaysOnTokenBudget}`, 'prune or hide skills (disable-model-invocation)');

  const sk = skills();
  for (const s of sk) if (s.lines > 150) add('warn', 'shape', `skill ${s.name} is ${s.lines} lines (>150)`, 'move reference material to references/');

  const u = usageData ?? usage({ sinceDays: ev.unusedDays ?? 30 });
  if (u.sessions < MIN_SESSIONS_FOR_USAGE) {
    add('info', 'usage', `only ${u.sessions} session(s) in the last ${ev.unusedDays ?? 30} days — too few to judge unused skills (need ${MIN_SESSIONS_FOR_USAGE})`, 'keep using ostack; pruning by usage starts later');
  } else {
    for (const s of sk) {
      if (s.pinned) continue;
      const used = u.skills[`ostack:${s.name}`] ?? u.skills[s.name];
      if (!used) add('prune', 'usage', `skill ${s.name} not invoked in ${ev.unusedDays ?? 30} days across ${u.sessions} sessions`, 'prune candidate (evolve: ablation)');
    }
    for (const a of agents()) if (!u.agents[`ostack:${a.name}`] && !u.agents[a.name]) add('prune', 'usage', `agent ${a.name} not used in ${ev.unusedDays ?? 30} days`, 'prune candidate');
  }

  const listed = sk.filter((s) => s.modelInvocable);
  for (let i = 0; i < listed.length; i++)
    for (let j = i + 1; j < listed.length; j++) {
      const sim = jaccard(listed[i].description, listed[j].description);
      if (sim > 0.45) add('warn', 'overlap', `skills ${listed[i].name} and ${listed[j].name} descriptions overlap (${sim.toFixed(2)})`, 'merge or sharpen triggers');
    }

  const errs = readSignals({ sinceDays: 7 }).filter((s) => s.type === 'hook_error');
  const byHook = {};
  for (const e of errs) byHook[e.hook] = (byHook[e.hook] ?? 0) + 1;
  for (const [h, n] of Object.entries(byHook)) add('error', 'hooks', `hook ${h} errored ${n}× in 7 days`, 'inspect ~/.ostack/signals/index.jsonl');

  for (const l of staleLearnings(cwd)) add('prune', 'learnings', `learning "${l.title}" cites only paths that no longer exist`, 'mark stale / delete');

  const integrity = verifyManifest(config);
  if (integrity.length) add('error', 'integrity', `protected files changed: ${integrity.join('; ')}`, 'review; a human re-seals with `ostack seal`');

  const q = join(ostackHome(), 'evolution', 'queue.jsonl');
  const queued = existsSync(q) ? readFileSync(q, 'utf8').split('\n').filter(Boolean).length : 0;
  if (queued) add('info', 'evolve', `${queued} session(s) queued for evolution`, 'runs automatically when idle (or `ostack evolve`)');

  if (!shellSandboxAvailable()) add('info', 'evals', 'Claude Code shell sandbox unavailable (bubblewrap/socat or unprivileged user namespaces) — shell-dependent eval cases cannot run, so evolve judges them without Bash', 'Linux: apt install bubblewrap socat; allow unprivileged user namespaces');

  return { bill, findings, sessions: u.sessions };
}
