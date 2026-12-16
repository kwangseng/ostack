// Brand kits: ~/.ostack/brands/<slug>/{brand.yaml, voice.md, tokens.json (DTCG), assets/}.
// The active brand for a project is named in <repo>/.ostack/active-brand.
import { existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ostackHome, ensureDir, repoRoot } from './config.mjs';

export const brandsDir = () => ensureDir(join(ostackHome(), 'brands'));
export const brandDir = (slug) => join(brandsDir(), slug);

const TOKENS_TEMPLATE = {
  $description: 'DTCG design tokens. Reference other tokens with {group.name}.',
  color: {
    brand: { primary: { $type: 'color', $value: '#1f2937' }, accent: { $type: 'color', $value: '#2563eb' } },
    neutral: { 0: { $type: 'color', $value: '#ffffff' }, 900: { $type: 'color', $value: '#111827' } },
    text: { default: { $type: 'color', $value: '{color.neutral.900}' }, inverse: { $type: 'color', $value: '{color.neutral.0}' } },
    bg: { default: { $type: 'color', $value: '{color.neutral.0}' }, brand: { $type: 'color', $value: '{color.brand.primary}' } },
  },
  font: {
    family: { heading: { $type: 'fontFamily', $value: ['Inter', 'system-ui', 'sans-serif'] }, body: { $type: 'fontFamily', $value: ['Inter', 'system-ui', 'sans-serif'] } },
    size: { sm: { $type: 'dimension', $value: '0.875rem' }, md: { $type: 'dimension', $value: '1rem' }, lg: { $type: 'dimension', $value: '1.25rem' }, xl: { $type: 'dimension', $value: '2rem' } },
  },
  space: { 1: { $type: 'dimension', $value: '4px' }, 2: { $type: 'dimension', $value: '8px' }, 4: { $type: 'dimension', $value: '16px' }, 8: { $type: 'dimension', $value: '32px' } },
  radius: { md: { $type: 'dimension', $value: '8px' } },
  $extensions: { ostack: { contrastPairs: [['color.text.default', 'color.bg.default'], ['color.text.inverse', 'color.bg.brand']] } },
};

export function newBrand(slug, { name = slug } = {}) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error('brand slug must be kebab-case');
  const dir = brandDir(slug);
  if (existsSync(dir)) throw new Error(`brand ${slug} already exists at ${dir}`);
  mkdirSync(join(dir, 'assets'), { recursive: true });
  writeFileSync(
    join(dir, 'brand.yaml'),
    `name: ${name}\nslug: ${slug}\nsource: none        # none | guide | tokens — where this kit came from\none_liner: ""        # what the brand does, for whom\naudience: []\npositioning: ""\npersonality: []     # 3-5 adjectives\nlogo: assets/        # put logo files here\nnever: []           # hard don'ts (claims, words, visual moves)\n`,
  );
  writeFileSync(join(dir, 'voice.md'), `# ${name} — voice\n\n## Tone\n<3-5 traits, each with "this, not that">\n\n## Words we use / avoid\n\n## Examples\n| Do | Don't |\n|---|---|\n`);
  writeFileSync(join(dir, 'tokens.json'), JSON.stringify(TOKENS_TEMPLATE, null, 2));
  return dir;
}

export function listBrands() {
  return existsSync(brandsDir()) ? readdirSync(brandsDir()).filter((d) => existsSync(join(brandDir(d), 'tokens.json')) || existsSync(join(brandDir(d), 'brand.yaml'))) : [];
}

export function useBrand(slug, cwd = process.cwd()) {
  if (!existsSync(brandDir(slug))) throw new Error(`no brand "${slug}" (have: ${listBrands().join(', ') || 'none'})`);
  const f = join(ensureDir(join(repoRoot(cwd), '.ostack')), 'active-brand');
  writeFileSync(f, slug + '\n');
  return f;
}

// ---- tokens ----
export function flatten(tokens, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(tokens)) {
    if (k.startsWith('$')) continue;
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && '$value' in v) out[path] = v;
    else if (v && typeof v === 'object') flatten(v, path, out);
  }
  return out;
}

export function resolve(flat, path, seen = new Set()) {
  const t = flat[path];
  if (!t) throw new Error(`unknown token ${path}`);
  const v = t.$value;
  const m = typeof v === 'string' && v.match(/^\{([^}]+)\}$/);
  if (!m) return v;
  if (seen.has(path)) throw new Error(`reference cycle at ${path}`);
  seen.add(path);
  return resolve(flat, m[1], seen);
}

function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`not a hex color: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}
const lum = (hex) => {
  const [r, g, b] = hexToRgb(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export function checkTokens(tokens) {
  const problems = [];
  const flat = flatten(tokens);
  for (const [path, t] of Object.entries(flat)) {
    if (!t.$type && !inheritsType(tokens, path)) problems.push(`${path}: missing $type`);
    try {
      const v = resolve(flat, path);
      if ((t.$type ?? '') === 'color' && typeof v === 'string') hexToRgb(v);
    } catch (e) {
      problems.push(`${path}: ${e.message}`);
    }
  }
  for (const [fg, bg] of tokens.$extensions?.ostack?.contrastPairs ?? []) {
    try {
      const r = contrast(resolve(flat, fg), resolve(flat, bg));
      if (r < 4.5) problems.push(`contrast ${fg} on ${bg} is ${r.toFixed(2)}:1 (< 4.5:1 WCAG AA for text)`);
    } catch (e) {
      problems.push(`contrast ${fg}/${bg}: ${e.message}`);
    }
  }
  return problems;
}

function inheritsType(tokens, path) {
  const parts = path.split('.');
  let node = tokens;
  for (const p of parts.slice(0, -1)) {
    node = node?.[p];
    if (node?.$type) return true;
  }
  return false;
}

export function checkBrand(slug) {
  const dir = brandDir(slug);
  const problems = [];
  for (const f of ['brand.yaml', 'voice.md', 'tokens.json']) if (!existsSync(join(dir, f))) problems.push(`missing ${f}`);
  if (existsSync(join(dir, 'tokens.json'))) {
    try {
      problems.push(...checkTokens(JSON.parse(readFileSync(join(dir, 'tokens.json'), 'utf8'))));
    } catch (e) {
      problems.push(`tokens.json: ${e.message}`);
    }
  }
  return problems;
}

export function toCss(tokens) {
  const flat = flatten(tokens);
  const lines = Object.keys(flat).map((p) => {
    let v = resolve(flat, p);
    if (Array.isArray(v)) v = v.map((x) => (/\s/.test(x) ? `"${x}"` : x)).join(', ');
    return `  --${p.replace(/\./g, '-')}: ${v};`;
  });
  return `:root {\n${lines.join('\n')}\n}\n`;
}

export function cli(f) {
  const [sub, slug] = f._;
  switch (sub) {
    case 'new':
      return console.log(`created ${newBrand(slug, { name: f.name })} — fill brand.yaml, voice.md, tokens.json (or run the brand-kit skill)`);
    case 'use':
      return console.log(`active brand for this project: ${slug} (${useBrand(slug)})`);
    case 'list':
      return console.log(listBrands().join('\n') || '(no brands)');
    case 'check': {
      const p = checkBrand(slug);
      if (p.length) {
        console.log(p.map((x) => `✘ ${x}`).join('\n'));
        process.exitCode = 1;
      } else console.log(`✔ brand ${slug} ok`);
      return;
    }
    case 'css':
      return process.stdout.write(toCss(JSON.parse(readFileSync(join(brandDir(slug), 'tokens.json'), 'utf8'))));
    case 'path':
      return console.log(brandDir(slug));
    default:
      throw new Error('usage: ostack brand new|use|list|check|css|path <slug>');
  }
}
