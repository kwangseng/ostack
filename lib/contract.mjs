// Skill/stage contracts: a run file lists outputs a stage must produce before it may stop.
import { existsSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';

export function missingArtifacts(run, cwd) {
  return (run.requires ?? []).filter((p) => !existsSync(isAbsolute(p) ? p : join(cwd, p)));
}
