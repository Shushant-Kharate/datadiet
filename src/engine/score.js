import { NOTICE_WEIGHTS } from './checklist.js';

/**
 * Privacy Risk Score, 0 (good) to 100 (bad).
 *
 *   score = min(70, sum of field points) + notice points
 *
 * Field points per data type found, by status and sensitivity (1, 2, 3):
 *   excess  5 / 12 / 30
 *   review  1 /  4 / 10
 *   ok      0 /  0 /  3   (necessary, but still risky to hold)
 *   Excess and review points are halved when the question is marked optional.
 *
 * Notice points = 30 x (weight of missing elements / weight of elements that apply)
 *   purpose 6, itemised 6, retention 6, withdrawal 5, grievance 3,
 *   parental 4 (only when people under 18 may respond)
 *
 * A form with no personal data scores 0.
 * Levels: green 0-24, amber 25-59, red 60-100.
 *
 * The weights are our own design choice, not a legal or statistical measure.
 */
export const SCORING = Object.freeze({
  fieldCap: 70,
  noticeMax: 30,
  points: { excess: [0, 5, 12, 30], review: [0, 1, 4, 10], ok: [0, 0, 0, 3] },
  optionalFactor: 0.5,
  green: 24,
  amber: 59,
});

export function fieldPoints({ status, sensitivity }, optional) {
  const base = SCORING.points[status]?.[sensitivity] ?? 0;
  return optional && status !== 'ok' ? base * SCORING.optionalFactor : base;
}

/** @returns {{score:number, level:string, breakdown:{fields:number, notice:number}}} */
export function scoreAudit(fields, checklist) {
  if (!fields.some((f) => f.status !== 'none')) return { score: 0, level: 'green', breakdown: { fields: 0, notice: 0 } };
  const raw = fields.reduce(
    (sum, f) => sum + f.types.reduce((s, t) => s + fieldPoints(t, f.question.required === false), 0), 0);
  const fieldScore = Math.min(SCORING.fieldCap, raw);
  const weigh = (items) => items.reduce((s, i) => s + NOTICE_WEIGHTS[i.id], 0);
  const applies = checklist.filter((i) => i.applies);
  const noticeScore = applies.length ? (SCORING.noticeMax * weigh(applies.filter((i) => !i.present))) / weigh(applies) : 0;
  const score = Math.round(fieldScore + noticeScore);
  const level = score <= SCORING.green ? 'green' : score <= SCORING.amber ? 'amber' : 'red';
  return { score, level, breakdown: { fields: Math.round(fieldScore), notice: score - Math.round(fieldScore) } };
}
