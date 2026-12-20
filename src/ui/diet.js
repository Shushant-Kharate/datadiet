import { $, copyText, fill, h, plural } from './dom.js';
import { scoreBlock } from './results.js';

export const ACTION_TEXT = { remove: 'Remove', replace: 'Replace', 'make-optional': 'Make optional' };

const required = (q) => (q.required ? h('span', { class: 'req' }, ' (required)') : null);

/** Pair every original question with what became of it. */
export function pairQuestions(before, diet) {
  const changes = new Map(diet.changes.map((c) => [c.questionId, c]));
  const after = new Map(diet.form.questions.map((q) => [q.id, q]));
  return before.form.questions.map((q) => ({ before: q, change: changes.get(q.id), after: after.get(q.id) || null }));
}

/**
 * Scores: before, after the question changes alone, and (only when the notice
 * has no gaps) the score if the notice were pasted into the form.
 */
export function renderDietScores({ before, diet, withNotice }) {
  fill(
    $('diet-scores'),
    h(
      'div',
      { class: 'score-row' },
      h('div', { class: 'score-cell' }, scoreBlock(before, { label: 'Your form now' })),
      h('div', { class: 'score-cell' }, scoreBlock(diet.audit, { label: 'After the question changes' })),
      h(
        'div',
        { class: 'score-cell assumed' },
        withNotice
          ? [
              scoreBlock(withNotice, { label: 'After changes and notice' }),
              h('p', { class: 'hint' }, 'Assumes you paste the notice below into your form description. It does not count until you do.'),
            ]
          : [
              h('p', { class: 'score-label' }, 'After changes and notice'),
              h('p', { class: 'hint' }, 'Complete the notice details below to see this score.'),
              h('a', { href: '#notice' }, 'Go to the notice'),
            ],
      ),
    ),
  );
}

export function renderDiet({ before, diet }, announce) {
  const pairs = pairQuestions(before, diet);
  const n = diet.changes.length;

  const table = h(
    'table',
    { class: 'compare' },
    h('caption', {}, `Before: ${plural(before.form.questions.length, 'question')}. After: ${diet.form.questions.length}.`),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Before'), h('th', { scope: 'col' }, 'After'))),
    h(
      'tbody',
      {},
      pairs.map(({ before: q, change, after }) =>
        h(
          'tr',
          { class: change ? `row-${change.action}` : null },
          h('td', {}, change && change.action !== 'make-optional' ? h('del', {}, q.title) : q.title, required(q)),
          h(
            'td',
            {},
            change && h('span', { class: 'tag' }, { remove: 'Removed', replace: 'Changed', 'make-optional': 'Now optional' }[change.action]),
            after && h(change ? 'ins' : 'span', {}, after.title),
            after && required(after),
          ),
        ),
      ),
    ),
  );

  const copyButton = h('button', { type: 'button', class: 'btn' }, 'Copy the new question list');
  copyButton.addEventListener('click', () =>
    copyText(
      diet.form.questions.map((q, i) => `${i + 1}. ${q.title}${q.required === false ? ' (optional)' : ''}`).join('\n'),
      copyButton,
      announce,
    ),
  );

  fill(
    $('diet-body'),
    table,
    h('div', { class: 'actions' }, copyButton),
    h('h3', {}, n ? `Changes to make (${n})` : 'No changes suggested'),
    n
      ? h(
          'ol',
          { class: 'changes' },
          diet.changes.map((c) =>
            h(
              'li',
              {},
              h('p', {}, h('strong', {}, `${ACTION_TEXT[c.action]}: `), c.from),
              c.action === 'replace' && c.to && h('p', { class: 'alt' }, h('strong', {}, 'Ask instead: '), c.to),
              h('p', { class: 'why' }, c.reason),
            ),
          ),
        )
      : h('p', {}, before.summary.personal ? 'Every question we recognised fits the purpose you chose. Next, add the notice below.' : 'We found nothing to cut.'),
  );
}
