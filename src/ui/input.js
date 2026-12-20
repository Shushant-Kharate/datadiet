import { PURPOSES } from '../engine/index.js';
import { SAMPLES, fetchGoogleForm, parseCsvHeader, parsePaste } from '../input/index.js';
import { $, fill, h, plural } from './dom.js';

const TABS = ['link', 'paste', 'csv'];
const CSV_READ_BYTES = 256 * 1024;

/**
 * Wire up the input card.
 * @param {{ onForm: (form: object) => void, onOptions: () => void }} handlers
 */
export function initInput({ onForm, onOptions }) {
  let active = 'link';
  let csvForm = null;
  let job = 0; // a newer request makes older responses irrelevant

  const purpose = $('purpose');
  for (const p of PURPOSES) purpose.append(h('option', { value: p.id }, p.label));

  function selectTab(name, { focusTab = false, focusField = false } = {}) {
    active = name;
    for (const t of TABS) {
      const tab = $(`tab-${t}`);
      const on = t === name;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      $(`panel-${t}`).hidden = !on;
    }
    clearError();
    if (focusTab) $(`tab-${name}`).focus();
    if (focusField) $(name).focus();
  }

  TABS.forEach((name, i) => {
    const tab = $(`tab-${name}`);
    tab.addEventListener('click', () => selectTab(name));
    tab.addEventListener('keydown', (e) => {
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      selectTab(TABS[(next + TABS.length) % TABS.length], { focusTab: true });
    });
  });

  function clearError() {
    $('input-error').hidden = true;
    fill($('input-error'));
    for (const t of TABS) $(t).removeAttribute('aria-invalid');
  }

  function showError(message, { steerToPaste = false } = {}) {
    $(active).setAttribute('aria-invalid', 'true');
    fill(
      $('input-error'),
      h('p', {}, message),
      steerToPaste && [
        h('p', {}, 'You can still check it: copy the questions from your form and paste them, one per line.'),
        h('button', { type: 'button', class: 'btn', onclick: () => selectTab('paste', { focusField: true }) }, 'Paste questions instead'),
      ],
    );
    $('input-error').hidden = false;
  }

  function setBusy(on) {
    $('run').disabled = on;
    $('audit-form').setAttribute('aria-busy', String(on));
    $('run').textContent = on ? 'Fetching the form' : 'Check this form';
    $('run-state').textContent = on ? 'This usually takes a few seconds.' : '';
  }

  function purposeError(message) {
    $('purpose-error').textContent = message;
    $('purpose-error').hidden = !message;
    if (message) purpose.setAttribute('aria-invalid', 'true');
    else purpose.removeAttribute('aria-invalid');
  }

  async function readCsv() {
    const file = $('csv').files[0];
    csvForm = null;
    $('csv-found').hidden = true;
    clearError();
    if (!file) return;
    if (/\.(xlsx?|ods|numbers)$/i.test(file.name)) {
      showError('That is a spreadsheet file, not a CSV. Save it as CSV first, or paste the column headings.', { steerToPaste: true });
      return;
    }
    try {
      // Only the start of the file is read; the parser keeps the first row.
      const form = parseCsvHeader(await file.slice(0, CSV_READ_BYTES).text());
      if ($('csv').files[0] !== file) return;
      if (!form.questions.length) throw new Error('No column headings found in the first row of that file.');
      csvForm = form;
      $('csv-found').textContent = `${plural(form.questions.length, 'column heading')} found: ${form.questions.map((q) => q.title).join(', ')}`;
      $('csv-found').hidden = false;
    } catch (err) {
      showError(err.message || 'That file could not be read.', { steerToPaste: true });
    }
  }
  $('csv').addEventListener('change', readCsv);

  purpose.addEventListener('change', () => {
    if (purpose.value) purposeError('');
    onOptions();
  });
  $('minors').addEventListener('change', onOptions);

  $('audit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();
    purposeError('');

    const link = $('link').value.trim();
    const paste = $('paste').value;
    if (active === 'link' && !link) {
      showError('Enter the link to your form, or choose Paste questions.');
      $('link').focus();
      return;
    }
    if (active === 'paste' && !paste.trim()) {
      showError('Paste at least one question.');
      $('paste').focus();
      return;
    }
    if (active === 'csv' && !csvForm) {
      showError('Choose a CSV file first.');
      $('csv').focus();
      return;
    }
    if (!purpose.value) {
      purposeError('Choose what the form is for.');
      purpose.focus();
      return;
    }

    const mine = ++job;
    const source = active;
    let form;
    try {
      if (source === 'link') {
        setBusy(true);
        form = await fetchGoogleForm(link);
      } else {
        form = source === 'paste' ? parsePaste(paste) : csvForm;
      }
      if (mine !== job) return;
      if (!form.questions.length) throw new Error('No questions were found there.');
    } catch (err) {
      if (mine !== job) return;
      setBusy(false);
      if (active !== source) selectTab(source);
      showError(err.message || 'That form could not be read.', { steerToPaste: source === 'link' });
      return;
    }
    setBusy(false);
    onForm(form);
  });

  function runSample(sample) {
    job++;
    setBusy(false);
    clearError();
    purposeError('');
    purpose.value = sample.purposeId;
    $('minors').checked = Boolean(sample.minorsPossible);
    onForm(sample.form);
  }

  fill(
    $('samples'),
    SAMPLES.map((s) => h('button', { type: 'button', class: 'btn small', onclick: () => runSample(s) }, s.label)),
  );

  return {
    options: () => ({ purposeId: purpose.value, minorsPossible: $('minors').checked }),
    runDemo() {
      const sample = SAMPLES.find((s) => /fest/i.test(`${s.id} ${s.label}`)) || SAMPLES[0];
      runSample(sample);
    },
  };
}
