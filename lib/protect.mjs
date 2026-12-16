// Protected paths: the self-improvement loop (and any agent) may not modify ostack's safety hooks,
// its holdout evals, or its eval gate. Enforced two ways:
//  1. guard hook (Claude Code) denies Edit/Write/Bash-writes to protected paths;
//  2. a SHA-256 manifest (ostack.protected.sha256) verified by `ostack verify-integrity`,
//     which works on every harness, hooks or not.
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitSegments, tokens } from './shell.mjs';

export const OSTACK_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

function globToRe(glob) {
  const re = glob
    .split('/')
    .map((part) => (part === '**' ? '(?:.*)' : part.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]')))
    .join('/')
    .replace(/\(\?:\.\*\)\//g, '(?:.*/)?');
  return new RegExp('^' + re + '$');
}

export function isProtected(absPath, config) {
  if (!absPath) return false;
  const abs = resolve(absPath);
  if (!(abs === OSTACK_ROOT || abs.startsWith(OSTACK_ROOT + sep))) return false;
  const rel = relative(OSTACK_ROOT, abs).split(sep).join('/');
  return (config?.protected ?? []).some((g) => globToRe(g).test(rel));
}

const WRITERS = /^(rm|mv|cp|tee|sed|perl|truncate|chmod|ln|install|rsync|dd)$/;

export function checkProtectedEdit(tool, input = {}, config) {
  if (process.env.OSTACK_ALLOW_PROTECTED === '1') return null; // human maintenance escape hatch
  const p = input.file_path ?? input.notebook_path;
  if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool) && isProtected(p, config)) {
    return { decision: 'deny', id: 'protected-path', reason: `${p} is an ostack protected file (safety hook / eval gate / holdout). Only a human may change it (OSTACK_ALLOW_PROTECTED=1).` };
  }
  if (tool === 'Bash') {
    for (const seg of splitSegments(input.command ?? '')) {
      const toks = tokens(seg);
      const writes = WRITERS.test(toks[0] ?? '') || />/.test(seg);
      if (!writes) continue;
      const hit = toks.slice(1).concat((seg.match(/>\s*(\S+)/) ?? [])[1] ?? []).find((t) => isProtected(resolve(input.cwd ?? process.cwd(), t), config));
      if (hit) return { decision: 'deny', id: 'protected-path', reason: `Command would modify ostack protected file ${hit}.` };
    }
  }
  return null;
}

// ---- integrity manifest ----
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '.git' || name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

export function protectedFiles(config) {
  return walk(OSTACK_ROOT)
    .filter((p) => isProtected(p, config) && !p.endsWith('ostack.protected.sha256'))
    .sort();
}

export function sha(p) {
  return createHash('sha256').update(readFileSync(p)).digest('hex');
}

export const MANIFEST = join(OSTACK_ROOT, 'ostack.protected.sha256');

export function writeManifest(config) {
  const lines = protectedFiles(config).map((p) => `${sha(p)}  ${relative(OSTACK_ROOT, p).split(sep).join('/')}`);
  writeFileSync(MANIFEST, lines.join('\n') + '\n');
  return lines.length;
}

// Returns list of problems: modified, missing, or added protected files. Empty = intact.
export function verifyManifest(config) {
  if (!existsSync(MANIFEST)) return ['manifest missing'];
  const expected = new Map(
    readFileSync(MANIFEST, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((l) => {
        const [h, ...rest] = l.split('  ');
        return [rest.join('  '), h];
      }),
  );
  const problems = [];
  const actual = new Map(protectedFiles(config).map((p) => [relative(OSTACK_ROOT, p).split(sep).join('/'), sha(p)]));
  for (const [f, h] of expected) {
    if (!actual.has(f)) problems.push(`missing: ${f}`);
    else if (actual.get(f) !== h) problems.push(`modified: ${f}`);
  }
  for (const f of actual.keys()) if (!expected.has(f)) problems.push(`added: ${f}`);
  return problems;
}
