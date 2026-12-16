// Minimal shell-command analysis for guards. Not a full parser: it splits a command line into
// simple segments on ; && || | & and newlines (outside quotes), strips leading env assignments
// and wrappers (sudo, env, command, nohup, time, xargs), and tokenizes each segment.

export function splitSegments(cmd) {
  const segs = [];
  let cur = '';
  let q = null;
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (q) {
      cur += c;
      if (c === q && cmd[i - 1] !== '\\') q = null;
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      cur += c;
      continue;
    }
    if (c === ';' || c === '\n' || c === '|' || c === '&') {
      if (cur.trim()) segs.push(cur.trim());
      cur = '';
      continue;
    }
    cur += c;
  }
  if (cur.trim()) segs.push(cur.trim());
  // Also look inside $( ... ) and backticks / bash -c "..." payloads.
  const nested = [];
  for (const s of segs) {
    for (const m of s.matchAll(/\$\(([^)]*)\)|`([^`]*)`/g)) nested.push(...splitSegments(m[1] ?? m[2] ?? ''));
    const bc = s.match(/\b(?:bash|sh|zsh)\s+-c\s+(["'])([\s\S]*)\1/);
    if (bc) nested.push(...splitSegments(bc[2]));
  }
  return [...segs, ...nested];
}

const WRAPPERS = new Set(['sudo', 'env', 'command', 'nohup', 'time', 'xargs', 'exec', 'doas']);

export function tokens(segment) {
  const toks = (segment.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((t) => t.replace(/^["']|["']$/g, ''));
  // Strip env assignments and wrapper commands (plus the wrapper's own leading flags).
  let afterWrapper = false;
  while (toks.length) {
    const t = toks[0];
    if (WRAPPERS.has(t)) {
      toks.shift();
      afterWrapper = true;
    } else if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(t)) {
      toks.shift();
    } else if (afterWrapper && t.startsWith('-')) {
      toks.shift();
    } else break;
  }
  return toks;
}

// Short flags may be bundled (-rf). Returns true if any token is a flag containing `letter`
// (short form) or equals one of `longs`.
export function hasFlag(toks, letter, longs = []) {
  return toks.some(
    (t) => (letter && /^-[A-Za-z]+$/.test(t) && t.includes(letter)) || longs.includes(t) || longs.some((l) => t.startsWith(l + '=')),
  );
}
