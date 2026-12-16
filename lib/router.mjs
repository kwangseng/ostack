// Deterministic prompt classification for the ambient router. Cheap regex heuristics only;
// the model still decides — this adds at most one line of guidance.

const CORRECTION = /^\s*(no\b|nope\b|don'?t\b|do not\b|stop\b|wrong\b|actually\b|that'?s (not|wrong)|not what i|undo\b|revert\b|why did you\b|you (forgot|missed|broke)\b)/i;
const QUESTION = /^\s*(what|why|how|when|where|which|who|is|are|does|do|can|could|should|would|explain)\b[^\n]*\?\s*$|\?\s*$/i;
const FEATURE = /\b(build|implement|create|add|develop|design|refactor|migrate|rewrite|integrate|set up|setup|scaffold|redesign|launch)\b/i;
const BIG_NOUN = /\b(feature|app|application|service|api|endpoint|page|dashboard|system|module|integration|pipeline|flow|auth|authentication|payment|onboarding|website|landing page|cli|plugin|database|schema|migration)s?\b/i;
const SMALL = /\b(typo|rename|bump|tweak|small|quick(ly)?|minor|one[- ]liner|just (fix|change|do))\b/i;
const OPT_OUT = /\b(just do it|quick(ly)?|no (pipeline|autopilot)|skip (the )?(pipeline|process))\b/i;
const EXPLICIT = /\b(autopilot|ostack[: ]go|full pipeline)\b/i;

export function isCorrection(prompt) {
  return CORRECTION.test(prompt ?? '');
}

// Returns 'question' | 'small' | 'feature' | 'explicit' | 'other'
export function classify(prompt = '') {
  const p = prompt.trim();
  if (!p) return 'other';
  if (EXPLICIT.test(p)) return 'explicit';
  if (QUESTION.test(p) && p.length < 400) return 'question';
  if (SMALL.test(p) || OPT_OUT.test(p)) return 'small';
  if (FEATURE.test(p) && (BIG_NOUN.test(p) || p.length > 280)) return 'feature';
  return 'other';
}

export const ASK_AUTOPILOT =
  'ostack router: this request looks feature-sized. Before starting work, ask the user with the question tool (not plain text): ' +
  '"Run full ostack autopilot (spec → plan → build → review → PR)? (Recommended)" / "Lighter: build + verify only" / "Just answer or plan". ' +
  'State in one line why it looks feature-sized. If they choose autopilot, invoke the ostack:go skill.';
