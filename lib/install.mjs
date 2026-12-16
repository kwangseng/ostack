// `ostack install`: register the plugin with Claude Code, and optionally the statusline,
// the idle evolve timer, and Codex/Cursor exports. Each step is explicit and reversible.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { OSTACK_ROOT } from './protect.mjs';
import { ostackHome } from './config.mjs';
import { exportTo } from './export.mjs';

const sh = (cmd, args, input) => spawnSync(cmd, args, { encoding: 'utf8', input });
const OSTACK_BIN = `node "${join(OSTACK_ROOT, 'bin', 'ostack')}"`;
export const CRON_LINE = `17 * * * * ${OSTACK_BIN} evolve --ambient >> "${join(ostackHome(), 'evolution', 'cron.log')}" 2>&1 # ostack-evolve`;

export function settingsPath() {
  return process.env.OSTACK_CLAUDE_SETTINGS || join(homedir(), '.claude', 'settings.json');
}

export function setStatusline({ force = false } = {}) {
  const p = settingsPath();
  const s = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {};
  const want = { type: 'command', command: `${OSTACK_BIN} statusline` };
  if (s.statusLine && s.statusLine.command !== want.command && !force) return `kept your existing statusLine (${s.statusLine.command}); pass --force to replace it. Without it the context meter estimates from transcripts.`;
  s.statusLine = want;
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(s, null, 2) + '\n');
  return `statusLine set in ${p}`;
}

export function installTimer({ remove = false } = {}) {
  const cur = sh('crontab', ['-l']);
  if (cur.error) return `crontab not available — schedule this yourself (hourly): ${OSTACK_BIN} evolve --ambient`;
  const lines = (cur.status === 0 ? cur.stdout : '').split('\n').filter((l) => l && !l.includes('# ostack-evolve'));
  if (!remove) lines.push(CRON_LINE);
  const r = sh('crontab', ['-'], lines.join('\n') + '\n');
  if (r.status !== 0) return `crontab update failed: ${r.stderr}`;
  return remove ? 'idle evolve timer removed' : 'idle evolve timer installed (hourly; runs only when you have been idle 20+ min and there are new sessions)';
}

export function cli(f) {
  if (f.uninstall) {
    console.log(installTimer({ remove: true }));
    console.log(sh('claude', ['plugin', 'uninstall', 'ostack@ostack']).stdout || 'plugin uninstall attempted');
    return;
  }
  if (f.harness && f.harness !== 'claude') {
    const r = exportTo(f.harness, { out: f.out });
    return console.log(`exported ${r.skills} skills + instructions to ${r.base} (re-run after updating ostack)`);
  }
  const add = sh('claude', ['plugin', 'marketplace', 'add', OSTACK_ROOT]);
  console.log(add.status === 0 ? 'marketplace ostack added' : `marketplace: ${(add.stderr || add.stdout).trim().split('\n').pop()}`);
  const inst = sh('claude', ['plugin', 'install', 'ostack@ostack']);
  console.log(inst.status === 0 ? 'plugin ostack installed (restart Claude Code sessions to load it)' : `install: ${(inst.stderr || inst.stdout).trim().split('\n').pop()}`);
  if (f.statusline) console.log(setStatusline({ force: !!f.force }));
  if (f.timer) console.log(installTimer());
  if (!f.statusline || !f.timer) console.log('optional: ostack install --statusline (exact context %), --timer (ambient self-improvement)');
}
