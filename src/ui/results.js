import { COMMENCEMENT_NOTE } from '../engine/index.js';
import { $, LEVEL_TEXT, STATUS_TEXT, chip, fill, h, plural, refsList } from './dom.js';

const SENSITIVITY = { 1: 'Low sensitivity', 2: 'Medium sensitivity', 3: 'High sensitivity' };

/** Score with words, number and a marker on a 0 to 100 scale. */
export function scoreBlock(audit, { label = 'Privacy Risk Score', big = false } = {}) {
  const marker = h('span', { class: 'scale-mark' });
  marker.style.left = `${audit.score}%`;
  return h(
    'div',
    { class: `score level-${audit.level}${big ? ' score-big' : ''}` },
    h('p', { class: 'score-label' }, label),
    h(
      'p',
      { class: 'score-line' },
      h('span', { class: 'score-num' }, audit.score),
      h('span', { class: 'score-of' }, ' / 100'),
      h('strong', { class: 'score-level' }, LEVEL_TEXT[audit.level]),
    ),
    h('div', { class: 'scale', 'aria-hidden': 'true' }, marker),
  );
}

const factRow = (name, value, strong) =>
  h('div', { class: strong ? 'fact strong' : 'fact' }, h('dt', {}, name), h('dd', {}, value));

function renderFacts(audit, purposeLabel) {
  const { summary } = audit;
  const applicable = audit.checklist.filter((c) => c.applies);
  const missing = applicable.filter((c) => !c.present).length;
  const high = audit.fields.filter((f) => f.sensitivity === 3).length;
  fill(
    $('facts'),
    h(
      'div',
      { class: 'facts' },
      h('h3', { class: 'facts-title' }, 'Data Facts'),
      h('p', { class: 'facts-form' }, audit.form.title || 'Your form'),
      h('p', { class: 'facts-purpose' }, `Purpose: ${purposeLabel}`),
      scoreBlock(audit, { big: true }),
      h('p', { class: 'facts-foot' }, '0 is the lowest risk, 100 the highest.'),
      h(
        'dl',
        {},
        factRow('Questions', summary.total, true),
        factRow('Ask for personal data', summary.personal),
        factRow('Highly sensitive', high),
        factRow('Not needed for this purpose', summary.excess, true),
        factRow('Worth checking', summary.review, true),
        factRow('Notice items missing', applicable.length ? `${missing} of ${applicable.length}` : 'None apply', true),
      ),
    ),
  );
}

function fieldItem(field, number) {
  return h(
    'li',
    { class: `field-item is-${field.status}` },
    h(
      'div',
      { class: 'field-head' },
      h('h4', {}, h('span', { class: 'qnum' }, `${number}. `), field.question.title),
      chip(field.status, STATUS_TEXT[field.status]),
    ),
    field.piiType &&
      h('p', { class: 'field-type' }, [field.label, SENSITIVITY[field.sensitivity]].filter(Boolean).join(', ')),
    h('p', {}, field.reason),
    field.alternative && h('p', { class: 'alt' }, h('strong', {}, 'Ask instead: '), field.alternative),
    refsList(field.refs),
  );
}

const GROUPS = [
  ['excess', 'Not needed for this purpose'],
  ['review', 'Worth checking'],
  ['ok', 'Personal data you do need'],
  ['none', 'Not personal data'],
];

function renderFields(audit) {
  const numbered = audit.fields.map((field, i) => ({ field, number: i + 1 }));
  const blocks = GROUPS.map(([status, title]) => {
    const rows = numbered.filter((r) => r.field.status === status);
    if (!rows.length) return null;
    const list = h('ul', { class: 'field-list' }, rows.map((r) => fieldItem(r.field, r.number)));
    if (status === 'none') {
      return h('details', { class: 'quiet-group' }, h('summary', {}, `${title} (${rows.length})`), list);
    }
    return [h('h3', {}, `${title} (${rows.length})`), list];
  });
  const clean = audit.summary.excess + audit.summary.review === 0;
  fill(
    $('fields'),
    clean &&
      h(
        'p',
        { class: 'all-clear' },
        audit.summary.personal
          ? 'No question stood out as unnecessary for this purpose. The notice still matters, so check the list below.'
          : 'We did not find any question that asks for personal data. If one does, its wording may be outside our rules.',
      ),
    blocks,
  );
}

function renderChecklist(audit) {
  const scope = checklistScope(audit.form.source);
  fill(
    $('checklist'),
    h('h3', {}, 'What your form tells people'),
    (audit.summary.personal > 0 || !scope.blind) && h('p', { class: scope.blind ? 'note' : 'section-lede' }, scope.text),
    h(
      'ul',
      { class: 'checklist' },
      audit.checklist.map((item) => {
        const state = !item.applies ? ['none', 'Does not apply'] : item.present ? ['ok', 'Found'] : ['excess', 'Missing'];
        return h(
          'li',
          {},
          h('div', { class: 'field-head' }, h('h4', {}, item.label), chip(...state)),
          item.applies && !item.present && h('p', {}, item.fix),
          item.applies && refsList(item.refs),
        );
      }),
    ),
    h('p', { class: 'hint timing' }, COMMENCEMENT_NOTE),
  );
}

const CANNOT_SEE = {
  paste: 'Pasted questions do not include a notice, so we cannot see one and every item counts as missing. If your form has a notice, check it by hand or use the form link.',
  csv: 'A CSV file does not include the form\'s notice, so we cannot see one and every item counts as missing. If your form has a notice, check it by hand or use the form link.',
};

/** What the checklist could and could not read, for this kind of input. */
export function checklistScope(source) {
  if (CANNOT_SEE[source]) return { text: CANNOT_SEE[source], blind: true };
  if (source === 'link') {
    return { text: 'We looked in the form title, description and section text. We do not read images or linked documents. If your notice is in one of those, check it by hand.', blind: false };
  }
  return { text: 'We looked in the form title and description.', blind: false };
}

export function renderResults(audit, purposeLabel) {
  renderFacts(audit, purposeLabel);
  renderFields(audit);
  renderChecklist(audit);
}

export function resultsSummary(audit) {
  const { summary } = audit;
  return `Audit finished. Privacy Risk Score ${audit.score} out of 100, ${LEVEL_TEXT[audit.level].toLowerCase()}. ${plural(summary.excess, 'question')} not needed, ${summary.review} to check.`;
}
