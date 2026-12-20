import { describe, expect, it } from 'vitest';
import { PURPOSES, auditForm, dietForm, generateNotice, toMarkdownReport } from '../../src/engine/index.js';
import { REFS } from '../../src/engine/legal.js';
import { NOTICE_WEIGHTS } from '../../src/engine/checklist.js';
import { TYPES, TYPE_BY_ID } from '../../src/engine/types.js';
import { SAMPLES } from '../../src/input/index.js';

const form = (titles, extra = {}) => ({
  source: 'paste', title: 'Test fest', description: '',
  questions: titles.map((t, i) => ({ id: `q${i}`, required: true, ...(typeof t === 'string' ? { title: t } : t) })),
  ...extra,
});
const audit = (titles, purposeId = 'event', extra = {}, minorsPossible = false) => auditForm(form(titles, extra), { purposeId, minorsPossible });
const DETAILS = {
  orgName: 'Open Loop Club', purposeText: 'To run the fest.', retentionDays: 30,
  withdrawContact: 'privacy@example.org', grievanceContact: 'Asha, grievance@example.org',
};
const FEST = ['Full Name', 'Email ID', 'WhatsApp Number', 'College Name', 'Date of Birth', 'Gender', 'Aadhaar Number',
  'Permanent Address with PIN code', "Father's Name and Mobile Number",
  { title: 'Category', options: ['General', 'OBC', 'SC', 'ST', 'EWS'] }, { title: 'Blood Group', required: false }, 'T-shirt size'];

describe('purposes', () => {
  it('matches the contract ids', () => {
    expect(PURPOSES.map((p) => p.id)).toEqual(['event', 'hackathon', 'scholarship', 'internship', 'admission', 'survey', 'shop', 'volunteer', 'other']);
    for (const p of PURPOSES) expect(p.label && p.labelHi).toBeTruthy();
  });

  it('is fair to legitimate fields', () => {
    const status = (title, purpose) => audit([title], purpose).fields[0].status;
    expect(status('Phone number', 'event')).toBe('ok');
    expect(status('Email', 'event')).toBe('ok');
    expect(status('Aadhaar number', 'event')).toBe('excess');
    expect(status('Family income', 'scholarship')).toBe('ok');
    expect(status('Family income', 'event')).toBe('excess');
    expect(status('Caste', 'scholarship')).toBe('review');
    expect(status('Date of birth', 'admission')).toBe('ok');
    expect(status('Resume', 'internship')).toBe('ok');
    expect(status('Name', 'survey')).toBe('review');
    expect(status('Home address', 'shop')).toBe('review');
    expect(status('OTP', 'other')).toBe('excess');
  });

  it('softens parent fields to review when children may respond', () => {
    const f = audit(["Father's phone number"], 'event', {}, true).fields[0];
    expect(f.status).toBe('review');
    expect(f.refs).toContain(REFS.child);
    expect(audit(["Father's phone number"]).fields[0].status).toBe('excess');
  });
});

describe('WhatsApp and phone', () => {
  it('flags WhatsApp only when the respondent’s own phone is also asked for', () => {
    expect(audit(['WhatsApp number', 'Mobile number']).fields[0].status).toBe('excess');
    for (const other of ["Father's Name and Mobile Number", 'Mobile number of guardian', 'Emergency contact name and phone number']) {
      expect(audit(['WhatsApp number', other]).fields[0].status, other).toBe('ok');
    }
  });

  it('keeps WhatsApp and drops the father question in the fest form', () => {
    const diet = dietForm(audit(FEST));
    const titles = diet.form.questions.map((q) => q.title);
    expect(titles).toContain('WhatsApp Number');
    expect(titles).not.toContain('Phone number');
    expect(diet.changes.find((c) => c.from.startsWith('Father')).action).toBe('remove');
  });
});

describe('score', () => {
  it('is 0 and green without personal data', () => {
    const a = audit(['T-shirt size', 'Team name']);
    expect(a).toMatchObject({ score: 0, level: 'green', summary: { total: 2, personal: 0, excess: 0, review: 0 } });
    expect(a.checklist.every((i) => !i.applies)).toBe(true);
  });

  it('follows the documented formula', () => {
    expect(audit(['Name', 'Email']).score).toBe(30); // notice only
    expect(audit(['Name', 'Aadhaar number']).score).toBe(60); // 30 + 30
    expect(audit(['Name', { title: 'Aadhaar number', required: false }]).score).toBe(45); // halved
    expect(audit(['Name', 'Date of birth']).score).toBe(42); // 12 + 30
    expect(audit(['Aadhaar', 'PAN card', 'Religion', 'Caste']).score).toBe(100); // capped at 70 + 30
    expect(Object.values(NOTICE_WEIGHTS).reduce((a, b) => a + b)).toBe(30);
  });

  it('treats undefined "required" like a required question', () => {
    const a = audit([{ title: 'Gender', required: undefined }]);
    expect(a.score).toBe(audit(['Gender']).score);
    expect(dietForm(a).form.questions[0].required).toBe(false);
    const swapped = dietForm(audit([{ title: 'Date of birth', required: undefined }])).form.questions[0];
    expect(swapped.title).toBe('Are you 18 or older?');
    expect('required' in swapped).toBe(false);
    expect(generateNotice(a, DETAILS, 'en').text).not.toContain('(optional)');
  });

  it('gives a typical over-collecting fest form a red score, and a much lower one after the diet', () => {
    const before = audit(FEST);
    const { audit: after } = dietForm(before);
    expect(before.level).toBe('red');
    expect(after.score).toBeLessThanOrEqual(35);
    expect(after.summary.excess).toBe(0);
    expect(after.summary.personal).toBeLessThan(before.summary.personal);
  });

  it('says the blood group advice once', () => {
    expect(audit(['Blood group']).fields[0].reason.match(/hospital/gi)).toHaveLength(1);
  });
});

describe('dietForm', () => {
  const every = [...TYPES.map((t) => t.label), ...TYPES.map((t) => t.labelHi)];
  for (const { id } of PURPOSES) {
    for (const minors of [false, true]) {
      it(`${id}, minors ${minors}: no excess left, never worse, stable on a second run`, () => {
        for (const titles of [...every.map((t) => [t]), TYPES.map((t) => t.label), TYPES.map((t) => `Name, ${t.label}`)]) {
          const before = audit(titles, id, {}, minors);
          const diet = dietForm(before);
          expect(diet.audit.summary.excess, titles.join()).toBe(0);
          expect(diet.audit.score, titles.join()).toBeLessThanOrEqual(before.score);
          expect(dietForm(diet.audit).changes, titles.join()).toEqual([]);
          for (const c of diet.changes) {
            expect(['remove', 'replace', 'make-optional']).toContain(c.action);
            expect(c.to === null).toBe(c.action === 'remove');
            expect(c.reason).toBeTruthy();
          }
        }
      });
    }
  }

  it('does not change the input', () => {
    const input = form(FEST);
    const copy = structuredClone(input);
    dietForm(auditForm(input, { purposeId: 'event' }));
    expect(input).toEqual(copy);
  });

  it('does not ask twice for the same replacement', () => {
    const titles = dietForm(audit(['Aadhaar', 'PAN card', 'College ID number'])).form.questions.map((q) => q.title);
    expect(titles).toEqual(['College ID number']);
    expect(dietForm(audit(['Aadhaar', 'PAN card'])).form.questions).toHaveLength(1);
  });

  it('keeps the needed part of a combined question', () => {
    const diet = dietForm(audit(['Name, phone and Aadhaar number']));
    expect(diet.form.questions[0].title).toBe('Phone number, Name');
    expect(diet.changes[0].reason).toContain('Aadhaar');
  });

  it('drops the old rows and columns when it rewrites a grid', () => {
    const diet = dietForm(audit([{ title: 'Details', description: 'Rows: Name; Aadhaar number', options: ['Member 1', 'Member 2'] }]));
    expect(diet.form.questions[0]).toMatchObject({ title: 'Name', description: '' });
    expect(diet.form.questions[0].options).toBeUndefined();
  });

  it('answers a Hindi question in Hindi', () => {
    expect(dietForm(audit(['आधार कार्ड नंबर'])).form.questions[0].title).toBe('छात्र या कॉलेज आईडी नंबर');
  });
});

describe('checklist', () => {
  const present = (description, minors = true, titles = ['Name', 'Email']) =>
    audit(titles, 'event', { description }, minors).checklist.filter((i) => i.present).map((i) => i.id);

  it('finds nothing in an ordinary event description', () => {
    expect(present('Register for our annual fest at the main campus. Fill in all details correctly. Parents are welcome. For queries call Ravi.')).toEqual([]);
  });

  it('finds each element in plain words', () => {
    expect(present('We collect your name and email only to send event updates.')).toEqual(['purpose', 'itemised']);
    expect(present('We delete these details 30 days after the event.')).toEqual(['retention']);
    expect(present('To withdraw your consent, write to a@b.example.')).toEqual(['withdrawal']);
    expect(present('For a complaint about your data, contact our grievance officer at a@b.example.')).toEqual(['grievance']);
    expect(present('Students under 18 need a parent’s consent before filling this form.')).toEqual(['parental']);
  });

  it('is not itemised when a type is left out, and names it', () => {
    const item = audit(['Name', 'Aadhaar number'], 'event', { description: 'We collect your name for entry.' }).checklist.find((i) => i.id === 'itemised');
    expect(item.present).toBe(false);
    expect(item.fix).toContain('Aadhaar');
  });

  it('applies the parental item only when children may respond', () => {
    expect(audit(['Name']).checklist.find((i) => i.id === 'parental').applies).toBe(false);
  });
});

describe('built-in samples', () => {
  const run = (id) => {
    const s = SAMPLES.find((x) => x.id === id);
    return auditForm(s.form, { purposeId: s.purposeId, minorsPossible: false });
  };

  it('fest sample keeps the respondent’s WhatsApp number', () => {
    const diet = dietForm(run('college-fest'));
    expect(diet.form.questions.map((q) => q.title)).toContain('WhatsApp Number');
    expect(diet.form.questions.map((q) => q.title)).not.toContain('Phone number');
    expect(diet.changes.find((c) => c.from === "Father's Name and Mobile Number").action).toBe('remove');
  });

  it('careful hackathon sample is clean', () => {
    const a = run('hackathon');
    expect(a.score).toBe(0);
    expect(a.summary.personal).toBe(3);
  });
});

describe('generateNotice', () => {
  for (const lang of ['en', 'hi']) {
    for (const { id } of PURPOSES) {
      it(`${lang}, ${id}: lists exactly the remaining fields and satisfies the checklist`, () => {
        for (const minors of [false, true]) {
          const { audit: after } = dietForm(audit(FEST, id, {}, minors));
          const { text, missing } = generateNotice(after, DETAILS, lang);
          expect(missing).toEqual([]);
          const bullets = text.split('\n').filter((l) => l.startsWith('- '));
          const expected = after.fields.filter((f) => f.status !== 'none');
          expect(bullets).toHaveLength(expected.length);
          expected.forEach((f, i) => {
            for (const t of f.types) expect(bullets[i]).toContain(lang === 'hi' ? TYPE_BY_ID[t.piiType].labelHi : t.label);
          });
          const withNotice = auditForm({ ...after.form, description: text }, { purposeId: id, minorsPossible: minors });
          expect(withNotice.checklist.filter((c) => c.applies && !c.present).map((c) => c.id)).toEqual([]);
          expect(withNotice.score).toBeLessThan(after.score);
        }
      });
    }
  }

  it('reports missing details by key, and placeholders do not count as present', () => {
    for (const lang of ['en', 'hi']) {
      const a = audit(['Name'], 'other', {}, true);
      const { text, missing } = generateNotice(a, { retentionDays: -3 }, lang);
      expect(missing.sort()).toEqual(['grievanceContact', 'orgName', 'purposeText', 'retentionDays', 'withdrawContact']);
      const found = audit(['Name'], 'other', { description: text }, true).checklist.filter((c) => c.present).map((c) => c.id);
      expect(found).toEqual(['itemised', 'parental']);
      const noPurpose = generateNotice(a, { ...DETAILS, purposeText: '' }, lang).text;
      expect(audit(['Name'], 'other', { description: noPurpose }, true).checklist.find((c) => c.id === 'purpose').present).toBe(false);
    }
  });

  it('says so when there is no personal data', () => {
    expect(generateNotice(audit(['T-shirt size']), DETAILS, 'en').text).toContain('no question');
  });

  it('keeps form text from breaking the notice', () => {
    const a = audit(['Name [as per\nID]'], 'event', { title: '[2027] Fest' });
    const { text } = generateNotice(a, DETAILS, 'en');
    expect(text).not.toContain('[');
    expect(text).toContain('Name (as per ID)');
  });
});

describe('toMarkdownReport', () => {
  const before = audit([...FEST, 'Phone | <img src=x onerror=alert(1)> `x`']);
  const report = toMarkdownReport({ before, diet: dietForm(before), details: DETAILS });

  it('has the disclaimer, both scores, both notices and references', () => {
    expect(report).toMatch(/draft guidance, not legal advice/i);
    expect(report).toContain(`${before.score}, red`);
    expect(report).toContain('## Draft notice (Hindi)');
    expect(report).toContain('s. 6(1)');
    expect(report).toContain('13 May 2027');
  });

  it('escapes form text outside code blocks', () => {
    const outside = report.replace(/````text[\s\S]*?````/g, '');
    expect(outside).not.toContain('<img');
    expect(outside).toContain('Phone \\| &lt;img');
  });

  it('works without a diet or details', () => {
    expect(toMarkdownReport({ before: audit([]) })).toContain('None found.');
  });
});
