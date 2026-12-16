// Mechanical pre-compaction handoff: first request verbatim + newest turns within a byte budget.
import { turns, userPrompts } from './transcript.mjs';

export function buildHandoff(rows, budget = 16_000) {
  const prompts = userPrompts(rows);
  const first = prompts[0] ?? '(no user request found)';
  const all = turns(rows).filter((t) => !t.isToolResult);
  const picked = [];
  let used = Math.min(first.length, 4000) + 400;
  for (let i = all.length - 1; i >= 0; i--) {
    const t = all[i];
    const line = `${t.role === 'user' ? 'USER' : 'ASSISTANT'}: ${t.text.length > 1500 ? t.text.slice(0, 1500) + '…' : t.text}`;
    if (used + line.length > budget) break;
    picked.unshift(line);
    used += line.length;
  }
  const omitted = all.length - picked.length;
  return [
    `# Handoff (written ${new Date().toISOString()} before compaction)`,
    '## First request (verbatim)',
    first.length > 4000 ? first.slice(0, 4000) + '…' : first,
    `## Newest turns (${omitted} earlier turn(s) omitted)`,
    ...picked,
  ].join('\n\n');
}
