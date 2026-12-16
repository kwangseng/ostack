// Context-fill levels and messages for the context-meter hook.
export function levelFor(frac, c = {}) {
  if (frac >= (c.criticalAt ?? 0.8)) return 3;
  if (frac >= (c.checkpointAt ?? 0.65)) return 2;
  if (frac >= (c.warnAt ?? 0.5)) return 1;
  return 0;
}

export const MESSAGES = {
  1: (p) => `ostack context ${p}% used: avoid starting large new work in this context; send exploration to subagents and pass them file paths, not pasted content.`,
  2: (p) => `ostack context ${p}% used: write a checkpoint now — update STATE.md (position, decisions, next step) via the ostack:checkpoint skill — then continue.`,
  3: (p) => `ostack context ${p}% used: finish only the current step, update STATE.md, then tell the user the session should be compacted or cleared; do not start new work.`,
};
