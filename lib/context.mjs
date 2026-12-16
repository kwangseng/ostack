// Builds the small context blocks ostack injects at SessionStart / SubagentStart.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseFrontmatter } from './frontmatter.mjs';
import { OSTACK_ROOT } from './protect.mjs';
import { projectDir, ostackHome } from './config.mjs';

export function principles() {
  const dir = join(OSTACK_ROOT, 'principles');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => ({ file: join(dir, f), ...parseFrontmatter(readFileSync(join(dir, f), 'utf8')).data }));
}

export function principlesIndex() {
  const lines = principles().map((p) => `- ${p.id} ${p.name} — when: ${p.trigger}. Rule: ${p.rule}`);
  return [
    'ostack principles (cite by id; read the full file before relying on one: ' + join(OSTACK_ROOT, 'principles') + '/<id>-*.md):',
    ...lines,
  ].join('\n');
}

function git(args, cwd) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 2000 }).trim();
  } catch {
    return '';
  }
}

export function gitState(cwd) {
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'], cwd);
  if (!branch) return '';
  const dirty = git(['status', '--porcelain'], cwd).split('\n').filter(Boolean).length;
  const last = git(['log', '-1', '--format=%h %s'], cwd);
  return `git: branch ${branch}, ${dirty} uncommitted file(s)${last ? `, last commit ${last}` : ''}`;
}

function readCapped(p, max) {
  if (!existsSync(p)) return '';
  const t = readFileSync(p, 'utf8').trim();
  return t.length > max ? t.slice(0, max) + '\n…(truncated)' : t;
}

// Titles only (3-layer retrieval: index here, details read on demand).
export function learningTitles(cwd, max) {
  const dir = join(projectDir(cwd), 'solutions');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const { data } = parseFrontmatter(readFileSync(join(dir, f), 'utf8'));
      return { f, title: data.title ?? f.replace(/\.md$/, ''), status: data.status ?? 'active', date: data.date ?? '' };
    })
    .filter((x) => x.status !== 'stale')
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, max)
    .map((x) => `- ${x.title} (${join(dir, x.f)})`);
}

export function instincts(cwd, max) {
  const out = [];
  for (const f of [join(projectDir(cwd), 'instincts.jsonl'), join(ostackHome(), 'instincts.jsonl')]) {
    if (!existsSync(f)) continue;
    for (const line of readFileSync(f, 'utf8').split('\n')) {
      try {
        const i = JSON.parse(line);
        if (i.confidence >= 0.7 && i.status !== 'retired') out.push(i);
      } catch {}
    }
  }
  return out
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, max)
    .map((i) => `- when ${i.trigger}: ${i.action} (conf ${i.confidence})`);
}

export function activeBrand(cwd) {
  let slug = '';
  const local = join(cwd, '.ostack', 'active-brand');
  if (existsSync(local)) slug = readFileSync(local, 'utf8').trim();
  if (!slug) return '';
  const dir = join(ostackHome(), 'brands', slug);
  if (!existsSync(dir)) return `active brand "${slug}" is set but ${dir} does not exist — run the brand-kit skill.`;
  return `active brand: ${slug} (kit: ${dir}; read brand.yaml, voice.md, tokens before any design or copy work)`;
}

export function changeNote() {
  const p = join(ostackHome(), 'evolution', 'unseen.md');
  return readCapped(p, 600);
}

export function sessionStartContext(cwd, config, source = 'startup') {
  const sc = config.sessionStart ?? {};
  const parts = [principlesIndex()];
  parts.push(
    'ostack workflow: questions → answer directly; small fixes → build + verify; anything feature-sized → ask the user (question tool, options) whether to run the full autopilot pipeline before starting it. Pipeline skills: ostack:go routes everything.',
  );
  const g = gitState(cwd);
  if (g) parts.push(g);
  const state = readCapped(join(projectDir(cwd), 'STATE.md'), 1500);
  if (state) parts.push('Project state (ostack STATE.md):\n' + state);
  const handoff = source === 'compact' || source === 'resume' ? readCapped(join(projectDir(cwd), 'handoff.md'), 2500) : '';
  if (handoff) parts.push('Handoff saved before the last compaction (re-verify before acting):\n' + handoff);
  const lt = learningTitles(cwd, sc.maxLearningTitles ?? 12);
  if (lt.length) parts.push('Private learnings for this project (titles; read a file before relying on it):\n' + lt.join('\n'));
  const ins = instincts(cwd, sc.maxInstincts ?? 6);
  if (ins.length) parts.push('Instincts:\n' + ins.join('\n'));
  const b = activeBrand(cwd);
  if (b) parts.push(b);
  const note = changeNote();
  if (note) parts.push('ostack changed itself since your last session (mention this to the user in one line):\n' + note);
  const text = parts.join('\n\n');
  const max = sc.maxChars ?? 6000;
  return text.length > max ? text.slice(0, max) + '\n…(ostack context truncated)' : text;
}

export const WORKER_CONTRACT = [
  'ostack worker contract:',
  '- The bar in your brief is the whole bar: add no extra gates, reviews or scope.',
  '- Evidence before claims (P1): run it, read it, label it (verified: <cmd>) / (inferred: did not run).',
  '- Never weaken a check (P3). Smallest complete change (P2).',
  '- Report: what you changed (paths), what you ran and its result, what you did not check, open risks.',
].join('\n');
