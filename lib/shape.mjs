// Shape checker: structural rules for ostack's own skills, agents, principles, hooks and evals.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { parseFrontmatter } from './frontmatter.mjs';
import { OSTACK_ROOT } from './protect.mjs';
import { skills } from './inventory.mjs';

const MODELS = ['haiku', 'sonnet', 'opus', 'inherit'];

export function checkShape(root = OSTACK_ROOT) {
  const errors = [];
  const warnings = [];
  const evalText = (() => {
    const dir = join(root, 'evals');
    if (!existsSync(dir)) return '';
    let t = '';
    const walk = (d) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        if (e.name === 'results') continue;
        if (e.isDirectory()) walk(join(d, e.name));
        else if (e.name.endsWith('.md') || e.name.endsWith('.yaml')) t += readFileSync(join(d, e.name), 'utf8') + '\n';
      }
    };
    walk(dir);
    return t;
  })();

  for (const s of skills(root)) {
    const where = `skill ${basename(s.dir)}`;
    if (s.name !== basename(s.dir)) errors.push(`${where}: frontmatter name "${s.name}" ≠ directory`);
    const internal = /only inside an ostack|only when that cycle/.test(s.description);
    if (!s.description || (s.description.length < 40 && !internal)) errors.push(`${where}: description missing or too short (<40 chars) — it is the only trigger`);
    if (s.description.length > 1024) errors.push(`${where}: description > 1024 chars`);
    if (s.lines > 150) warnings.push(`${where}: ${s.lines} lines (>150) — move reference material to references/`);
    const body = readFileSync(join(s.dir, 'SKILL.md'), 'utf8');
    if (!/verif/i.test(body)) warnings.push(`${where}: no verification step`);
    if (s.modelInvocable && !internal && !new RegExp(`(?:[\\w-]+:)?${s.name}\\b`).test(evalText)) warnings.push(`${where}: no eval case mentions it (routing untested)`);
  }

  const agentsDir = join(root, 'agents');
  for (const f of existsSync(agentsDir) ? readdirSync(agentsDir).filter((x) => x.endsWith('.md')) : []) {
    const { data, body } = parseFrontmatter(readFileSync(join(agentsDir, f), 'utf8'));
    const where = `agent ${f}`;
    if (data.name !== f.replace(/\.md$/, '')) errors.push(`${where}: name "${data.name}" ≠ filename`);
    if (!data.description) errors.push(`${where}: missing description`);
    if (data.model && !MODELS.includes(data.model)) errors.push(`${where}: model "${data.model}" not a tier (${MODELS.join('|')})`);
    if (!data.tools) warnings.push(`${where}: no tools list (inherits everything)`);
    if (body.split('\n').length > 120) warnings.push(`${where}: long body`);
  }

  const pdir = join(root, 'principles');
  for (const f of existsSync(pdir) ? readdirSync(pdir).filter((x) => x.endsWith('.md')) : []) {
    const { data } = parseFrontmatter(readFileSync(join(pdir, f), 'utf8'));
    for (const k of ['id', 'name', 'trigger', 'rule']) if (!data[k]) errors.push(`principle ${f}: missing ${k}`);
  }

  const hooksJson = join(root, 'hooks', 'hooks.json');
  if (existsSync(hooksJson)) {
    const h = JSON.parse(readFileSync(hooksJson, 'utf8')).hooks ?? {};
    for (const [ev, groups] of Object.entries(h))
      for (const g of groups)
        for (const x of g.hooks) {
          const m = x.command.match(/hooks\/([\w.-]+\.mjs)/);
          if (m && !existsSync(join(root, 'hooks', m[1]))) errors.push(`hooks.json ${ev}: script ${m[1]} missing`);
        }
  }
  return { errors, warnings };
}
