import { afterEach, describe, expect, it, vi } from 'vitest';
import { SAMPLES, fetchGoogleForm, parseCsvHeader, parsePaste } from '../../src/input/index.js';

const titles = (form) => form.questions.map((q) => q.title);
afterEach(() => vi.unstubAllGlobals());

describe('parsePaste', () => {
  it.each([
    ['1. Full name', 'Full name'], ['2) Email', 'Email'], ['(3) Phone', 'Phone'], ['4.Address', 'Address'], ['Q5. Age', 'Age'],
    ['Q6 Gender', 'Gender'], ['Question 7: Caste', 'Caste'], ['8 - Religion', 'Religion'], ['a) Height', 'Height'], ['iv) Weight', 'Weight'],
    ['\u2022 Photo', 'Photo'], ['- 9. Income', 'Income'], ['* PAN', 'PAN'], ['[ ] Consent', 'Consent'],
    ['\u0967. \u0928\u093e\u092e', '\u0928\u093e\u092e'],
    ['10th marks', '10th marks'], ['12-18 age group?', '12-18 age group?'], ['2.5 km run?', '2.5 km run?'], ['A good time to call', 'A good time to call'],
    ['Quick question', 'Quick question'], ['I agree', 'I agree'], ['E-mail', 'E-mail'],
  ])('%s', (input, title) => expect(titles(parsePaste(input))).toEqual([title]));

  it('reads required marks and ignores blank lines', () => {
    expect(parsePaste('\uFEFF1. Name *\r\n\r\n2. City\n3. Phone (required)\n---').questions).toEqual([
      { id: 'p1', title: 'Name', required: true },
      { id: 'p2', title: 'City', required: false },
      { id: 'p3', title: 'Phone', required: true },
    ]);
  });
  it('leaves required unset when nothing is marked', () => {
    expect(parsePaste('Name').questions).toEqual([{ id: 'p1', title: 'Name' }]);
  });
  it('cleans text copied from a Google Form page', () => {
    expect(parsePaste('* Indicates required question\nEmail\n*\nYour answer\nCity\nYour answer\nSubmit\nClear form').questions).toEqual([
      { id: 'p1', title: 'Email', required: true }, { id: 'p2', title: 'City', required: false },
    ]);
  });
  it('handles empty input', () => {
    expect(parsePaste('  \n')).toEqual({ source: 'paste', title: '', description: '', questions: [] });
    expect(parsePaste(undefined).questions).toEqual([]);
  });
});

describe('parseCsvHeader', () => {
  it('reads quoted headers and drops every response row', () => {
    const form = parseCsvHeader('\uFEFFTimestamp,"Name, as on ID","Address\r\nwith PIN","Say ""hi""",,Email\r\n1/1/27,Asha,"Pune",x,,asha@mail.example\r\n');
    expect(titles(form)).toEqual(['Name, as on ID', 'Address with PIN', 'Say "hi"', 'Email']);
    expect(JSON.stringify(form)).not.toMatch(/asha|Pune/i);
    expect(form.source).toBe('csv');
  });
  it('detects tabs and semicolons, and skips leading blank lines', () => {
    expect(titles(parseCsvHeader('Name, full\tCity\nA\tB'))).toEqual(['Name, full', 'City']);
    expect(titles(parseCsvHeader('Name;City\rA;B'))).toEqual(['Name', 'City']);
    expect(titles(parseCsvHeader('\n\nOnly column\nsecret'))).toEqual(['Only column']);
    expect(titles(parseCsvHeader('\n\tName\tCity\nsecret'))).toEqual(['Name', 'City']);
  });
  it('does not let an unclosed quote pull in responses', () => {
    expect(titles(parseCsvHeader('Name,"City\nAsha,Pune\n'))).toEqual(['Name', 'City']);
  });
  it('refuses a first row that holds answers', () => {
    expect(() => parseCsvHeader('Asha,asha@mail.example\n')).toThrow(/answers/);
    expect(() => parseCsvHeader('Asha,+91 98765 43210\n')).toThrow(/answers/);
  });
  it('handles empty input', () => expect(parseCsvHeader('').questions).toEqual([]));
});

describe('fetchGoogleForm', () => {
  const reply = (body, status = 200) => vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status })));

  it('calls our API without the query string', async () => {
    reply(JSON.stringify({ source: 'link', title: 'T', description: '', questions: [] }));
    await expect(fetchGoogleForm(' docs.google.com/forms/d/e/abc/viewform?entry.1=secret ')).resolves.toEqual({ source: 'link', title: 'T', description: '', questions: [] });
    expect(fetch.mock.calls[0][0]).toBe(`/api/form?url=${encodeURIComponent('https://docs.google.com/forms/d/e/abc/viewform')}`);
  });
  it('gives readable errors', async () => {
    reply(JSON.stringify({ error: 'Not public.', code: 'not_public' }), 403);
    await expect(fetchGoogleForm('https://forms.gle/abcd')).rejects.toThrow('Not public.');
    reply('<html>');
    await expect(fetchGoogleForm('https://forms.gle/abcd')).rejects.toThrow(/could not be fetched/);
  });
  it('rejects other links without a request', async () => {
    reply('{}');
    for (const bad of ['https://evil.example/forms/', 'javascript:alert(1)', '']) {
      await expect(fetchGoogleForm(bad)).rejects.toThrow(/not a Google Form/);
    }
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('SAMPLES', () => {
  it('are valid forms', () => {
    expect(SAMPLES.length).toBeGreaterThanOrEqual(3);
    for (const { id, label, purposeId, form } of SAMPLES) {
      expect(id && label && purposeId && form.title && form.description).toBeTruthy();
      expect(form.source).toBe('sample');
      expect(new Set(form.questions.map((q) => q.id)).size).toBe(form.questions.length);
    }
    expect(SAMPLES[0].form.questions).toHaveLength(14);
    expect(SAMPLES.map((s) => [s.id, s.minorsPossible])).toEqual([['college-fest', false], ['coaching-enquiry', true], ['hackathon', false]]);
  });
});
