import { PURPOSES, auditForm, dietForm, generateNotice } from './engine/index.js';
import { initInput } from './ui/input.js';
import { renderResults, resultsSummary } from './ui/results.js';
import { renderDiet, renderDietScores } from './ui/diet.js';
import { initNotice } from './ui/notice.js';
import { initReport, renderPrintReport } from './ui/report.js';
import { $ } from './ui/dom.js';

const state = { form: null, before: null, diet: null, withNotice: null, details: null };

const announce = (message) => {
  $('status').textContent = '';
  // A fresh text change is announced even when the message repeats.
  setTimeout(() => ($('status').textContent = message), 50);
};

const purposeLabel = () => PURPOSES.find((p) => p.id === state.before.purposeId)?.label || 'Other';

/** Rebuild the notice and everything that depends on it. */
function updateNotice() {
  if (!state.diet) return;
  const { diet, before } = state;
  const options = { purposeId: before.purposeId, minorsPossible: before.minorsPossible };
  state.details = { ...noticeUi.read(), minorsPossible: before.minorsPossible };

  const english = generateNotice(diet.audit, state.details, 'en');
  const shown = noticeUi.lang() === 'en' ? english : generateNotice(diet.audit, state.details, noticeUi.lang());
  noticeUi.render(shown, state.details);

  // Only a complete notice earns the "with notice" score.
  state.withNotice = english.missing.length
    ? null
    : auditForm({ ...diet.form, description: `${diet.form.description || ''}\n\n${english.text}`.trim() }, options);

  renderDietScores(state);
  renderPrintReport({ ...state, purposeLabel: purposeLabel() });
}

function runAudit({ moveFocus }) {
  const options = input.options();
  if (!state.form || !options.purposeId) return;
  state.before = auditForm(state.form, options);
  state.diet = dietForm(state.before);

  renderResults(state.before, purposeLabel());
  renderDiet(state, announce);
  updateNotice();

  $('empty').hidden = true;
  $('output').hidden = false;
  $('steps').hidden = false;
  announce(resultsSummary(state.before));
  if (moveFocus) {
    $('results-h').focus({ preventScroll: true });
    $('results').scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}

const input = initInput({
  onForm(form) {
    state.form = form;
    runAudit({ moveFocus: true });
  },
  onOptions() {
    runAudit({ moveFocus: false });
  },
});

const noticeUi = initNotice({ onChange: updateNotice, announce });
initReport({ current: () => state, announce });

if (new URLSearchParams(location.search).get('demo') === '1') {
  noticeUi.fillExample();
  input.runDemo();
}
