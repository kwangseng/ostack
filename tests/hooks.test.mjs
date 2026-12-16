// End-to-end hook tests: run each hook as a process with a JSON event on stdin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const home = mkdtempSync(join(tmpdir(), 'ostack-home-'));
const proj = mkdtempSync(join(tmpdir(), 'ostack-proj-'));

function run(hook, event, env = {}) {
  const r = spawnSync('node', [join(ROOT, 'hooks', hook)], {
    input: JSON.stringify(event),
    env: { ...process.env, OSTACK_HOME: home, OSTACK_HOOK_PROFILE: '', OSTACK_DISABLED_HOOKS: '', OSTACK_AUTOPILOT: '', ...env },
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `${hook} exited ${r.status}: ${r.stderr}`);
  return r.stdout ? JSON.parse(r.stdout) : {};
}

const pre = (tool_name, tool_input, extra = {}) => ({ hook_event_name: 'PreToolUse', session_id: 's1', cwd: proj, tool_name, tool_input, ...extra });

test('guard: denies rm -rf ~, asks on rm -rf build, silent on ls', () => {
  assert.equal(run('guard.mjs', pre('Bash', { command: 'rm -rf ~' })).hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(run('guard.mjs', pre('Bash', { command: 'rm -rf build' })).hookSpecificOutput.permissionDecision, 'ask');
  assert.deepEqual(run('guard.mjs', pre('Bash', { command: 'ls' })), {});
});

test('guard: autopilot turns ask into deny', () => {
  const out = run('guard.mjs', pre('Bash', { command: 'git reset --hard' }), { OSTACK_AUTOPILOT: '1' });
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
});

test('guard: rule can be disabled by id', () => {
  assert.deepEqual(run('guard.mjs', pre('Bash', { command: 'git reset --hard' }), { OSTACK_DISABLED_HOOKS: 'guard-destructive' }), {});
});

test('guard: secrets and existing check configs', () => {
  assert.equal(run('guard.mjs', pre('Read', { file_path: join(proj, '.env') })).hookSpecificOutput.permissionDecision, 'deny');
  writeFileSync(join(proj, '.eslintrc.json'), '{}');
  assert.equal(run('guard.mjs', pre('Edit', { file_path: join(proj, '.eslintrc.json') })).hookSpecificOutput.permissionDecision, 'ask');
  assert.deepEqual(run('guard.mjs', pre('Write', { file_path: join(proj, 'new.eslintrc.json.txt') })), {});
});

test('guard: ostack protected files are denied, even via Bash', () => {
  const f = join(ROOT, 'hooks', 'guard.mjs');
  assert.equal(run('guard.mjs', pre('Edit', { file_path: f })).hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(run('guard.mjs', pre('Bash', { command: `sed -i s/a/b/ ${f}` })).hookSpecificOutput.permissionDecision, 'deny');
  assert.deepEqual(run('guard.mjs', pre('Edit', { file_path: join(ROOT, 'skills', 'go', 'SKILL.md') })), {});
});

test('guard: minimal profile still guards; signals recorded', () => {
  run('guard.mjs', pre('Bash', { command: 'rm -rf /' }), { OSTACK_HOOK_PROFILE: 'minimal' });
  const sig = readFileSync(join(home, 'signals', 'index.jsonl'), 'utf8');
  assert.match(sig, /"type":"guard"/);
});

test('session-start: injects principles index and git-free context', () => {
  const out = run('session-start.mjs', { hook_event_name: 'SessionStart', session_id: 's1', cwd: proj, source: 'startup' });
  const ctx = out.hookSpecificOutput.additionalContext;
  assert.match(ctx, /P1 evidence-before-claims/);
  assert.match(ctx, /P8 delete-by-default/);
  assert.match(ctx, /ask the user/);
  assert.ok(ctx.length < 6000);
});

test('session-start: shows self-change note once', () => {
  mkdirSync(join(home, 'evolution'), { recursive: true });
  writeFileSync(join(home, 'evolution', 'unseen.md'), '+1 skill release-notes');
  const a = run('session-start.mjs', { hook_event_name: 'SessionStart', session_id: 's2', cwd: proj, source: 'startup' });
  assert.match(a.hookSpecificOutput.additionalContext, /release-notes/);
  const b = run('session-start.mjs', { hook_event_name: 'SessionStart', session_id: 's3', cwd: proj, source: 'startup' });
  assert.doesNotMatch(b.hookSpecificOutput.additionalContext, /release-notes/);
});

test('subagent-start: injects principles + worker contract', () => {
  const out = run('subagent-start.mjs', { hook_event_name: 'SubagentStart', session_id: 's1', agent_type: 'general-purpose' });
  assert.match(out.hookSpecificOutput.additionalContext, /worker contract/);
});

test('prompt router: feature → ask line; question/small → nothing; autopilot env → nothing', () => {
  const ev = (prompt) => ({ hook_event_name: 'UserPromptSubmit', session_id: 's1', cwd: proj, prompt });
  assert.match(run('prompt.mjs', ev('Build a billing dashboard with Stripe integration for our app')).hookSpecificOutput.additionalContext, /question tool/);
  assert.deepEqual(run('prompt.mjs', ev('what does this function do?')), {});
  assert.deepEqual(run('prompt.mjs', ev('fix the typo in README')), {});
  assert.deepEqual(run('prompt.mjs', ev('Build a billing dashboard with Stripe integration'), { OSTACK_AUTOPILOT: '1' }), {});
});

function transcript(tokens, model = 'claude-sonnet-5-5') {
  const p = join(proj, `t-${tokens}-${Math.random()}.jsonl`);
  const rows = [
    { type: 'user', message: { role: 'user', content: 'Please build the thing' } },
    { type: 'assistant', message: { model, content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: tokens, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, output_tokens: 0 } } },
  ];
  writeFileSync(p, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  return p;
}

test('context meter: warns once per level, escalates, learns 1M window', () => {
  const ev = (t, sid) => ({ hook_event_name: 'PostToolUse', session_id: sid, cwd: proj, tool_name: 'Read', transcript_path: t });
  assert.deepEqual(run('post-tool.mjs', ev(transcript(50_000), 'm1')), {});
  assert.match(run('post-tool.mjs', ev(transcript(110_000), 'm1')).hookSpecificOutput.additionalContext, /55% used/);
  assert.deepEqual(run('post-tool.mjs', ev(transcript(112_000), 'm1')), {}, 'same level → silent');
  assert.match(run('post-tool.mjs', ev(transcript(170_000), 'm1')).hookSpecificOutput.additionalContext, /finish only the current step/);
  // usage beyond 200k proves a bigger window: learned, so 300k on that model is 30% → silent
  run('post-tool.mjs', ev(transcript(300_000, 'big-model'), 'm2'));
  assert.deepEqual(run('post-tool.mjs', ev(transcript(300_000, 'big-model'), 'm3')), {});
});

test('pre-compact writes handoff; session-start(compact) injects it', () => {
  run('pre-compact.mjs', { hook_event_name: 'PreCompact', session_id: 's1', cwd: proj, trigger: 'auto', transcript_path: transcript(1000) });
  const out = run('session-start.mjs', { hook_event_name: 'SessionStart', session_id: 's1', cwd: proj, source: 'compact' });
  assert.match(out.hookSpecificOutput.additionalContext, /Please build the thing/);
  const fresh = run('session-start.mjs', { hook_event_name: 'SessionStart', session_id: 's9', cwd: proj, source: 'startup' });
  assert.doesNotMatch(fresh.hookSpecificOutput.additionalContext, /Handoff/);
});

test('stop: blocks once when stage artifacts missing, never when stop_hook_active', async () => {
  const { projectDir } = await import('../lib/config.mjs');
  process.env.OSTACK_HOME = home;
  const dir = projectDir(proj);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'run.json'), JSON.stringify({ stage: 'plan', requires: ['changes/x/plan.md'] }));
  const ev = (active) => ({ hook_event_name: 'Stop', session_id: 's1', cwd: proj, stop_hook_active: active, last_assistant_message: 'Done!' });
  assert.equal(run('stop.mjs', ev(false)).decision, 'block');
  assert.deepEqual(run('stop.mjs', ev(true)), {});
  mkdirSync(join(proj, 'changes', 'x'), { recursive: true });
  writeFileSync(join(proj, 'changes', 'x', 'plan.md'), '# plan');
  assert.deepEqual(run('stop.mjs', ev(false)), {});
});

test('session-end queues the session for evolution', () => {
  run('session-end.mjs', { hook_event_name: 'SessionEnd', session_id: 's1', cwd: proj, reason: 'other', transcript_path: '/x.jsonl' });
  assert.ok(existsSync(join(home, 'evolution', 'queue.jsonl')));
});
