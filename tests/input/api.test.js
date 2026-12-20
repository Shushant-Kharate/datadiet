import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/form.js';
import { fetchFormHtml, normaliseFormUrl } from '../../api/_lib/fetch-form.js';
import { extractLoadData, parseFormHtml } from '../../api/_lib/parse-form.js';
import { loadData, page } from './fixture.js';

const ID = '1FAIpQLSdemo_demo-demo';
const FORM = `https://docs.google.com/forms/d/e/${ID}/viewform`;
const html = (body = page(), init = {}) => new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8' }, ...init });
const redirect = (location, status = 302) => new Response(null, { status, headers: location ? { location } : {} });
const sequence = (...responses) => vi.fn(async () => responses.shift());

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('parseFormHtml', () => {
  const form = parseFormHtml(page());
  const byTitle = (t) => form.questions.find((q) => q.title === t);

  it('reads title and description, including quotes and brackets', () => {
    expect(form.title).toBe('Demo form [2027]');
    expect(form.description).toBe('Welcome to the "demo" form ]; </b>\nSecond line\n\nAbout you\nSection text\n\nPage two');
  });
  it('skips section headers, page breaks, images and videos', () => {
    expect(form.questions.map((q) => q.title)).toEqual([
      'Full name', 'Gender', 'Rate us', 'Days free', 'Date of birth', 'Resume', 'Stars \u2605 "quoted" \\ back', 'Untitled question',
    ]);
  });
  it('keeps a notice placed in a section or text block, without making it a question', () => {
    const parsed = parseFormHtml(page(loadData({
      items: [
        [1, 'Privacy notice', 'We delete your details after 30 days.\nWrite to us to withdraw consent.', 8],
        [2, 'Name', 'Not part of the form text', 0, [[3, null, 1]]],
        [4, null, 'Complaints: grievance@demo.example', 6],
        [5, null, null, 8],
      ],
    })));
    expect(parsed.description).toBe([
      'Welcome to the "demo" form ]; </b>\nSecond line',
      'Privacy notice\nWe delete your details after 30 days.\nWrite to us to withdraw consent.',
      'Complaints: grievance@demo.example',
    ].join('\n\n'));
    expect(parsed.questions.map((q) => q.title)).toEqual(['Name']);
  });
  it('caps the combined description', () => {
    const items = Array.from({ length: 10 }, (_, i) => [i, 'Section', 'x'.repeat(9000), 8]);
    expect(parseFormHtml(page(loadData({ items }))).description).toHaveLength(20000);
  });
  it('maps type, required and options', () => {
    expect(byTitle('Full name')).toEqual({ id: 'q101', title: 'Full name', type: 'short_text', required: true });
    expect(byTitle('Gender')).toEqual({
      id: 'q103', title: 'Gender', description: 'Pick one', type: 'multiple_choice', required: false, options: ['Female', 'Male', 'Other'],
    });
    expect(byTitle('Date of birth')).toMatchObject({ type: 'date', required: true });
    expect(byTitle('Resume').type).toBe('file_upload');
  });
  it('keeps a grid as one question with its rows', () => {
    expect(byTitle('Rate us')).toEqual({
      id: 'q105', title: 'Rate us', description: 'Be honest\nRows: Food; Venue', type: 'grid', required: true, options: ['Good', 'Bad'],
    });
    expect(byTitle('Days free').type).toBe('checkbox_grid');
  });
  it('adds the email collected through form settings', () => {
    for (const emailSetting of [2, 3]) {
      expect(parseFormHtml(page(loadData({ emailSetting }))).questions[0]).toMatchObject({ title: 'Email address', required: true });
    }
  });
  it('returns null for pages it cannot read, and never evaluates them', () => {
    for (const bad of [
      '', '<html></html>', 'FB_PUBLIC_LOAD_DATA_ = [1,[', 'FB_PUBLIC_LOAD_DATA_ = [globalThis.pwned=1];',
      'FB_PUBLIC_LOAD_DATA_ = [null,"x"];', 'FB_PUBLIC_LOAD_DATA_ = [null,["",{}]];',
    ]) expect(parseFormHtml(bad)).toBeNull();
    expect(globalThis.pwned).toBeUndefined();
  });
  it('passes over an unparseable earlier mention', () => {
    expect(extractLoadData('FB_PUBLIC_LOAD_DATA_ = [oops]; FB_PUBLIC_LOAD_DATA_ = [1]')).toEqual([1]);
  });
});

describe('normaliseFormUrl', () => {
  it.each([
    [`${FORM}?usp=sf_link&entry.1=secret#x`, FORM],
    [`https://docs.google.com:443/forms/u/0/d/e/${ID}/formResponse?entry.1=x&submit=Submit`, FORM],
    [`https://docs.google.com/forms/d/${ID}/edit`, `https://docs.google.com/forms/d/${ID}/viewform`],
    [`https://docs.google.com/forms/d/${ID}`, `https://docs.google.com/forms/d/${ID}/viewform`],
    ['https://forms.gle/AbCd1234?x=1', 'https://forms.gle/AbCd1234'],
  ])('%s', (input, href) => expect(normaliseFormUrl(input).href).toBe(href));

  it.each([
    'http://docs.google.com/forms/d/e/' + ID, 'ftp://forms.gle/AbCd1234', 'file:///etc/passwd', 'javascript:alert(1)', 'nonsense', '',
    `https://user:pw@docs.google.com/forms/d/e/${ID}/viewform`, `https://docs.google.com@evil.example/forms/d/e/${ID}/viewform`,
    `https://docs.google.com:8443/forms/d/e/${ID}/viewform`, `https://docs.google.com.evil.example/forms/d/e/${ID}/viewform`,
    `https://docs.google.com./forms/d/e/${ID}/viewform`, `https://evil.example/docs.google.com/forms/d/e/${ID}`,
    `https://docs.google.com/document/d/${ID}/edit`, `https://docs.google.com/forms/../document/d/${ID}/edit`,
    `https://docs.google.com/forms/d/%2e%2e/${ID}`, `https://docs.google.com/url?q=http://127.0.0.1/forms/d/${ID}`,
    'https://127.0.0.1/forms/d/' + ID, 'https://169.254.169.254/latest/meta-data/', 'https://[::1]/forms/d/' + ID,
    'https://localhost/forms/d/' + ID, 'https://forms.gle/', 'https://forms.gle/a/b/c', 'https://forms.gle/' + 'a'.repeat(3000),
  ])('rejects %s', (input) => expect(normaliseFormUrl(input)).toBeNull());
});

describe('fetchFormHtml', () => {
  const fails = (fetchImpl, code, opts) =>
    expect(fetchFormHtml(FORM, { fetchImpl, ...opts })).rejects.toMatchObject({ code });

  it('never fetches a rejected URL', async () => {
    const fetchImpl = vi.fn();
    await expect(fetchFormHtml('https://169.254.169.254/', { fetchImpl })).rejects.toMatchObject({ code: 'bad_url', status: 400 });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it('follows allowed redirects by hand, cleaning each hop', async () => {
    const fetchImpl = sequence(redirect(`${FORM}?usp=send_form`), redirect(`/forms/d/e/${ID}/viewform?x=1`, 301), html('ok'));
    await expect(fetchFormHtml('https://forms.gle/AbCd1234', { fetchImpl })).resolves.toBe('ok');
    expect(fetchImpl.mock.calls.map((c) => c[0])).toEqual(['https://forms.gle/AbCd1234', FORM, FORM]);
    expect(fetchImpl.mock.calls.every((c) => c[1].redirect === 'manual')).toBe(true);
  });
  it.each([
    'http://169.254.169.254/latest/', 'https://evil.example/', 'http://docs.google.com/forms/d/e/' + ID, '//evil.example/forms/d/' + ID,
    'https://docs.google.com/document/d/' + ID, 'http://accounts.google.com/', 'https://accounts.google.com.evil.example/', null, 'https://[bad',
  ])('stops at a redirect to %s', async (location) => {
    const fetchImpl = sequence(redirect(location));
    await fails(fetchImpl, 'upstream');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
  it('reports sign-in and closed forms as not_public', async () => {
    await fails(sequence(redirect('https://accounts.google.com/v3/signin?continue=x')), 'not_public');
    await fails(sequence(redirect(`https://docs.google.com/forms/d/e/${ID}/closedform`)), 'not_public');
  });
  it('limits redirect loops', async () => {
    const fetchImpl = vi.fn(async () => redirect(FORM));
    await fails(fetchImpl, 'upstream');
    expect(fetchImpl).toHaveBeenCalledTimes(6);
  });
  it.each([[404, 'not_found'], [410, 'not_found'], [401, 'not_public'], [403, 'not_public'], [429, 'upstream'], [500, 'upstream']])(
    'maps status %i to %s', (status, code) => fails(sequence(html('', { status })), code));
  it('rejects other content types and network errors', async () => {
    await fails(sequence(new Response('{}', { headers: { 'content-type': 'application/json' } })), 'upstream');
    await fails(vi.fn(async () => { throw new TypeError('fetch failed'); }), 'upstream');
  });
  it('stops reading at the size cap, with or without Content-Length', async () => {
    let pulled = 0;
    const endless = new ReadableStream({ pull(c) { pulled++; c.enqueue(new Uint8Array(1000)); } });
    await fails(sequence(html(endless)), 'upstream', { maxBytes: 5000 });
    expect(pulled).toBeLessThan(10);
    await fails(sequence(html('x', { headers: { 'content-type': 'text/html', 'content-length': '9999' } })), 'upstream', { maxBytes: 5000 });
  });
  it('times out on a stalled server', async () => {
    const stalled = vi.fn((_, { signal }) => new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason));
    }));
    await expect(fetchFormHtml(FORM, { fetchImpl: stalled, timeoutMs: 20 })).rejects.toThrow(/too long/);
  });
});

describe('GET /api/form', () => {
  async function call(url, method = 'GET') {
    const headers = {};
    const res = { setHeader: (k, v) => { headers[k.toLowerCase()] = v; }, end(b) { this.body = JSON.parse(b); } };
    await handler({ method, url }, res);
    return { status: res.statusCode, body: res.body, headers };
  }
  const path = `/api/form?url=${encodeURIComponent(FORM)}`;

  it('returns the contract shape without caching or logging', async () => {
    const logs = ['log', 'info', 'warn', 'error'].map((m) => vi.spyOn(console, m));
    vi.stubGlobal('fetch', sequence(html()));
    const { status, body, headers } = await call(path);
    expect(status).toBe(200);
    expect(Object.keys(body)).toEqual(['source', 'title', 'description', 'questions']);
    expect(body.source).toBe('link');
    expect(headers['cache-control']).toBe('no-store');
    logs.forEach((l) => expect(l).not.toHaveBeenCalled());
  });
  it('returns an error and a code', async () => {
    vi.stubGlobal('fetch', sequence(html('<html></html>')));
    expect(await call(path)).toMatchObject({ status: 422, body: { code: 'parse_failed', error: expect.any(String) } });
    for (const bad of ['/api/form', '/api/form?url=', `${path}&url=x`, '/api/form?url=http://localhost']) {
      expect(await call(bad)).toMatchObject({ status: 400, body: { code: 'bad_url' }, headers: { 'cache-control': 'no-store' } });
    }
    expect((await call(path, 'POST')).status).toBe(405);
  });
});
