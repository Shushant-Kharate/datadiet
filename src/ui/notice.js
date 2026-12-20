import { RETENTION_CAUTION } from '../engine/index.js';
import { $, copyText, fill, h } from './dom.js';

const EXAMPLE = {
  orgName: 'Example College Cultural Committee',
  retentionDays: '365',
  withdrawContact: 'privacy@example.com',
  grievanceContact: 'Faculty coordinator, grievance@example.com',
};

const DETAIL_NAMES = {
  orgName: 'organisation',
  purposeText: 'purpose',
  retentionDays: 'days until deletion',
  withdrawContact: 'contact for withdrawing consent',
  grievanceContact: 'contact for complaints',
};

export function initNotice({ onChange, announce }) {
  const form = $('details');
  let lang = 'en';
  let text = '';
  $('retention-caution').textContent = RETENTION_CAUTION;

  function read() {
    const value = (name) => form.elements[name].value.trim();
    const raw = value('retentionDays');
    const days = Number(raw);
    const validDays = Number.isInteger(days) && days >= 1 && days <= 3650;
    const badDays = form.elements.retentionDays.validity.badInput || (raw !== '' && !validDays);
    $('d-days-error').textContent = badDays ? 'Enter a whole number from 1 to 3650.' : '';
    $('d-days-error').hidden = !badDays;
    if (badDays) form.elements.retentionDays.setAttribute('aria-invalid', 'true');
    else form.elements.retentionDays.removeAttribute('aria-invalid');
    return {
      orgName: value('orgName'),
      purposeText: value('purposeText'),
      retentionDays: raw && validDays ? days : null,
      withdrawContact: value('withdrawContact'),
      grievanceContact: value('grievanceContact'),
    };
  }

  form.addEventListener('input', () => {
    $('details-example').hidden = true;
    onChange();
  });
  form.addEventListener('submit', (e) => e.preventDefault());

  const langButtons = [...document.querySelectorAll('[data-lang]')];
  for (const button of langButtons) {
    button.addEventListener('click', () => {
      lang = button.dataset.lang;
      for (const b of langButtons) b.setAttribute('aria-pressed', String(b === button));
      onChange();
      announce(lang === 'hi' ? 'Notice shown in Hindi.' : 'Notice shown in English.');
    });
  }

  $('copy-notice').addEventListener('click', () => copyText(text, $('copy-notice'), announce));

  return {
    read,
    lang: () => lang,
    fillExample() {
      for (const [name, value] of Object.entries(EXAMPLE)) form.elements[name].value = value;
      $('details-example').hidden = false;
    },
    render(notice, details) {
      text = notice.text;
      $('notice-text').textContent = notice.text;
      $('notice-text').lang = lang;
      fill(
        $('notice-missing'),
        notice.missing.length
          ? h('p', { class: 'note' }, h('strong', {}, 'Not ready to use yet. '), `Still to fill in: ${notice.missing.map((key) => DETAIL_NAMES[key] || key).join(', ')}.`)
          : null,
      );
      renderHowTo(details);
    },
  };
}

function deletionDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

function renderHowTo({ withdrawContact, retentionDays, minorsPossible }) {
  const step = (title, body) => h('li', {}, h('strong', {}, title), h('span', {}, body));
  fill(
    $('howto'),
    h('h3', {}, 'How to add this to your Google Form'),
    h(
      'ol',
      { class: 'howto' },
      step('Change the questions', 'Open the form editor. Delete, replace or make optional the questions listed under Changes to make.'),
      step('Paste the notice', 'Click the description box under the form title and paste the notice there, in English, Hindi or both. If the form already has a notice, replace it.'),
      step('Ask for consent', 'Add a required checkbox question before the others: "I have read the notice above and agree to this use of my data."'),
      minorsPossible &&
        step('Get parental consent first', 'Contact the parent or guardian, check that they are an adult, and get their consent before a child fills in the form. A tick box alone does not show this.'),
      step(
        'Set up the withdrawal email',
        withdrawContact
          ? `Make sure someone checks ${withdrawContact}. When a request comes in, delete that person's response unless a law requires you to keep it, and reply to confirm.`
          : 'Pick a contact that someone checks and add it above. When a request comes in, delete that person\'s response unless a law requires you to keep it, and reply to confirm.',
      ),
      step(
        'Put the deletion date in a calendar',
        retentionDays
          ? `The notice promises deletion within ${retentionDays} days of the purpose being complete. If that were today, the last date would be ${deletionDate(retentionDays)}. Count from the real end date, and read the caution beside the days field first. Then delete the form responses, any linked sheet and any downloaded copy, unless a law requires you to keep them.`
          : 'Choose the number of days above, after reading the caution there. When the time is up, delete the form responses, any linked sheet and any downloaded copy, unless a law requires you to keep them.',
      ),
      step('Limit who can open the responses', 'Share the response sheet with named people only, not with anyone who has the link.'),
    ),
  );
}
