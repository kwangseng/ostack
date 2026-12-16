// ostack configuration: defaults <- ~/.ostack/config.json <- <project>/.ostack.json
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';

export const DEFAULTS = {
  hooks: { profile: 'standard', disabled: [] },
  context: { warnAt: 0.5, checkpointAt: 0.65, criticalAt: 0.8 },
  sessionStart: { maxChars: 6000, maxInstincts: 6, maxLearningTitles: 12 },
  autopilot: { confirmBeforeFullPipeline: true, neverMerge: true },
  evolve: {
    maxAutoSkills: 15,
    unusedDays: 30,
    alwaysOnTokenBudget: 1700,
    maxFilesPerChange: 3,
    retentionDays: 90,
  },
  // Paths the self-improvement loop may never modify (relative to the ostack repo).
  protected: [
    'hooks/guard.mjs',
    'hooks/hooks.json',
    'lib/hook.mjs',
    'lib/rules.mjs',
    'lib/shell.mjs',
    'lib/protect.mjs',
    'lib/gate.mjs',
    'holdout/**',
    'ostack.protected.sha256',
  ],
};

export function ostackHome() {
  return process.env.OSTACK_HOME || join(homedir(), '.ostack');
}

export function ensureDir(p) {
  mkdirSync(p, { recursive: true });
  return p;
}

function readJson(p) {
  if (!existsSync(p)) return {};
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return {};
  }
}

function merge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b ?? {})) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && typeof a?.[k] === 'object' ? merge(a[k], v) : v;
  }
  return out;
}

export function loadConfig(cwd = process.cwd()) {
  return merge(merge(DEFAULTS, readJson(join(ostackHome(), 'config.json'))), readJson(join(cwd, '.ostack.json')));
}

// Nearest ancestor containing .git, else cwd itself.
export function repoRoot(cwd = process.cwd()) {
  let dir = cwd;
  for (;;) {
    if (existsSync(join(dir, '.git'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return cwd;
    dir = parent;
  }
}

// Stable private per-project directory: ~/.ostack/projects/<hash of repo root>/
export function projectKey(cwd = process.cwd()) {
  return createHash('sha256').update(repoRoot(cwd)).digest('hex').slice(0, 16);
}

export function projectDir(cwd = process.cwd()) {
  return join(ostackHome(), 'projects', projectKey(cwd));
}
