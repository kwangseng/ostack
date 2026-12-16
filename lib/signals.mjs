// Signals: a small append-only JSONL index of facts observed by hooks.
// Facts only (what happened). Judgments (why) are written separately by evolve sessions.
// Transcripts are never copied; they are read in place by path.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ostackHome, ensureDir } from './config.mjs';

export function signalsFile() {
  return join(ensureDir(join(ostackHome(), 'signals')), 'index.jsonl');
}

export function appendSignal(sig) {
  const row = { ts: new Date().toISOString(), ...sig };
  appendFileSync(signalsFile(), JSON.stringify(row) + '\n');
  return row;
}

export function readSignals({ sinceDays } = {}) {
  const f = signalsFile();
  if (!existsSync(f)) return [];
  const cutoff = sinceDays ? Date.now() - sinceDays * 86400_000 : 0;
  const out = [];
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    if (!line) continue;
    try {
      const row = JSON.parse(line);
      if (!cutoff || Date.parse(row.ts) >= cutoff) out.push(row);
    } catch {}
  }
  return out;
}
