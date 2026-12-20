import { describe, expect, it } from 'vitest';
import { evaluate } from './eval.mjs';
import { DEV, HOLDOUT } from './labelled.js';

// First run, before any rule was changed: DEV 112/116, HOLDOUT 46/50 (92%).
// The misses were then fixed, so the scores below are regression checks on a
// set we wrote ourselves, not an estimate of accuracy on real forms.
describe('labelled question titles (self-written)', () => {
  it('has at least 60 titles, with at least 20 that are not personal data', () => {
    const all = [...DEV, ...HOLDOUT];
    expect(all.length).toBeGreaterThanOrEqual(60);
    expect(all.filter(([, types]) => !types.length).length).toBeGreaterThanOrEqual(20);
  });

  it.each(Object.entries({ DEV, HOLDOUT }))('%s set has no regressions', (name, set) => {
    const result = evaluate(set);
    console.log(`${name}: ${result.correct}/${result.total} exact, precision ${result.precision.toFixed(3)}, recall ${result.recall.toFixed(3)}`);
    expect(result.wrong).toEqual([]);
  });
});
