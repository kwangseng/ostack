import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkDestructive, checkNoVerify, checkSecretsTool, checkConfigEdit, isSecretPath } from '../lib/rules.mjs';

const d = (cmd) => checkDestructive(cmd)?.decision ?? null;

test('destructive: denies recursive delete of root/home', () => {
  for (const c of ['rm -rf /', 'rm -rf ~', 'rm -fr $HOME', 'sudo rm -rf /', 'rm -r -f ~/', 'rm --recursive --force /', 'cd x && rm -rf *', 'bash -c "rm -rf /"', 'echo $(rm -rf ~)'])
    assert.equal(d(c), 'deny', c);
});

test('destructive: asks on other recursive deletes and risky git', () => {
  for (const c of ['rm -rf node_modules', 'rm -r build', 'git reset --hard HEAD~1', 'git clean -fd', 'git push --force origin feature', 'git branch -D old', 'git checkout .', 'git restore .', 'terraform destroy', 'kubectl delete pod x', 'gh pr merge 12', 'git push origin main', 'psql -c "DROP TABLE users"', 'git stash drop'])
    assert.equal(d(c), 'ask', c);
});

test('destructive: denies force-push to protected/implicit branch', () => {
  for (const c of ['git push -f origin main', 'git push --force', 'git push origin +master', 'git push --force-with-lease origin main'])
    assert.equal(d(c), 'deny', c);
});

test('destructive: allows ordinary commands', () => {
  for (const c of ['rm file.txt', 'ls -la', 'git status', 'git push origin feature-x', 'git push -u origin feat', 'npm test', 'git checkout -b new', 'echo "hello world"', 'git commit -m "remove rm -rf docs"', 'grep -r "rm -rf" .'])
    assert.equal(d(c), null, c);
});

test('no-verify: blocks hook bypass', () => {
  for (const c of ['git commit --no-verify -m x', 'git commit -nm x', 'git push --no-verify', 'git -c core.hooksPath=/dev/null commit -m x', 'git commit --no-gpg-sign -m x'])
    assert.equal(checkNoVerify(c)?.decision, 'deny', c);
  for (const c of ['git commit -m "no-verify docs"', 'git commit -am fix', 'npm run verify'])
    assert.equal(checkNoVerify(c), null, c);
});

test('secrets: path classification', () => {
  for (const p of ['.env', 'app/.env.local', '.env.production', 'id_rsa', '/home/u/.ssh/id_ed25519', 'server.pem', '/root/.aws/credentials', 'config/secrets.yml'])
    assert.ok(isSecretPath(p), p);
  for (const p of ['.env.example', '.env.sample', 'id_rsa.pub', 'src/env.ts', 'environment.md', '/home/u/.ssh/known_hosts', 'README.md'])
    assert.ok(!isSecretPath(p), p);
});

test('secrets: tool checks', () => {
  assert.equal(checkSecretsTool('Read', { file_path: '/p/.env' })?.decision, 'deny');
  assert.equal(checkSecretsTool('Read', { file_path: '/p/.env.example' }), null);
  assert.equal(checkSecretsTool('Bash', { command: 'cat .env' })?.decision, 'deny');
  assert.equal(checkSecretsTool('Bash', { command: 'cp .env.local /tmp/x' })?.decision, 'deny');
  assert.equal(checkSecretsTool('Bash', { command: 'cp .env.example .env' })?.decision, 'deny', 'writing into .env via cp still touches the secret file');
  assert.equal(checkSecretsTool('Bash', { command: 'ls -la' }), null);
  assert.equal(checkSecretsTool('Bash', { command: 'npm run dev' }), null);
});

test('config protection: asks interactively, denies in autopilot, ignores new files', () => {
  assert.equal(checkConfigEdit('Edit', { file_path: '/p/.eslintrc.json' })?.decision, 'ask');
  assert.equal(checkConfigEdit('Write', { file_path: '/p/tsconfig.json' }, { autopilot: true })?.decision, 'deny');
  assert.equal(checkConfigEdit('Write', { file_path: '/p/eslint.config.js' }, { exists: false }), null);
  assert.equal(checkConfigEdit('Edit', { file_path: '/p/src/index.ts' }), null);
  assert.equal(checkConfigEdit('Read', { file_path: '/p/.eslintrc.json' }), null);
});
