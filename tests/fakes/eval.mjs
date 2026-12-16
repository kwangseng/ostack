// Fake `claude plugin eval --json <out>`: N cases, all passing, configurable cost.
import { writeFileSync } from 'node:fs';
const [out, dir] = process.argv.slice(2);
const cand = dir.includes('worktree');
const pass = cand ? process.env.FAKE_CAND_PASS !== '0' : true;
const cost = cand ? Number(process.env.FAKE_CAND_COST ?? 0.05) : 0.05;
const cases = Array.from({ length: 8 }, (_, i) => ({ name: `c${i}`, arms: { with: [{ score: pass ? 1 : 0, passed: pass, costUsd: cost + (i % 2) * 0.001, judgeCostUsd: 0, error: null }] } }));
writeFileSync(out, JSON.stringify({ schemaVersion: 1, cases }));
