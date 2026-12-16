// Change folders (.ostack/changes/<id>/): structure checks and stage contracts.
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { projectDir, ensureDir, repoRoot } from './config.mjs';

export const STAGE_REQUIRES = {
  intake: ['proposal.md'],
  plan: ['plan.md', 'analysis.md'],
  build: ['ledger.md'],
  review: ['review.md'],
  qa: ['qa.md'],
  ship: ['ledger.md'],
  compound: [],
};

export function changeDir(id, cwd = process.cwd()) {
  return join(repoRoot(cwd), '.ostack', 'changes', id);
}

export function setStage(id, stage, cwd = process.cwd(), session) {
  if (!(stage in STAGE_REQUIRES)) throw new Error(`unknown stage "${stage}" (one of ${Object.keys(STAGE_REQUIRES).join(', ')})`);
  const dir = changeDir(id, cwd);
  mkdirSync(dir, { recursive: true });
  const run = { id, stage, session, started: new Date().toISOString(), requires: STAGE_REQUIRES[stage].map((f) => join(dir, f)) };
  writeFileSync(join(ensureDir(projectDir(cwd)), 'run.json'), JSON.stringify(run, null, 2));
  return run;
}

export function clearStage(cwd = process.cwd()) {
  rmSync(join(projectDir(cwd), 'run.json'), { force: true });
}

// Returns a list of problems (empty = OK).
export function checkChange(id, cwd = process.cwd()) {
  const dir = changeDir(id, cwd);
  const problems = [];
  const proposal = join(dir, 'proposal.md');
  if (!existsSync(proposal)) return [`missing ${proposal}`];
  const p = readFileSync(proposal, 'utf8');
  for (const h of ['Why', 'What changes', 'Assumptions']) if (!new RegExp(`^#+\\s*${h}`, 'mi').test(p)) problems.push(`proposal.md: missing section "${h}"`);
  if (!/<frozen>[\s\S]+<\/frozen>/.test(p)) problems.push('proposal.md: missing <frozen>…</frozen> intent & boundaries block');

  const specDir = join(dir, 'specs');
  const specs = existsSync(specDir) ? readdirSync(specDir).filter((f) => f.endsWith('.md')) : [];
  if (!specs.length) problems.push('specs/: no delta spec files');
  let openQuestions = (p.match(/\[NEEDS CLARIFICATION/g) ?? []).length;
  for (const f of specs) {
    const s = readFileSync(join(specDir, f), 'utf8');
    openQuestions += (s.match(/\[NEEDS CLARIFICATION/g) ?? []).length;
    if (!/^##\s+(ADDED|MODIFIED|REMOVED|RENAMED) Requirements/m.test(s)) problems.push(`specs/${f}: no "## ADDED|MODIFIED|REMOVED|RENAMED Requirements" section`);
    const reqs = s.split(/^###\s+Requirement:/m).slice(1);
    if (!reqs.length && !/REMOVED Requirements/.test(s)) problems.push(`specs/${f}: no "### Requirement:" entries`);
    reqs.forEach((r, i) => {
      const name = r.split('\n')[0].trim() || `#${i + 1}`;
      if (!/\bSHALL\b/.test(r) && !/REMOVED/.test(s)) problems.push(`specs/${f}: requirement "${name}" has no SHALL statement`);
      const scenarios = r.split(/^####\s+Scenario:/m).slice(1);
      if (!scenarios.length) problems.push(`specs/${f}: requirement "${name}" has no scenario`);
      scenarios.forEach((sc) => {
        if (!/\bWHEN\b/.test(sc) || !/\bTHEN\b/.test(sc)) problems.push(`specs/${f}: a scenario of "${name}" lacks WHEN/THEN`);
      });
    });
  }
  if (openQuestions > 3) problems.push(`${openQuestions} [NEEDS CLARIFICATION] markers (max 3)`);

  const plan = join(dir, 'plan.md');
  if (existsSync(plan)) {
    const tasks = readFileSync(plan, 'utf8').split(/^###\s+T\d+/m).slice(1);
    if (!tasks.length) problems.push('plan.md: no "### T<n>:" tasks');
    tasks.forEach((t, i) => {
      for (const k of ['write:', 'verify:', 'done:']) if (!t.includes(k)) problems.push(`plan.md: task ${i + 1} missing "${k}"`);
    });
  }
  return problems;
}
