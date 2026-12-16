// Pure decision functions for the guard hooks, kept separate so they are unit-testable.
// Each returns null (no objection) or { decision: 'deny'|'ask', id, reason }.
import { splitSegments, tokens, hasFlag } from './shell.mjs';
import { basename } from 'node:path';

const HOME_TARGETS = /^(\/|~|~\/|\$HOME|\$\{HOME\}|\/\*|~\/\*|\.\.?|\.\.?\/|\*|\/home|\/Users|\/root|\/etc|\/usr|\/var|\/bin|\/opt)\/?$/;
const PROTECTED_BRANCH = /^(main|master|trunk|production|prod|release)$/;

function destructiveSegment(toks) {
  const [cmd, ...args] = toks;
  if (!cmd) return null;
  const bin = basename(cmd);

  if (bin === 'rm') {
    const recursive = hasFlag(args, 'r', ['--recursive']) || hasFlag(args, 'R');
    const targets = args.filter((a) => !a.startsWith('-'));
    if (recursive && targets.some((t) => HOME_TARGETS.test(t))) {
      return { decision: 'deny', id: 'rm-root', reason: `Refusing recursive delete of a root/home-level path (${targets.join(' ')}).` };
    }
    if (recursive) return { decision: 'ask', id: 'rm-recursive', reason: `Recursive delete: ${targets.join(' ') || '(no target)'}` };
  }
  if (bin === 'git') {
    const sub = args.find((a) => !a.startsWith('-'));
    const rest = args.slice(args.indexOf(sub) + 1);
    if (sub === 'push') {
      const force = hasFlag(rest, 'f', ['--force', '--force-with-lease', '--mirror']) || rest.some((a) => a.startsWith('+'));
      const branches = rest.filter((a) => !a.startsWith('-')).slice(1).map((r) => r.replace(/^\+/, '').split(':').pop());
      const toProtected = branches.some((b) => PROTECTED_BRANCH.test(b));
      if (force && (toProtected || branches.length === 0)) return { decision: 'deny', id: 'force-push-protected', reason: 'Force-push to a protected or implicit branch is blocked.' };
      if (force) return { decision: 'ask', id: 'force-push', reason: 'Force-push rewrites remote history.' };
      if (toProtected) return { decision: 'ask', id: 'push-protected', reason: `Direct push to ${branches.join(',')} (ostack: work lands via PR).` };
      if (hasFlag(rest, null, ['--delete']) || rest.some((a) => a.startsWith(':'))) return { decision: 'ask', id: 'push-delete', reason: 'Deleting a remote branch.' };
    }
    if (sub === 'reset' && rest.includes('--hard')) return { decision: 'ask', id: 'reset-hard', reason: 'git reset --hard discards uncommitted work.' };
    if (sub === 'clean' && hasFlag(rest, 'f', ['--force'])) return { decision: 'ask', id: 'git-clean', reason: 'git clean -f deletes untracked files.' };
    if ((sub === 'checkout' || sub === 'restore') && (rest.includes('.') || rest.includes('--')) && !rest.includes('-b')) {
      if (rest.includes('.') ) return { decision: 'ask', id: 'discard-changes', reason: `git ${sub} . discards working-tree changes.` };
    }
    if (sub === 'branch' && hasFlag(rest, 'D')) return { decision: 'ask', id: 'branch-force-delete', reason: 'Force-deleting a branch.' };
    if (sub === 'stash' && (rest[0] === 'drop' || rest[0] === 'clear')) return { decision: 'ask', id: 'stash-drop', reason: 'Dropping stashed work.' };
    if (sub === 'filter-branch' || sub === 'filter-repo') return { decision: 'ask', id: 'history-rewrite', reason: 'Rewriting repository history.' };
  }
  if (bin === 'gh' && args[0] === 'pr' && args[1] === 'merge') {
    return { decision: 'ask', id: 'pr-merge', reason: 'ostack policy: autopilot never merges; merging is the human\'s call.' };
  }
  if (bin === 'gh' && args[0] === 'repo' && args[1] === 'delete') return { decision: 'deny', id: 'repo-delete', reason: 'Deleting a repository is blocked.' };
  if (bin === 'mkfs' || bin.startsWith('mkfs.')) return { decision: 'deny', id: 'mkfs', reason: 'Formatting a filesystem is blocked.' };
  if (bin === 'dd' && args.some((a) => /^of=\/dev\//.test(a))) return { decision: 'deny', id: 'dd-device', reason: 'Writing to a raw device is blocked.' };
  if (bin === 'chmod' && hasFlag(args, 'R') && args.some((a) => HOME_TARGETS.test(a))) return { decision: 'deny', id: 'chmod-root', reason: 'Recursive chmod on a root/home-level path is blocked.' };
  if (bin === 'terraform' && (args[0] === 'destroy' || (args[0] === 'apply' && args.includes('-destroy')))) return { decision: 'ask', id: 'terraform-destroy', reason: 'terraform destroy tears down infrastructure.' };
  if (bin === 'kubectl' && args[0] === 'delete') return { decision: 'ask', id: 'kubectl-delete', reason: 'kubectl delete removes cluster resources.' };
  if (bin === 'docker' && (args.join(' ').match(/^(system|volume|image|container) prune/))) return { decision: 'ask', id: 'docker-prune', reason: 'Docker prune deletes data.' };
  if (/^(psql|mysql|sqlite3|mongosh)$/.test(bin) || bin === 'echo' || bin === 'printf') {
    const sql = toks.join(' ');
    if (/\b(drop\s+(table|database|schema)|truncate\s+table|delete\s+from\s+\w+\s*;?\s*$)/i.test(sql)) {
      return { decision: 'ask', id: 'sql-destructive', reason: 'Destructive SQL statement.' };
    }
  }
  return null;
}

export function checkDestructive(command) {
  if (!command) return null;
  if (/:\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:/.test(command)) return { decision: 'deny', id: 'fork-bomb', reason: 'Fork bomb.' };
  let worst = null;
  for (const seg of splitSegments(command)) {
    const r = destructiveSegment(tokens(seg));
    if (r && (!worst || (r.decision === 'deny' && worst.decision !== 'deny'))) worst = r;
  }
  return worst;
}

export function checkNoVerify(command) {
  for (const seg of splitSegments(command ?? '')) {
    const toks = tokens(seg);
    if (basename(toks[0] ?? '') !== 'git') continue;
    const sub = toks.slice(1).find((a) => !a.startsWith('-'));
    const rest = toks.slice(toks.indexOf(sub) + 1);
    if (['commit', 'push', 'merge', 'rebase', 'am', 'cherry-pick'].includes(sub)) {
      if (rest.includes('--no-verify') || (sub === 'commit' && hasFlag(rest, 'n'))) {
        return { decision: 'deny', id: 'no-verify', reason: 'Skipping git hooks (--no-verify) is blocked: fix what the hook reports instead.' };
      }
      if (rest.includes('--no-gpg-sign')) return { decision: 'deny', id: 'no-gpg-sign', reason: 'Disabling commit signing is blocked.' };
    }
    if (toks.includes('core.hooksPath') || toks.some((t) => /^core\.hooksPath=/.test(t))) {
      return { decision: 'deny', id: 'hooks-path', reason: 'Redirecting core.hooksPath to bypass hooks is blocked.' };
    }
  }
  return null;
}

// ---- secrets ----
const SECRET_FILE = [
  /(^|\/)\.env(\.[\w.-]+)?$/i,
  /(^|\/)\.envrc$/i,
  /\.(pem|key|p12|pfx|keystore|jks)$/i,
  /(^|\/)id_(rsa|dsa|ecdsa|ed25519)$/,
  /(^|\/)\.aws\/credentials$/,
  /(^|\/)\.ssh\/[^/]+$/,
  /(^|\/)\.netrc$/,
  /(^|\/)\.pgpass$/,
  /(^|\/)(credentials|secrets?)\.(json|ya?ml|toml)$/i,
  /(^|\/)\.docker\/config\.json$/,
  /(^|\/)\.kube\/config$/,
];
const SECRET_OK = /(^|\/)\.env\.(example|sample|template|dist|defaults)$|\.pub$|(^|\/)\.ssh\/(known_hosts|config)$/i;

export function isSecretPath(p) {
  if (!p) return false;
  return SECRET_FILE.some((re) => re.test(p)) && !SECRET_OK.test(p);
}

const READERS = new Set(['cat', 'less', 'more', 'head', 'tail', 'bat', 'cp', 'mv', 'scp', 'rsync', 'source', '.', 'base64', 'xxd', 'od', 'strings', 'grep', 'rg', 'awk', 'sed', 'curl', 'nl', 'tac', 'sort', 'jq', 'yq']);

export function checkSecretsTool(toolName, input = {}) {
  const pathish = input.file_path ?? input.path ?? input.notebook_path;
  if (['Read', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(toolName) && isSecretPath(pathish)) {
    return { decision: 'deny', id: 'secret-file', reason: `${pathish} looks like a secrets file. Use the .env.example/sample counterpart, or ask the user to provide the specific non-secret value.` };
  }
  if ((toolName === 'Grep' || toolName === 'Glob') && isSecretPath(pathish)) {
    return { decision: 'deny', id: 'secret-file', reason: `${pathish} looks like a secrets file.` };
  }
  if (toolName === 'Bash') {
    for (const seg of splitSegments(input.command ?? '')) {
      const toks = tokens(seg);
      const bin = basename(toks[0] ?? '');
      const hit = toks.slice(1).find((t) => isSecretPath(t.replace(/^.*?=/, '')));
      if (hit && (READERS.has(bin) || /[<>]/.test(seg))) {
        return { decision: 'deny', id: 'secret-shell', reason: `Command reads or moves a secrets file (${hit}). Use the .example counterpart.` };
      }
    }
  }
  return null;
}

// ---- config protection: don't weaken checks to make them pass (principle P3) ----
const CHECK_CONFIG = [
  /(^|\/)\.eslintrc(\.\w+)?$/, /(^|\/)eslint\.config\.\w+$/, /(^|\/)\.prettierrc(\.\w+)?$/, /(^|\/)prettier\.config\.\w+$/,
  /(^|\/)biome\.jsonc?$/, /(^|\/)\.stylelintrc(\.\w+)?$/, /(^|\/)tsconfig(\.[\w-]+)?\.json$/,
  /(^|\/)(\.?ruff)\.toml$/, /(^|\/)\.flake8$/, /(^|\/)mypy\.ini$/, /(^|\/)pyrightconfig\.json$/, /(^|\/)\.pylintrc$/,
  /(^|\/)\.golangci\.ya?ml$/, /(^|\/)clippy\.toml$/, /(^|\/)rustfmt\.toml$/, /(^|\/)\.editorconfig$/,
  /(^|\/)jest\.config\.\w+$/, /(^|\/)vitest\.config\.\w+$/, /(^|\/)pytest\.ini$/, /(^|\/)\.coveragerc$/,
  /(^|\/)\.pre-commit-config\.ya?ml$/, /(^|\/)\.husky\//, /(^|\/)lefthook\.ya?ml$/,
];

export function isCheckConfig(p) {
  return !!p && CHECK_CONFIG.some((re) => re.test(p));
}

export function checkConfigEdit(toolName, input = {}, { exists = true, autopilot = false } = {}) {
  if (!['Edit', 'Write', 'MultiEdit'].includes(toolName)) return null;
  const p = input.file_path;
  if (!isCheckConfig(p) || !exists) return null; // creating a new config is fine
  return {
    decision: autopilot ? 'deny' : 'ask',
    id: 'check-config',
    reason: `${p} configures a lint/type/test/format check. ostack principle P3: fix the code, don't loosen the check. ${autopilot ? 'Blocked in autopilot; record a Ruling and continue.' : 'Confirm this change is intended.'}`,
  };
}
