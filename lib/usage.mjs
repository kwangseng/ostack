// Usage mined from transcripts in place (Claude Code: ~/.claude/projects/*/*.jsonl).
// Counts Skill and Agent invocations per name, with last-used timestamps.
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { readRows } from './transcript.mjs';

export function claudeProjectsDir() {
  return process.env.OSTACK_CLAUDE_PROJECTS || join(homedir(), '.claude', 'projects');
}

export function recentTranscripts({ sinceDays = 30, dir = claudeProjectsDir() } = {}) {
  if (!existsSync(dir)) return [];
  const cutoff = Date.now() - sinceDays * 86400_000;
  const out = [];
  for (const proj of readdirSync(dir)) {
    const pdir = join(dir, proj);
    let entries;
    try {
      entries = readdirSync(pdir);
    } catch {
      continue;
    }
    for (const f of entries) {
      if (!f.endsWith('.jsonl')) continue;
      const p = join(pdir, f);
      const st = statSync(p);
      if (st.mtimeMs >= cutoff) out.push({ path: p, mtime: st.mtimeMs, size: st.size });
    }
  }
  return out.sort((a, b) => b.mtime - a.mtime);
}

export function usageFromRows(rows, acc = { skills: {}, agents: {}, sessions: 0 }) {
  for (const r of rows) {
    if (r.type !== 'assistant') continue;
    const content = r.message?.content;
    if (!Array.isArray(content)) continue;
    for (const c of content) {
      if (c.type !== 'tool_use') continue;
      const ts = r.timestamp ?? null;
      if (c.name === 'Skill' && c.input?.skill) bump(acc.skills, c.input.skill, ts);
      if ((c.name === 'Agent' || c.name === 'Task') && c.input?.subagent_type) bump(acc.agents, c.input.subagent_type, ts);
    }
  }
  acc.sessions++;
  return acc;
}

function bump(map, name, ts) {
  const e = (map[name] ??= { count: 0, last: null });
  e.count++;
  if (ts && (!e.last || ts > e.last)) e.last = ts;
}

export function usage({ sinceDays = 30, dir } = {}) {
  const acc = { skills: {}, agents: {}, sessions: 0 };
  for (const t of recentTranscripts({ sinceDays, dir })) usageFromRows(readRows(t.path), acc);
  return acc;
}
