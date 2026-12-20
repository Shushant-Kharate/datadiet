import { buildChecklist } from './checklist.js';
import { detectTypes } from './classify.js';
import { REFS } from './legal.js';
import { PURPOSE_BY_ID, judge } from './purposes.js';
import { scoreAudit } from './score.js';
import { TYPE_BY_ID } from './types.js';

const RANK = { excess: 2, review: 1, ok: 0 };
const isHindi = (text) => (String(text).match(/[\u0900-\u097F]/g) ?? []).length > (String(text).match(/[a-z]/gi) ?? []).length;
const askTitle = (ask, like) => (isHindi(like) ? ask.titleHi : ask.title);

const PARENT_TYPES = new Set(['parentName', 'parentPhone']);

function refsFor(status, typeId, minorsPossible) {
  if (status === 'ok') return [REFS.itemised];
  if (minorsPossible && PARENT_TYPES.has(typeId)) return [REFS.necessary, REFS.child];
  return [REFS.necessary];
}

/**
 * @param {{source?:string,title?:string,description?:string,questions?:object[]}} parsedForm
 * @param {{purposeId?:string, minorsPossible?:boolean}} options
 */
export function auditForm(parsedForm, { purposeId = 'other', minorsPossible = false } = {}) {
  const form = {
    source: parsedForm?.source ?? 'paste',
    title: parsedForm?.title ?? '',
    description: parsedForm?.description ?? '',
    questions: Array.isArray(parsedForm?.questions) ? parsedForm.questions : [],
  };
  const purpose = PURPOSE_BY_ID[purposeId] ?? PURPOSE_BY_ID.other;
  const detected = form.questions.map((q) => detectTypes(q).map((hit) => hit.type));
  const phoneAt = detected.findIndex((types) => types.some((t) => t.id === 'phone'));

  const fields = form.questions.map((question, i) => {
    const types = detected[i].map((type) => {
      let verdict = judge(type, purpose.id, minorsPossible);
      if (type.id === 'whatsapp' && verdict.status !== 'excess' && phoneAt !== -1 && phoneAt !== i) {
        verdict = {
          status: 'excess', ask: null,
          reason: 'You already ask for a phone number. One number is enough; ask people to give one that has WhatsApp.',
        };
      }
      return { piiType: type.id, label: type.label, labelHi: type.labelHi, sensitivity: type.sensitivity, ...verdict };
    });
    if (!types.length) {
      return {
        question, piiType: null, label: 'Not personal data', labelHi: 'व्यक्तिगत डेटा नहीं', sensitivity: 0, status: 'none',
        reason: 'This question does not look like it asks for personal data.', alternative: null, refs: [], types: [],
      };
    }
    // The worst verdict decides how the whole question is shown.
    const main = [...types].sort((a, b) => RANK[b.status] - RANK[a.status] || b.sensitivity - a.sensitivity)[0];
    const others = types.filter((t) => t !== main);
    const reason = others.length ? `${main.label}: ${main.reason} This question also asks for: ${others.map((t) => t.label).join(', ')}.` : main.reason;
    return {
      question,
      piiType: main.piiType,
      label: main.label,
      labelHi: main.labelHi,
      sensitivity: main.sensitivity,
      status: main.status,
      reason,
      alternative: main.ask ? askTitle(main.ask, question.title) : null,
      refs: refsFor(main.status, main.piiType, minorsPossible),
      types,
    };
  });

  const typeIds = [...new Set(fields.flatMap((f) => f.types.map((t) => t.piiType)))];
  const checklist = buildChecklist(form, typeIds, minorsPossible);
  const count = (status) => fields.filter((f) => f.status === status).length;
  return {
    form,
    purposeId: purpose.id,
    minorsPossible: Boolean(minorsPossible),
    ...scoreAudit(fields, checklist),
    fields,
    checklist,
    summary: {
      total: fields.length,
      personal: fields.length - count('none'),
      excess: count('excess'),
      review: count('review'),
    },
  };
}

/**
 * Build the slimmed form.
 * Excess data is removed or swapped for a safer question. "Review" questions
 * stay, but become optional unless a safer question exists.
 */
export function dietForm(audit) {
  const { purposeId, minorsPossible } = audit;
  const changes = [];
  const questions = [];
  const dropped = (t) => t.status === 'excess' || t.ask;
  // Types that survive in the original questions, so a swap does not ask for them twice.
  const present = new Set(audit.fields.flatMap((f) => f.types.filter((t) => !dropped(t)).map((t) => t.piiType)));

  for (const field of audit.fields) {
    const { question, types } = field;
    const base = { questionId: question.id, from: question.title };
    const drop = types.filter(dropped);
    const keep = types.filter((t) => !dropped(t));

    if (!drop.length) {
      if (types.length && types.every((t) => t.status === 'review') && question.required !== false) {
        questions.push({ ...question, required: false });
        changes.push({ ...base, action: 'make-optional', to: question.title, reason: field.reason });
      } else questions.push(question);
      continue;
    }

    if (keep.length) {
      const hindi = isHindi(question.title);
      const title = keep.map((t) => (hindi ? t.labelHi : t.label)).join(', ');
      // Old options and grid rows belonged to the combined question.
      const { options: _options, ...rest } = question;
      questions.push({ ...rest, title, description: '', type: 'short_text', ...(keep.every((t) => t.status === 'review') && { required: false }) });
      changes.push({
        ...base, action: 'replace', to: title,
        reason: `Stop asking for: ${drop.map((t) => t.label).join(', ')}. ${drop[0].reason}`,
      });
      continue;
    }

    const asks = drop.map((t) => t.ask).filter(Boolean);
    const ask = asks.find((a) => !present.has(a.type));
    if (!ask) {
      const covered = asks.length ? ` The slimmed form already asks for: ${TYPE_BY_ID[asks[0].type].label}.` : '';
      changes.push({ ...base, action: 'remove', to: null, reason: field.reason + covered });
      continue;
    }
    present.add(ask.type);
    const hindi = isHindi(question.title);
    const onlyMaybe = judge(TYPE_BY_ID[ask.type], purposeId, minorsPossible).status === 'review';
    const replacement = {
      id: question.id,
      title: askTitle(ask, question.title),
      description: '',
      type: ask.options ? 'multiple_choice' : 'short_text',
    };
    if (ask.required === false || onlyMaybe) replacement.required = false;
    else if (question.required !== undefined) replacement.required = question.required;
    if (ask.options) replacement.options = [...((hindi && ask.optionsHi) || ask.options)];
    questions.push(replacement);
    changes.push({ ...base, action: 'replace', to: replacement.title, reason: field.reason });
  }

  const form = { ...audit.form, questions };
  return { form, audit: auditForm(form, { purposeId, minorsPossible }), changes };
}
