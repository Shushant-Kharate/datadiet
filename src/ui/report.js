import { RETENTION_CAUTION, toMarkdownReport } from '../engine/index.js';
import { $, LEVEL_TEXT, STATUS_TEXT, fill, h } from './dom.js';
import { ACTION_TEXT } from './diet.js';
import { checklistScope } from './results.js';

const today = () => new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

export function initReport({ current, announce }) {
  $('print').addEventListener('click', () => window.print());
  $('download').addEventListener('click', () => {
    const { before, diet, details } = current();
    const blob = new Blob([toMarkdownReport({ before, diet, details })], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = h('a', { href: url, download: 'datadiet-report.md' });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce('Report downloaded.');
  });
}

/** Compact one-page version, shown only when printing. */
export function renderPrintReport({ before, diet, withNotice, details, purposeLabel }) {
  const flagged = before.fields.filter((f) => f.status === 'excess' || f.status === 'review');
  const changes = new Map(diet.changes.map((c) => [c.questionId, c]));
  const score = (label, audit) =>
    h('div', {}, h('p', {}, label), h('p', { class: 'p-score' }, `${audit.score} / 100`), h('p', {}, LEVEL_TEXT[audit.level]));

  fill(
    $('print-report'),
    h('h1', {}, 'DataDiet audit report'),
    h('p', {}, h('strong', {}, before.form.title || 'Untitled form'), details.orgName ? `, ${details.orgName}` : ''),
    h('p', {}, `Purpose: ${purposeLabel}. People under 18 may respond: ${before.minorsPossible ? 'yes' : 'no'}. Date: ${today()}.`),
    h(
      'div',
      { class: 'p-scores' },
      score('Form now', before),
      score('After question changes', diet.audit),
      withNotice && score('If the notice is also added', withNotice),
    ),
    h('p', { class: 'p-small' }, `Privacy Risk Score: 0 is the lowest risk, 100 the highest. ${before.summary.total} questions, ${before.summary.personal} ask for personal data, ${before.summary.excess} not needed, ${before.summary.review} to check.`),
    h('h2', {}, 'Flagged questions'),
    flagged.length
      ? h(
          'table',
          {},
          h('thead', {}, h('tr', {}, ['Question', 'Result', 'What to do', 'Reference'].map((t) => h('th', { scope: 'col' }, t)))),
          h(
            'tbody',
            {},
            flagged.map((f) => {
              const change = changes.get(f.question.id);
              const todo = change
                ? change.action === 'replace' && change.to
                  ? `Replace with: ${change.to}`
                  : ACTION_TEXT[change.action]
                : f.alternative || 'Keep only if you can say why you need it';
              return h(
                'tr',
                {},
                h('td', {}, f.question.title),
                h('td', {}, STATUS_TEXT[f.status]),
                h('td', {}, todo),
                h('td', {}, f.refs.map((r) => r.cite).join('; ')),
              );
            }),
          ),
        )
      : h('p', {}, 'None.'),
    h('h2', {}, 'Notice items in the current form'),
    h(
      'ul',
      { class: 'p-checks' },
      before.checklist.filter((c) => c.applies).map((c) => h('li', {}, `${c.label}: `, h('strong', {}, c.present ? 'found' : 'missing'))),
    ),
    before.summary.personal > 0 && h('p', { class: 'p-small' }, checklistScope(before.form.source).text),
    diet.audit.summary.personal > 0 &&
      !(details.retentionDays >= 365) &&
      h('p', { class: 'p-small' }, h('strong', {}, 'Deletion period: '), RETENTION_CAUTION),
    h('p', { class: 'p-small p-foot' }, 'Draft guidance from fixed rules based on the DPDP Act 2023 and DPDP Rules 2025. Not legal advice.'),
  );
}
