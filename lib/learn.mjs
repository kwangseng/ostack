// Private learnings: ~/.ostack/projects/<hash>/solutions/*.md with frontmatter.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { projectDir, ensureDir, repoRoot } from './config.mjs';
import { parseFrontmatter } from './frontmatter.mjs';

export function solutionsDir(cwd = process.cwd()) {
  return ensureDir(join(projectDir(cwd), 'solutions'));
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'learning';

// Repo-relative paths cited in the body (backticked), used later for staleness detection.
export function citedPaths(body) {
  return [...new Set([...body.matchAll(/`([\w./-]+\.[a-z]{1,5})(?::\d+)?`/g)].map((m) => m[1]).filter((p) => p.includes('/') || p.includes('.')))];
}

export function writeLearning({ title, tags = [], body, cwd = process.cwd() }) {
  if (!title || !body) throw new Error('title and body are required');
  const dir = solutionsDir(cwd);
  const existing = listLearnings(cwd).find((l) => l.title.toLowerCase() === title.toLowerCase());
  const file = existing?.file ?? join(dir, `${new Date().toISOString().slice(0, 10)}-${slug(title)}.md`);
  const paths = citedPaths(body);
  const fm = [
    '---',
    `title: ${title.replace(/\n/g, ' ')}`,
    `date: ${new Date().toISOString().slice(0, 10)}`,
    `tags: [${tags.join(', ')}]`,
    `paths: [${paths.join(', ')}]`,
    `repo: ${repoRoot(cwd)}`,
    'status: active',
    `hits: ${existing ? (existing.hits ?? 0) + 1 : 0}`,
    '---',
  ].join('\n');
  writeFileSync(file, `${fm}\n${body.trim()}\n`);
  return { file, updated: !!existing };
}

export function listLearnings(cwd = process.cwd()) {
  const dir = join(projectDir(cwd), 'solutions');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const { data } = parseFrontmatter(readFileSync(join(dir, f), 'utf8'));
      return { file: join(dir, f), ...data, title: data.title ?? f };
    });
}

// A learning is stale when every path it cited no longer exists in its repo.
export function staleLearnings(cwd = process.cwd()) {
  return listLearnings(cwd).filter((l) => {
    const paths = Array.isArray(l.paths) ? l.paths : [];
    if (!paths.length || !l.repo) return false;
    return paths.every((p) => !existsSync(join(l.repo, p)));
  });
}
