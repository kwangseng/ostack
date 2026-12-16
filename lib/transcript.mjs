// Read Claude Code transcripts (JSONL) in place. Tolerant of format drift: unknown rows are skipped.
import { openSync, readSync, fstatSync, closeSync, existsSync, readFileSync } from 'node:fs';

export function readTail(path, bytes = 256 * 1024) {
  if (!path || !existsSync(path)) return '';
  const fd = openSync(path, 'r');
  try {
    const size = fstatSync(fd).size;
    const start = Math.max(0, size - bytes);
    const buf = Buffer.alloc(size - start);
    readSync(fd, buf, 0, buf.length, start);
    const text = buf.toString('utf8');
    return start > 0 ? text.slice(text.indexOf('\n') + 1) : text;
  } finally {
    closeSync(fd);
  }
}

export function parseRows(text) {
  const rows = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      rows.push(JSON.parse(line));
    } catch {}
  }
  return rows;
}

export function readRows(path, { tailBytes } = {}) {
  if (!path || !existsSync(path)) return [];
  return parseRows(tailBytes ? readTail(path, tailBytes) : readFileSync(path, 'utf8'));
}

// Latest context usage in tokens, from the newest assistant row carrying usage.
export function latestUsage(rows) {
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    const u = r?.message?.usage;
    if (r?.type === 'assistant' && u && !r.isSidechain) {
      const tokens = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.output_tokens ?? 0);
      return { tokens, model: r.message.model ?? '' };
    }
  }
  return null;
}

// Context window for a model. Transcripts don't record it, so: explicit [1m] suffix → 1M;
// a per-model window learned from observation (usage ever exceeded 200k → 1M); else fallback.
export function contextWindow(model, learned = {}, fallback = 200_000) {
  if (/\[1m\]|-1m\b/i.test(model ?? '')) return 1_000_000;
  return learned[model] ?? fallback;
}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map((c) => (c.type === 'text' ? c.text : c.type === 'tool_use' ? `[tool ${c.name}]` : c.type === 'tool_result' ? `[tool result${c.is_error ? ' ERROR' : ''}]` : ''))
    .filter(Boolean)
    .join(' ');
}

// Simplified conversation turns: { role: 'user'|'assistant', text, isToolResult }
export function turns(rows) {
  const out = [];
  for (const r of rows) {
    if (r.isSidechain || r.isMeta) continue;
    if (r.type !== 'user' && r.type !== 'assistant') continue;
    const content = r.message?.content;
    const isToolResult = Array.isArray(content) && content.every((c) => c.type === 'tool_result');
    const text = textOf(content).trim();
    if (text) out.push({ role: r.type, text, isToolResult });
  }
  return out;
}

const WRAPPER = /^<(command-|local-command|system-reminder|task-notification|bash-|user-memory)/;

// Real human prompts (not tool results, not command/system wrappers), including messages the
// user typed mid-turn (stored as queue-operation enqueue rows).
export function userPrompts(rows) {
  const out = [];
  for (const r of rows) {
    if (r.isSidechain || r.isMeta) continue;
    if (r.type === 'queue-operation' && r.operation === 'enqueue' && typeof r.content === 'string' && !WRAPPER.test(r.content.trim())) {
      out.push(r.content.trim());
    } else if (r.type === 'user') {
      const c = r.message?.content;
      if (Array.isArray(c) && c.every((x) => x.type === 'tool_result')) continue;
      const text = textOf(c).trim();
      if (text && !WRAPPER.test(text)) out.push(text);
    }
  }
  return out;
}
