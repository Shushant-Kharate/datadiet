// node tests/engine/eval.mjs  -> prints every disagreement with the labelled sets
import { detectTypes } from '../../src/engine/classify.js';
import { DEV, HOLDOUT } from './labelled.js';

/** A title counts as correct only if the detected types match the label exactly. */
export function evaluate(set) {
  const wrong = [];
  let tp = 0;
  let fp = 0;
  let fn = 0;
  for (const [title, expected, extra] of set) {
    const got = detectTypes({ id: 'q', title, ...extra }).map((h) => h.type.id);
    const hit = got.filter((t) => expected.includes(t)).length;
    tp += hit;
    fp += got.length - hit;
    fn += expected.length - hit;
    if (hit !== got.length || hit !== expected.length) wrong.push({ title, expected, got });
  }
  return { total: set.length, correct: set.length - wrong.length, precision: tp / (tp + fp), recall: tp / (tp + fn), wrong };
}

if (process.argv[1]?.endsWith('eval.mjs')) {
  for (const [name, set] of Object.entries({ DEV, HOLDOUT })) {
    const { wrong, ...result } = evaluate(set);
    console.log(name, result);
    for (const w of wrong) console.log('  ', JSON.stringify(w));
  }
}
