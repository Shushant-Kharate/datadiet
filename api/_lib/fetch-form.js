const MAX_URL_LENGTH = 2048;
const MAX_REDIRECTS = 5;
const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 9000;

const STATUS = { bad_url: 400, not_public: 403, not_found: 404, parse_failed: 422, upstream: 502 };

const FORM_PATH = /^\/forms\/(?:u\/\d{1,2}\/)?d\/(e\/)?([A-Za-z0-9_-]{10,200})(?:\/([A-Za-z]*))?\/?$/;
const SHORT_PATH = /^\/([A-Za-z0-9_-]{4,64})\/?$/;

export class FormError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.status = STATUS[code];
  }
}

/**
 * Check a URL against the allowlist and rebuild it from the matched parts only.
 * Query strings are dropped (prefilled links carry answers) and every form action,
 * including /formResponse, becomes /viewform, so a request can never submit a form.
 * @param {string} input
 * @returns {{ href: string, closed: boolean } | null} null when not allowed
 */
export function normaliseFormUrl(input) {
  if (typeof input !== 'string' || input.length > MAX_URL_LENGTH) return null;
  let url;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;

  if (url.hostname === 'docs.google.com') {
    const m = FORM_PATH.exec(url.pathname);
    if (!m) return null;
    return {
      href: `https://docs.google.com/forms/d/${m[1] || ''}${m[2]}/viewform`,
      closed: m[3] === 'closedform',
    };
  }
  if (url.hostname === 'forms.gle') {
    const m = SHORT_PATH.exec(url.pathname);
    return m && { href: `https://forms.gle/${m[1]}`, closed: false };
  }
  return null;
}

/**
 * Fetch the public page of a Google Form, re-validating every redirect.
 * @param {string} input
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number, maxBytes?: number }} [opts]
 * @returns {Promise<string>} HTML
 */
export async function fetchFormHtml(input, { fetchImpl = fetch, timeoutMs = TIMEOUT_MS, maxBytes = MAX_BYTES } = {}) {
  let target = normaliseFormUrl(input);
  if (!target) {
    throw new FormError('bad_url', 'That is not a Google Form link. Use one that starts with https://docs.google.com/forms/ or https://forms.gle/.');
  }
  // One deadline for the whole chain, body included.
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await fetchImpl(target.href, {
        redirect: 'manual',
        signal,
        headers: { Accept: 'text/html', 'Accept-Language': 'en', 'User-Agent': 'Mozilla/5.0 (compatible; DataDiet/1.0)' },
      });
      if (res.status >= 300 && res.status < 400) {
        await discard(res);
        target = nextHop(res.headers.get('location'), target.href);
        continue;
      }
      if (!res.ok) {
        await discard(res);
        throw statusError(res.status);
      }
      if (!/^text\/html\b/i.test(res.headers.get('content-type') || '')) {
        await discard(res);
        throw new FormError('upstream', 'Google did not return a form page.');
      }
      return await readCapped(res, maxBytes);
    }
    throw new FormError('upstream', 'The link redirected too many times.');
  } catch (err) {
    if (err instanceof FormError) throw err;
    if (signal.aborted) throw new FormError('upstream', 'Google took too long to answer. Try again.');
    throw new FormError('upstream', 'Google Forms could not be reached. Try again.');
  }
}

function nextHop(location, from) {
  let url;
  try {
    url = new URL(location || '', from);
  } catch {
    throw new FormError('upstream', 'The link redirected somewhere unexpected.');
  }
  if (url.protocol === 'https:' && url.hostname === 'accounts.google.com') {
    throw new FormError('not_public', 'This form needs a Google sign-in, so it cannot be read. Make it public, or paste the questions instead.');
  }
  const next = location && normaliseFormUrl(url.href);
  if (!next) throw new FormError('upstream', 'The link redirected somewhere that is not a Google Form.');
  if (next.closed) {
    throw new FormError('not_public', 'This form is no longer accepting responses, so its questions are hidden. Paste the questions instead.');
  }
  return next;
}

function statusError(status) {
  if (status === 404 || status === 410) return new FormError('not_found', 'No form was found at that link. Check it and try again.');
  if (status === 401 || status === 403) return new FormError('not_public', 'This form is not public. Make it public, or paste the questions instead.');
  return new FormError('upstream', 'Google Forms returned an error. Try again later.');
}

async function readCapped(res, maxBytes) {
  const tooBig = () => new FormError('upstream', 'That form page is too large to read.');
  if (Number(res.headers.get('content-length')) > maxBytes) {
    await discard(res);
    throw tooBig();
  }
  if (!res.body) return '';
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength; // counted after decompression
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      throw tooBig();
    }
    text += decoder.decode(value, { stream: true });
  }
}

async function discard(res) {
  await res.body?.cancel().catch(() => {});
}
