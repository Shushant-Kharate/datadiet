import { describe, expect, it } from 'vitest';
import { classifyQuestion, auditForm } from '../../src/engine/index.js';
import { detectTypes } from '../../src/engine/classify.js';
import { TYPES } from '../../src/engine/types.js';

const types = (title, extra) => detectTypes({ id: 'q', title, ...extra }).map((h) => h.type.id).sort();

describe('dictionary', () => {
  it('has at least 40 types with unique ids', () => {
    expect(TYPES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(TYPES.map((t) => t.id)).size).toBe(TYPES.length);
  });

  it.each(TYPES.flatMap((t) => [[t.label, t.id], [t.labelHi, t.id]]))('label "%s" classifies as %s', (label, id) => {
    expect(types(label)).toEqual([id]);
  });
});

describe('classifyQuestion', () => {
  it('returns the contract shape', () => {
    expect(classifyQuestion({ id: '1', title: 'Aadhaar Number' })).toMatchObject({
      piiType: 'aadhaar', label: 'Aadhaar number', labelHi: 'आधार नंबर', sensitivity: 3, matched: 'aadhaar number',
    });
    expect(classifyQuestion({ id: '1', title: 'T-shirt size' })).toMatchObject({ piiType: null, sensitivity: 0, matched: '' });
  });

  it('reports the most sensitive type of a combined question', () => {
    const r = classifyQuestion({ id: '1', title: 'Name, phone and Aadhaar' });
    expect(r.piiType).toBe('aadhaar');
    expect(r.also).toEqual(['phone', 'name']);
  });

  it('copes with missing and odd input', () => {
    for (const q of [undefined, {}, { title: null }, { title: 42, options: 'x' }, { title: '', description: null, options: [null] }]) {
      expect(classifyQuestion(q).piiType).toBe(null);
    }
  });
});

describe('who the data belongs to', () => {
  it.each([
    "Father's Name and Mobile Number",
    "Enter your father's name & phone no.",
    'Name and mobile number of parent/guardian',
    "Parent's details (name, phone number, email)",
    'Father name / contact no',
    'पिता का नाम और मोबाइल नंबर',
  ])('%s is all parent data', (title) => {
    expect(types(title)).toEqual(['parentName', 'parentPhone']);
  });

  it.each([
    ['Mobile number (parent)', ['parentPhone']],
    ['Contact number of guardian', ['parentPhone']],
    ["Local guardian's phone number", ['parentPhone']],
    ["Emergency contact person's name, relation and phone number", ['emergencyContact']],
    ['Name and number of emergency contact', ['emergencyContact']],
    ['Emergency contact name and mobile number', ['emergencyContact']],
    ['Student name and mobile number', ['name', 'phone']],
  ])('%s', (title, expected) => {
    expect(types(title)).toEqual(expected);
  });
});

describe('options and help text', () => {
  it('uses options when the title is vague', () => {
    expect(types('Select one', { options: ['Male', 'Female', 'Other'] })).toEqual(['gender']);
    expect(types('Choose group', { options: ['A+', 'B+', 'O-'] })).toEqual(['bloodGroup']);
    expect(types('Single or double room', { options: ['Single', 'Double'] })).toEqual([]);
  });

  it('uses help text only for strong IDs on vague questions', () => {
    expect(types('Verification', { description: 'Upload your Aadhaar card' })).toEqual(['aadhaar']);
    expect(types('Verification', { description: 'Do not upload your Aadhaar card' })).toEqual([]);
    expect(types('T-shirt size', { description: 'We will contact you by phone about your name and address' })).toEqual([]);
  });

  it('treats a long answer box as free text unless it is about the work', () => {
    expect(types('Why do you want to join?', { type: 'paragraph' })).toEqual(['freeText']);
    expect(types('Describe your project idea', { type: 'paragraph' })).toEqual([]);
  });
});

describe('grid questions', () => {
  const grid = (title, rows, options, help = '') =>
    types(title, { type: 'grid', description: `${help}${help ? '\n' : ''}Rows: ${rows.join('; ')}`, options });

  it('reads the rows', () => {
    expect(grid('Which documents can you submit?', ['Aadhaar card', 'PAN card', 'Admit card'], ['Yes', 'No'])).toEqual(['aadhaar', 'pan']);
    expect(grid('Team details', ['Name', 'Phone number'], ['Member 1', 'Member 2'], 'Fill all rows')).toEqual(['name', 'phone']);
  });

  it('ignores rating and frequency grids', () => {
    expect(grid('Rate these', ['Email', 'Phone', 'Food'], ['Good', 'Average', 'Poor'])).toEqual([]);
    expect(grid('How often do you use these?', ['WhatsApp', 'Instagram'], ['Daily', 'Weekly', 'Never'])).toEqual([]);
    expect(grid('Rate us', ['Photo', 'Address'], ['1', '2', '3'])).toEqual([]);
  });

  it('does not treat ordinary help text as rows', () => {
    expect(types('Pick a slot', { description: 'Rows are numbered. Name and phone are printed on the pass.' })).toEqual([]);
  });
});

describe('speed on hostile input', () => {
  it('stays fast', () => {
    const parts = ['father ', 'father/', 'पिता ', 'annual monthly ', 'whatsapp ', 'emergency contact and ', 'categories of ', 'sc/', 'college/', 'name and ', 'name of father ', 'account ', 'address home ', '   (', 'mobile mobile '];
    for (const p of parts) {
      const start = performance.now();
      classifyQuestion({ id: 'x', title: p.repeat(2000), description: `Rows: ${p.repeat(2000)}` });
      expect(performance.now() - start, p).toBeLessThan(1500);
    }
    const questions = Array.from({ length: 300 }, (_, i) => ({ id: `${i}`, title: `Father contact number and city ${i}` }));
    const start = performance.now();
    auditForm({ title: 'x', description: 'We collect your data. '.repeat(2000), questions }, { purposeId: 'event' });
    expect(performance.now() - start).toBeLessThan(4000);
  });
});
