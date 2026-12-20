import { fetchFormHtml, FormError } from './_lib/fetch-form.js';
import { parseFormHtml } from './_lib/parse-form.js';

/**
 * GET /api/form?url=<public Google Form link>
 * Vercel Node function. Neither the URL nor the form content is logged.
 */
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return send(res, 405, { error: 'Only GET is supported.', code: 'bad_url' });
  }
  try {
    const urls = new URL(req.url, 'http://localhost').searchParams.getAll('url');
    if (urls.length !== 1) throw new FormError('bad_url', 'Give one Google Form link.');
    const form = parseFormHtml(await fetchFormHtml(urls[0]));
    if (!form) {
      throw new FormError('parse_failed', 'The page opened, but its questions could not be read. Paste the questions instead.');
    }
    return send(res, 200, { source: 'link', ...form });
  } catch (err) {
    if (err instanceof FormError) return send(res, err.status, { error: err.message, code: err.code });
    return send(res, 502, { error: 'Something went wrong while reading the form.', code: 'upstream' });
  }
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}
