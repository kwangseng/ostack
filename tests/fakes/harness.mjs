// Fake headless session. Judge prompts get a verdict; generator prompts prune one line and commit.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const prompt = process.argv.at(-1);
if (prompt.includes('JUDGE')) {
  console.log(`looks evidence-based\n{"verdict":"${process.env.FAKE_JUDGE ?? 'pass'}"}`);
} else {
  const mode = process.env.FAKE_GEN ?? 'prune';
  if (mode === 'none') process.exit(0);
  const f = mode === 'protected' ? 'lib/rules.mjs' : 'skills/health/SKILL.md';
  const s = readFileSync(f, 'utf8').split('\n');
  s.splice(s.length - 3, 1);
  writeFileSync(f, s.join('\n'));
  execFileSync('git', ['commit', '-qam', 'evolve(prune): drop a line']);
}
