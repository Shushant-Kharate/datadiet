import { describe, expect, it } from 'vitest';
import { RETENTION_CAUTION, auditForm, generateNotice, toMarkdownReport } from '../../src/engine/index.js';
import { detectTypes } from '../../src/engine/classify.js';
import { REFS } from '../../src/engine/legal.js';

// Cases from AUDIT_ROUND2.md and close variants. These check fixes; they are not an accuracy measure.
const types = (title) => detectTypes({ id: 'q', title }).map((h) => h.type.id).sort();

describe('other people’s details', () => {
  it.each([
    'Emergency contact person and number', 'Emergency contact person', 'Emergency contact number',
  ])('%s is an emergency contact', (t) => expect(types(t)).toEqual(['emergencyContact']));

  it.each([
    "Principal's Name", 'HOD name', "Guide's name", 'Manager name', 'Contact person', 'Contact person name and number',
    'Faculty coordinator name and number', 'Name and phone number of project guide', 'Name of HOD', 'Email of your mentor',
    'प्रधानाचार्य का नाम', 'संपर्क व्यक्ति',
  ])('%s is another person’s data', (t) => expect(types(t)).toEqual(['otherPerson']));

  it('lists them in the notice and never counts them as the respondent’s phone', () => {
    const form = { title: 'Fest', description: '', questions: ['WhatsApp number', 'Faculty coordinator name and number', "Principal's Name"].map((title, i) => ({ id: String(i), title })) };
    const audit = auditForm(form, { purposeId: 'event' });
    expect(audit.fields.map((f) => f.status)).toEqual(['ok', 'review', 'review']);
    expect(generateNotice(audit, {}, 'en').text.match(/^- Another person/gm)).toHaveLength(2);
  });

  it.each(['Principal amount', 'User guide feedback', 'Event manager software', 'Contact form issues', 'How was the guide?'])('%s is not personal', (t) => expect(types(t)).toEqual([]));
});

describe('false alarms and missed words', () => {
  it.each([
    'Do not enter your Aadhaar number here', 'Please do not share your OTP or password', 'यहाँ आधार नंबर न लिखें',
    'Signature dish of your stall', 'Address of the venue', 'Address of the venue you prefer',
  ])('%s is not personal', (t) => expect(types(t)).toEqual([]));

  it.each([
    ['Do not enter spaces. Phone number', ['phone']],
    ['Aadhaar number (do not share with others)', ['aadhaar']],
    ['Signature', ['signature']],
    ['Address of the student', ['address']],
    ['Kya aap viklang hain?', ['disability']],
    ['Aapki kamai kitni hai?', ['income']],
    ['परिवार की कमाई', ['income']],
  ])('%s is still found', (t, expected) => expect(types(t)).toEqual(expected));
});

describe('rule 8(3)', () => {
  it('is not described as a matter for the State only', () => {
    expect(REFS.minRetention.text).toContain('e-book');
    expect(RETENTION_CAUTION).toContain('at least one year');
    expect(RETENTION_CAUTION).toContain('unclear');
  });

  it('is in the report when the period is under a year or not given', () => {
    const before = auditForm({ title: 'x', questions: [{ id: '1', title: 'Name' }] }, { purposeId: 'event' });
    const report = (retentionDays) => toMarkdownReport({ before, details: { retentionDays } });
    expect(report(30)).toContain(RETENTION_CAUTION);
    expect(report(undefined)).toContain(RETENTION_CAUTION);
    expect(report(365)).not.toContain(RETENTION_CAUTION);
  });
});
