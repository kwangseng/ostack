import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.OSTACK_HOME = mkdtempSync(join(tmpdir(), 'ostack-tools-'));
const brand = await import('../lib/brand.mjs');
const { checkShape } = await import('../lib/shape.mjs');
const { exportTo } = await import('../lib/export.mjs');
const { checkChange } = await import('../lib/change.mjs');

test('brand: template passes check; low contrast and bad refs are caught; css export', () => {
  brand.newBrand('acme');
  assert.deepEqual(brand.checkBrand('acme'), []);
  const t = JSON.parse(readFileSync(join(brand.brandDir('acme'), 'tokens.json'), 'utf8'));
  t.color.text.default.$value = '#eeeeee';
  t.color.bg.brand.$value = '{color.nope}';
  const p = brand.checkTokens(t);
  assert.ok(p.some((x) => /contrast color.text.default/.test(x)));
  assert.ok(p.some((x) => /unknown token color.nope/.test(x)));
  assert.match(brand.toCss(JSON.parse(readFileSync(join(brand.brandDir('acme'), 'tokens.json'), 'utf8'))), /--color-text-default: #111827;/);
  assert.equal(brand.contrast('#000000', '#ffffff').toFixed(0), '21');
});

test('shape: the ostack repo itself has no shape errors', () => {
  assert.deepEqual(checkShape().errors, []);
});

test('export: codex gets skills + AGENTS.md block (idempotent); cursor gets rule', () => {
  const out = mkdtempSync(join(tmpdir(), 'codex-'));
  writeFileSync(join(out, 'AGENTS.md'), '# my own notes\n');
  exportTo('codex', { out });
  exportTo('codex', { out });
  const a = readFileSync(join(out, 'AGENTS.md'), 'utf8');
  assert.match(a, /# my own notes/);
  assert.equal(a.match(/ostack:start/g).length, 1);
  assert.ok(existsSync(join(out, 'skills', 'ostack-debug', 'SKILL.md')));
  assert.ok(existsSync(join(out, 'skills', 'ostack-agent-reviewer', 'SKILL.md')));
  assert.match(readFileSync(join(out, 'skills', 'ostack-go', 'SKILL.md'), 'utf8'), /name: ostack-go/);
  const cur = mkdtempSync(join(tmpdir(), 'cursor-'));
  exportTo('cursor', { out: cur });
  assert.match(readFileSync(join(cur, 'rules', 'ostack.mdc'), 'utf8'), /alwaysApply: true/);
});

test('check-change: catches missing scenarios and too many clarifications', async () => {
  const { mkdirSync } = await import('node:fs');
  const proj = mkdtempSync(join(tmpdir(), 'chg-'));
  mkdirSync(join(proj, '.git'));
  const d = join(proj, '.ostack', 'changes', 'x', 'specs');
  mkdirSync(d, { recursive: true });
  writeFileSync(join(proj, '.ostack/changes/x/proposal.md'), '# Why\nx\n# What changes\nx\n# Assumptions\nx\n<frozen>keep</frozen>\n');
  writeFileSync(join(d, 'a.md'), '## ADDED Requirements\n### Requirement: R\nThe system SHALL x. [NEEDS CLARIFICATION: a] [NEEDS CLARIFICATION: b] [NEEDS CLARIFICATION: c] [NEEDS CLARIFICATION: d]\n');
  const p = checkChange('x', proj);
  assert.ok(p.some((x) => /no scenario/.test(x)));
  assert.ok(p.some((x) => /4 \[NEEDS CLARIFICATION\]/.test(x)));
});
