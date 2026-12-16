// Evolve gate (protected). Lexicographic objective:
//   1. ACCURACY first — first-attempt correctness (task passes its graders with no retry/correction).
//   2. COST second — tokens and model price, only when accuracy is not worse.
// A change is never accepted for being cheaper if it makes ostack less accurate.

export const DEFAULT_GATE = {
  k: 2, // significance multiplier on the standard error of the paired difference
  nonInferiority: 0.02, // accuracy may drop at most this much (absolute) — and only within noise — for a cost win
  minCostGain: 0.1, // cost win must be ≥10% relative to count
  minPairs: 6,
};

function mean(xs) {
  return xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
}
function se(xs) {
  if (xs.length < 2) return Infinity;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1) / xs.length);
}

// pairs: [{ case, base: { firstPass: 0|1, tokens, costUsd }, cand: { ... } }] — same case, same seed order.
// cost is costUsd when both sides have it, else tokens.
export function decide(pairs, opts = {}) {
  const g = { ...DEFAULT_GATE, ...opts };
  if (pairs.length < g.minPairs) return { verdict: 'inconclusive', reason: `only ${pairs.length} paired cases (need ${g.minPairs})` };

  const dAcc = pairs.map((p) => p.cand.firstPass - p.base.firstPass);
  const accDelta = mean(dAcc);
  const accSE = se(dAcc);
  const useUsd = pairs.every((p) => p.base.costUsd != null && p.cand.costUsd != null);
  const cost = (r) => (useUsd ? r.costUsd : r.tokens);
  const baseCost = mean(pairs.map((p) => cost(p.base)));
  const dCost = pairs.map((p) => (cost(p.base) - cost(p.cand)) / (baseCost || 1)); // >0 = cheaper
  const costGain = mean(dCost);
  const costSE = se(dCost);
  const stats = { accDelta, accSE: Number.isFinite(accSE) ? accSE : null, costGain, costSE: Number.isFinite(costSE) ? costSE : null, costUnit: useUsd ? 'usd' : 'tokens', n: pairs.length };

  // Accuracy dominates.
  if (accDelta > 0 && accDelta > g.k * accSE) return { verdict: 'accept', reason: 'more accurate', ...stats };
  if (accDelta < 0 && -accDelta > g.k * accSE) return { verdict: 'reject', reason: 'less accurate', ...stats };
  if (-accDelta > g.nonInferiority) return { verdict: 'reject', reason: `accuracy drop ${(-accDelta).toFixed(3)} exceeds non-inferiority margin`, ...stats };

  // Accuracy unchanged within noise → cost decides.
  if (costGain >= g.minCostGain && costGain > g.k * costSE) return { verdict: 'accept', reason: 'same accuracy, cheaper', ...stats };
  if (costGain < 0 && -costGain > g.k * costSE) return { verdict: 'reject', reason: 'same accuracy, costlier', ...stats };

  // Tie: prefer the smaller ostack (P8) — caller passes sizes.
  if (opts.candSize != null && opts.baseSize != null && opts.candSize < opts.baseSize) return { verdict: 'accept', reason: 'tie; candidate is smaller', ...stats };
  return { verdict: 'reject', reason: 'no significant gain', ...stats };
}

// Live (ambient) accuracy proxy from real sessions: share of "done" claims NOT followed by a user
// correction, plus pipeline stages passing on the first attempt. Used to pick what to work on and
// to watch for regressions after a merge — never as the gate itself (that is the eval suite).
export function liveFirstPassRate(signals) {
  const stops = signals.filter((s) => s.type === 'stop' && s.claimsDone);
  const bySession = {};
  for (const s of signals) (bySession[s.session] ??= []).push(s);
  let ok = 0;
  for (const st of stops) {
    const after = (bySession[st.session] ?? []).filter((s) => s.ts > st.ts);
    const next = after.find((s) => s.type === 'prompt');
    if (!next || !next.correction) ok++;
  }
  return stops.length ? { rate: ok / stops.length, n: stops.length } : { rate: null, n: 0 };
}
