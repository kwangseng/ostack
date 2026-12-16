import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide, liveFirstPassRate } from '../lib/gate.mjs';

const pairs = (n, base, cand) => Array.from({ length: n }, (_, i) => ({ case: `c${i}`, base: base(i), cand: cand(i) }));

test('more accurate wins even if costlier', () => {
  const r = decide(pairs(10, (i) => ({ firstPass: i < 4 ? 1 : 0, tokens: 1000 }), () => ({ firstPass: 1, tokens: 3000 })));
  assert.equal(r.verdict, 'accept');
  assert.equal(r.reason, 'more accurate');
});

test('cheaper but less accurate is rejected', () => {
  const r = decide(pairs(10, () => ({ firstPass: 1, tokens: 3000 }), (i) => ({ firstPass: i < 6 ? 1 : 0, tokens: 500 })));
  assert.equal(r.verdict, 'reject');
});

test('same accuracy and significantly cheaper is accepted', () => {
  const r = decide(pairs(10, (i) => ({ firstPass: i % 2, tokens: 1000 + i }), (i) => ({ firstPass: i % 2, tokens: 600 + i })));
  assert.equal(r.verdict, 'accept');
  assert.equal(r.reason, 'same accuracy, cheaper');
});

test('noise-only cost difference is not a win; tie prefers smaller', () => {
  const p = pairs(10, (i) => ({ firstPass: 1, tokens: 1000 + (i % 2 ? 50 : -50) }), (i) => ({ firstPass: 1, tokens: 1000 + (i % 2 ? -50 : 50) }));
  assert.equal(decide(p).verdict, 'reject');
  assert.equal(decide(p, { candSize: 10, baseSize: 12 }).verdict, 'accept');
});

test('too few pairs is inconclusive', () => {
  assert.equal(decide(pairs(3, () => ({ firstPass: 0, tokens: 1 }), () => ({ firstPass: 1, tokens: 1 }))).verdict, 'inconclusive');
});

test('live first-pass rate counts done-claims not followed by a correction', () => {
  const s = [
    { type: 'stop', session: 'a', claimsDone: true, ts: '1' },
    { type: 'prompt', session: 'a', correction: true, ts: '2' },
    { type: 'stop', session: 'b', claimsDone: true, ts: '1' },
    { type: 'prompt', session: 'b', correction: false, ts: '2' },
  ];
  assert.deepEqual(liveFirstPassRate(s), { rate: 0.5, n: 2 });
});
