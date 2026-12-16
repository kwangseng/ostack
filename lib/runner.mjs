// `ostack run autopilot "<idea>"` — harness-neutral pipeline runner.
// Each stage is a fresh headless session; artifacts on disk are the only handoff. The runner,
// not the model, enforces stage contracts, retries once, and never merges.
import { appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadConfig, repoRoot } from './config.mjs';
import { setStage, clearStage, changeDir, checkChange, STAGE_REQUIRES } from './change.mjs';
import { missingArtifacts } from './contract.mjs';
import { runSession, buildCommand, modelFor } from './harness.mjs';

export const STAGES = ['intake', 'plan', 'build', 'review', 'qa', 'ship', 'compound'];

export const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 6).join('-') || 'change';

export function stagePrompt(stage, id, idea, retryMissing) {
  return [
    `You are running ostack autopilot, stage "${stage}", for change "${id}" (folder .ostack/changes/${id}/).`,
    `Goal from the user: ${idea}`,
    `Invoke the ostack:${stage} skill and follow it exactly. Read earlier stages' files in the change folder; do not redo them.`,
    'This is a headless run: no human will answer. Apply the skill\'s "Autonomous defaults", record every decision as a Ruling in ledger.md, and never merge, deploy, or push to main.',
    stage === 'qa' ? 'If this change has no user-facing UI/HTTP behaviour, write qa.md saying "N/A: <reason>" and stop.' : '',
    retryMissing?.length ? `Your previous attempt at this stage did not produce: ${retryMissing.join(', ')}. Produce them now.` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

// Branch ostack/<id> in place when the tree is clean; otherwise an isolated worktree.
export function prepareWorkspace(id, cwd) {
  const root = repoRoot(cwd);
  if (!existsSync(join(root, '.git'))) throw new Error(`${root} is not a git repository; autopilot needs git to isolate work`);
  const branch = `ostack/${id}`;
  const dirty = git(['status', '--porcelain'], root).length > 0;
  const exists = (() => {
    try {
      git(['rev-parse', '--verify', branch], root);
      return true;
    } catch {
      return false;
    }
  })();
  if (!dirty) {
    git(['checkout', ...(exists ? [] : ['-b']), branch], root);
    return { dir: root, branch, worktree: false };
  }
  const wt = `${root}-ostack-${id}`;
  if (!existsSync(wt)) git(['worktree', 'add', ...(exists ? [wt, branch] : ['-b', branch, wt])], root);
  return { dir: wt, branch, worktree: true };
}

export async function runAutopilot({ idea, harness = 'claude', id, from, dryRun = false, cwd = process.cwd(), log = console.log }) {
  if (!idea) throw new Error('usage: ostack run autopilot "<idea>"');
  const config = loadConfig(cwd);
  id ??= slugify(idea);
  const stages = from ? STAGES.slice(STAGES.indexOf(from)) : STAGES;
  if (dryRun) {
    for (const s of stages) log(`[${s}] ${buildCommand(harness, { prompt: stagePrompt(s, id, idea), model: modelFor(s, harness), permissionMode: config.autopilot?.permissionMode ?? 'auto' }).join(' ').slice(0, 300)}`);
    return { id, dryRun: true };
  }
  const ws = prepareWorkspace(id, cwd);
  log(`ostack autopilot: change ${id} on ${ws.branch}${ws.worktree ? ` (worktree ${ws.dir})` : ''} via ${harness}`);
  const runLog = (row) => appendFileSync(join(changeDir(id, ws.dir), 'run-log.jsonl'), JSON.stringify({ ts: new Date().toISOString(), ...row }) + '\n');

  for (const stage of stages) {
    const run = setStage(id, stage, ws.dir);
    let missing = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      log(`→ ${stage}${attempt > 1 ? ' (retry)' : ''}`);
      const r = runSession(harness, {
        prompt: stagePrompt(stage, id, idea, missing),
        cwd: ws.dir,
        model: modelFor(stage, harness),
        permissionMode: config.autopilot?.permissionMode ?? 'auto',
      });
      missing = missingArtifacts(run, ws.dir);
      runLog({ stage, attempt, ok: r.ok, status: r.status, costUsd: r.costUsd, durationMs: r.durationMs, missing, error: r.error });
      if (r.ok && !missing.length) break;
      if (attempt === 2) {
        clearStage(ws.dir);
        throw new Error(`stage ${stage} failed${missing.length ? `; missing ${missing.join(', ')}` : ''}${r.error ? ` (${r.error})` : ''}. Resume with: ostack run autopilot "${idea}" --id ${id} --from ${stage}`);
      }
    }
    if (stage === 'intake' || stage === 'plan') {
      const problems = checkChange(id, ws.dir);
      if (problems.length) runLog({ stage, structureProblems: problems });
    }
  }
  clearStage(ws.dir);
  log(`✔ autopilot finished for ${id}. Review the PR; ostack never merges.`);
  return { id, ...ws };
}

export async function cli(f) {
  const [sub, ...rest] = f._;
  if (sub !== 'autopilot') throw new Error('usage: ostack run autopilot "<idea>" [--harness claude|codex|cursor] [--id slug] [--from stage] [--dry-run]');
  await runAutopilot({ idea: rest.join(' '), harness: f.harness ?? 'claude', id: f.id, from: f.from, dryRun: !!f['dry-run'] });
}

export { STAGE_REQUIRES };
