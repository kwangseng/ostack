// Tiny YAML-frontmatter reader: supports `key: value`, quoted strings, and `[a, b]` lists.
// Enough for ostack's own files; not a general YAML parser.
export function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { data: {}, body: text };
  const data = {};
  let lastKey = null;
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (kv) {
      lastKey = kv[1];
      data[lastKey] = parseValue(kv[2]);
    } else if (lastKey && /^\s+\S/.test(line)) {
      // folded continuation of the previous scalar
      data[lastKey] = `${data[lastKey] ?? ''} ${line.trim()}`.trim();
    }
  }
  return { data, body: text.slice(m[0].length) };
}

function parseValue(v) {
  v = v.trim();
  if (v === '') return '';
  if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  if (/^(true|false)$/.test(v)) return v === 'true';
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v.replace(/^["']|["']$/g, '');
}
