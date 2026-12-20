import { COMMENCEMENT_NOTE, DISCLAIMER, RETENTION_CAUTION } from './legal.js';
import { generateNotice } from './notice.js';
import { PURPOSE_BY_ID } from './purposes.js';

/** Form text is untrusted: neutralise Markdown and HTML, and keep it on one line. */
const esc = (value) =>
  String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/([\\`*_[\]|#])/g, '\\$1');

const LEVEL = { green: 'green (low)', amber: 'amber (medium)', red: 'red (high)' };
const STATUS = { ok: 'Needed', review: 'Check', excess: 'Not needed', none: 'Not personal' };
const ACTION = { remove: 'Remove', replace: 'Replace', 'make-optional': 'Make optional' };

const cites = (refs) => refs.map((r) => r.cite).join('; ');

/**
 * One-page audit report in Markdown.
 * @param {{before:object, diet?:object, details?:object}} input
 */
export function toMarkdownReport({ before, diet = null, details = {} }) {
  const purpose = PURPOSE_BY_ID[before.purposeId] ?? PURPOSE_BY_ID.other;
  const personal = before.fields.filter((f) => f.status !== 'none');
  const out = [
    `# DataDiet privacy audit: ${esc(before.form.title) || 'Untitled form'}`,
    '',
    `**${DISCLAIMER}** This report comes from fixed rules that read the question wording. It can miss things or get them wrong.`,
    '',
    ...(details.orgName ? [`- Organisation: ${esc(details.orgName)}`] : []),
    `- Purpose: ${esc(details.purposeText) || purpose.label}`,
    `- People under 18 may respond: ${before.minorsPossible ? 'yes' : 'no'}`,
    '',
    '## Result',
    '',
    '| | Original form | Slimmed form |',
    '|---|---|---|',
    `| Privacy Risk Score (0 is best) | ${before.score}, ${LEVEL[before.level]} | ${diet ? `${diet.audit.score}, ${LEVEL[diet.audit.level]}` : 'not made'} |`,
    `| Questions asking for personal data | ${before.summary.personal} of ${before.summary.total} | ${diet ? `${diet.audit.summary.personal} of ${diet.audit.summary.total}` : '-'} |`,
    `| Not needed | ${before.summary.excess} | ${diet ? diet.audit.summary.excess : '-'} |`,
    `| To check | ${before.summary.review} | ${diet ? diet.audit.summary.review : '-'} |`,
    '',
    'Both scores use the form’s own title and description, so missing notice details still count until you add a notice to the form.',
    '',
    '## Questions that ask for personal data',
    '',
  ];

  if (personal.length) {
    out.push('| Question | Data | Result | Why | Reference |', '|---|---|---|---|---|');
    for (const f of personal) {
      out.push(`| ${esc(f.question.title)} | ${f.types.map((t) => t.label).join(', ')} | ${STATUS[f.status]} | ${esc(f.reason)} | ${cites(f.refs)} |`);
    }
  } else out.push('None found.');

  if (diet) {
    out.push('', '## Suggested changes', '');
    if (diet.changes.length) {
      out.push('| Question | Change | New question |', '|---|---|---|');
      for (const c of diet.changes) {
        out.push(`| ${esc(c.from)} | ${ACTION[c.action]} | ${c.action === 'replace' ? esc(c.to) : '-'} |`);
      }
    } else out.push('No changes suggested.');
  }

  const applies = before.checklist.filter((i) => i.applies);
  if (applies.length) {
    out.push('', '## Notice checklist (original form)', '', '| Item | Found | What to do | Reference |', '|---|---|---|---|');
    for (const i of applies) out.push(`| ${i.label} | ${i.present ? 'Yes' : 'No'} | ${i.present ? '-' : esc(i.fix)} | ${cites(i.refs)} |`);
  }

  const final = diet?.audit ?? before;
  const en = generateNotice(final, details, 'en');
  const hi = generateNotice(final, details, 'hi');
  // User text has no line breaks, so a fence of four backticks cannot be closed early.
  out.push('', '## Draft notice (English)', '', '````text', en.text, '````', '', '## Draft notice (Hindi)', '', '````text', hi.text, '````');
  if (en.missing.length) out.push('', 'Fill in the parts in [square brackets] before you use the notice.');

  const days = Number(details.retentionDays);
  if (applies.length && !(days >= 365)) out.push('', `**Deletion period:** ${RETENTION_CAUTION}`);

  const refs = new Map();
  for (const r of [...personal.flatMap((f) => f.refs), ...applies.flatMap((i) => i.refs)]) refs.set(r.cite, r.text);
  if (refs.size) {
    out.push('', '## References', '', ...[...refs].map(([cite, text]) => `- **${cite}**: ${text}`), '', COMMENCEMENT_NOTE);
  }
  out.push('', '---', '', `${DISCLAIMER} Made with DataDiet. The form was analysed in your browser.`, '');
  return out.join('\n');
}
