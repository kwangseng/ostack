// Inventory of ostack's own components and what they cost in always-on context.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from './frontmatter.mjs';
import { OSTACK_ROOT } from './protect.mjs';
import { principlesIndex, WORKER_CONTRACT } from './context.mjs';

export const approxTokens = (s) => Math.ceil((s ?? '').length / 4);

function skillDirs(root) {
  const out = [];
  for (const base of [join(root, 'skills'), ...(existsSync(join(root, 'packs')) ? readdirSync(join(root, 'packs')).map((p) => join(root, 'packs', p, 'skills')) : [])]) {
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base)) if (existsSync(join(base, d, 'SKILL.md'))) out.push(join(base, d));
  }
  return out;
}

export function skills(root = OSTACK_ROOT) {
  return skillDirs(root).map((dir) => {
    const text = readFileSync(join(dir, 'SKILL.md'), 'utf8');
    const { data, body } = parseFrontmatter(text);
    return {
      name: data.name,
      dir,
      pack: dir.includes(`${join(root, 'packs')}`) ? dir.split('/packs/')[1].split('/')[0] : 'core',
      description: data.description ?? '',
      modelInvocable: data['disable-model-invocation'] !== true,
      lines: body.split('\n').length,
      bodyTokens: approxTokens(body),
      pinned: data.metadata === 'pinned' || /pinned/.test(String(data.metadata ?? '')),
    };
  });
}

export function agents(root = OSTACK_ROOT) {
  const dir = join(root, 'agents');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const { data, body } = parseFrontmatter(readFileSync(join(dir, f), 'utf8'));
      return { name: data.name, file: join(dir, f), description: data.description ?? '', model: data.model, bodyTokens: approxTokens(body) };
    });
}

// Always-on context: listed skill descriptions (model-invocable ones are in the catalog; user-only
// ones still cost a name line), agent descriptions, SessionStart injection (principles index +
// routing line), and SubagentStart injection (paid once per subagent).
export function contextBill(root = OSTACK_ROOT) {
  const sk = skills(root);
  const ag = agents(root);
  const rows = [];
  for (const s of sk) rows.push({ component: `skill ${s.name}`, tokens: s.modelInvocable ? approxTokens(`${s.name}: ${s.description}`) : approxTokens(`ostack:${s.name}`), kind: s.modelInvocable ? 'catalog' : 'name-only' });
  for (const a of ag) rows.push({ component: `agent ${a.name}`, tokens: approxTokens(`${a.name}: ${a.description}`), kind: 'agent-list' });
  rows.push({ component: 'session-start principles+routing', tokens: approxTokens(principlesIndex()) + 60, kind: 'session' });
  const total = rows.reduce((n, r) => n + r.tokens, 0);
  const perSubagent = approxTokens(principlesIndex() + WORKER_CONTRACT);
  return { rows, total, perSubagent };
}
