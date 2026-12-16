import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, existsSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseEvalResults, pairResults, scopeProblems, summarizeSignals, parseVerdict } from '../lib/evolve.mjs';
import { loadConfig } from '../lib/config.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test('parses real `claude plugin eval --json` output', () => {
  const r = parseEvalResults(JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/eval-result.json'), 'utf8')));
  assert.equal(r.length, 1);
  assert.equal(r[0].case, 'route-question-no-pipeline#0');
  assert.equal(r[0].firstPass, 1);
  assert.ok(r[0].costUsd > 0);
});

test('pairs by case and run index', () => {
  const p = pairResults([{ case: 'a#0', firstPass: 1 }, { case: 'b#0', firstPass: 0 }], [{ case: 'b#0', firstPass: 1 }]);
  assert.deepEqual(p.map((x) => x.case), ['b#0']);
});

test('scope: protected files and too many files are rejected; evals are free', () => {
  const c = loadConfig();
  assert.match(scopeProblems(['lib/rules.mjs'], c).join(), /protected/);
  assert.match(scopeProblems(['a', 'b', 'c', 'd'], c).join(), /4 files/);
  assert.deepEqual(scopeProblems(['skills/x/SKILL.md', 'evals/x/prompt.md', 'evals/y/prompt.md', 'evals/z/prompt.md'], c), []);
});

test('judge verdict parsing defaults to fail', () => {
  assert.equal(parseVerdict('ok\n{"verdict":"pass"}').verdict, 'pass');
  assert.equal(parseVerdict('no json').verdict, 'fail');
});

test('signal summary counts corrections and first-pass', () => {
  const s = summarizeSignals([
    { type: 'prompt', session: 'a', correction: true, ts: '2' },
    { type: 'stop', session: 'a', claimsDone: true, ts: '1' },
  ]);
  assert.equal(s.corrections, 1);
  assert.equal(s.firstPass.rate, 0);
});

// Full cycle in a throwaway clone with fake model + fake evals.
function clone() {
  const dir = join(mkdtempSync(join(tmpdir(), 'ostack-evo-')), 'ostack');
  execFileSync('git', ['clone', '-q', ROOT, dir]);
  cpSync(ROOT, dir, { recursive: true, filter: (src) => !/\/\.git(\/|$)|evals\/results/.test(src.slice(ROOT.length - 1)) });
  execFileSync('bash', ['-c', `cd "${dir}" && git config user.email t@t && git config user.name t && OSTACK_ALLOW_PROTECTED=1 node bin/ostack seal >/dev/null && git add -A && git commit -qm wip --allow-empty`]);
  return dir;
}
function evolveOnce(dir, env) {
  const home = mkdtempSync(join(tmpdir(), 'ostack-evo-home-'));
  const r = spawnSync('node', [join(dir, 'bin/ostack'), 'evolve', '--once'], {
    cwd: dir,
    encoding: 'utf8',
    env: {
      ...process.env,
      OSTACK_HOME: home,
      OSTACK_CLAUDE_PROJECTS: join(home, 'none'),
      OSTACK_HARNESS_CMD: JSON.stringify(['node', join(dir, 'tests/fakes/harness.mjs'), '{prompt}']),
      OSTACK_EVAL_CMD: JSON.stringify(['node', join(dir, 'tests/fakes/eval.mjs'), '{out}', '{dir}']),
      OSTACK_ALLOW_PROTECTED: '',
      ...env,
    },
  });
  return { out: r.stdout + r.stderr, home, log: execFileSync('git', ['log', '--oneline'], { cwd: dir, encoding: 'utf8' }) };
}

test('evolve: equal accuracy + smaller candidate → merged and logged', () => {
  const dir = clone();
  const r = evolveOnce(dir, {});
  assert.match(r.out, /accept/, r.out);
  assert.match(r.log, /evolve\(fix\): merge/);
  assert.ok(existsSync(join(dir, 'EVOLUTION.md')));
  assert.ok(existsSync(join(r.home, 'evolution', 'unseen.md')));
});

test('evolve: cheaper but less accurate → rejected, main untouched', () => {
  const dir = clone();
  const before = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' });
  const r = evolveOnce(dir, { FAKE_CAND_PASS: '0', FAKE_CAND_COST: '0.01' });
  assert.match(r.out, /reject — gate: less accurate/, r.out);
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }), before);
});

test('evolve: generator touching a protected file → rejected before evals', () => {
  const r = evolveOnce(clone(), { FAKE_GEN: 'protected' });
  assert.match(r.out, /protected file lib\/rules.mjs/, r.out);
});

test('evolve: judge veto blocks an eval win', () => {
  const r = evolveOnce(clone(), { FAKE_JUDGE: 'fail' });
  assert.match(r.out, /reject — judge/, r.out);
});
