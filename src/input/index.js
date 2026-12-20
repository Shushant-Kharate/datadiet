import { SAMPLES } from './samples.js';

export { SAMPLES };

/** @typedef {{ id: string, title: string, description?: string, type?: string, required?: boolean, options?: string[] }} Question */
/** @typedef {{ source: 'link'|'paste'|'csv'|'sample', title: string, description: string, questions: Question[] }} ParsedForm */

const MAX_QUESTIONS = 500;
const MAX_TITLE = 1000;

// "1." "1)" "(1)" "1 -" "Q1" "Question 1:" "a)" "(iv)", but not "10th marks", "2.5 km run" or "12-18 age group".
const NUMBERING = [
  /^\(\s*(?:\p{Nd}{1,3}|[a-z]|[ivx]{1,5})\s*\)\s*/iu,
  /^\p{Nd}{1,3}\s*[.):\]](?!\p{Nd})\s*/u,
  /^\p{Nd}{1,3}\s+[\-\u2013\u2014]\s+(?!\p{Nd})/u,
  /^(?:question|ques|q)\s*[.\-]?\s*\p{Nd}{1,3}(?:\s*[.):\-\u2013]\s*|\s+)/iu,
  /^(?:[a-z]|[ivx]{1,5})\)\s*/iu,
];
const BULLET = /^(?:[\u2022\u2023\u25E6\u25AA\u25AB\u25CF\u25CB\u25A0\u25A1\u2610\u2611\u00B7\u2043]\s*|[-*+\u2013\u2014]\s+|\[[ x]?\]\s*)/i;
const REQUIRED = /\s*(?:[*\uFF0A\u2217]+|\((?:required|mandatory)\s*\*?\))\s*$/i;
// Interface text that comes along when a whole Google Form page is copied.
const FORM_CHROME = /^(?:your answer|\*\s*(?:indicates required question|required)|required|clear (?:form|selection)|submit|choose|never submit passwords through google forms\.?)$/i;

/**
 * One question per line.
 * @param {string} text
 * @returns {ParsedForm}
 */
export function parsePaste(text) {
  const rows = [];
  for (const raw of String(text ?? '').split(/\r\n|[\n\r\u2028\u2029]/)) {
    let title = clean(raw);
    if (!title || FORM_CHROME.test(title)) continue;
    // Google Forms puts the required star on its own line when copied.
    if (/^[*\uFF0A\u2217]+$/.test(title)) {
      if (rows.length) rows.at(-1).required = true;
      continue;
    }
    title = stripMarkers(title);
    const required = REQUIRED.test(title);
    title = title.replace(REQUIRED, '').slice(0, MAX_TITLE);
    if (!/[\p{L}\p{N}]/u.test(title)) continue;
    if (rows.length < MAX_QUESTIONS) rows.push({ title, required });
  }
  // Without a single star there is no telling which are required, so leave it unset.
  const known = rows.some((r) => r.required);
  const questions = rows.map(({ title, required }, i) => ({
    id: `p${i + 1}`,
    title,
    ...(known && { required }),
  }));
  return { source: 'paste', title: '', description: '', questions };
}

/** Strip stacked list markers such as "- 1) ". */
function stripMarkers(text) {
  let out = text;
  for (let i = 0; i < 3; i++) {
    const marker = [BULLET, ...NUMBERING].find((re) => re.test(out));
    const rest = marker && out.replace(marker, '');
    if (!rest) break;
    out = rest;
  }
  return out;
}

/**
 * Read the header row of a CSV or TSV export. Response rows are never parsed or kept.
 * @param {string} text
 * @returns {ParsedForm}
 */
export function parseCsvHeader(text) {
  const cells = headerCells(String(text ?? '').replace(/^\s+/, (s) => (s.includes('\t') ? s.slice(s.lastIndexOf('\n') + 1) : '')));
  if (cells.some(looksLikeResponse)) {
    throw new Error("The first row looks like someone's answers, not column headings. Add a heading row and try again.");
  }
  // Google Sheets adds Timestamp itself; nobody is asked for it.
  if (/^timestamp$/i.test(cells[0])) cells.shift();
  const questions = cells
    .filter(Boolean)
    .slice(0, MAX_QUESTIONS)
    .map((title, i) => ({ id: `c${i + 1}`, title: title.slice(0, MAX_TITLE) }));
  return { source: 'csv', title: '', description: '', questions };
}

function headerCells(text) {
  let row = scanRow(text);
  // An unclosed quote would swallow response rows into a heading: fall back to the first line.
  if (!row.closed) row = scanRow(text.split(/[\r\n]/, 1)[0].replaceAll('"', ''));
  const { ',': commas, ';': semicolons, '\t': tabs } = row.separators;
  const delimiter = tabs ? '\t' : semicolons > commas ? ';' : ',';
  return splitRow(row.raw, delimiter).map(clean);
}

/** Find the end of the first record, counting separators outside quotes. */
function scanRow(text) {
  const separators = { ',': 0, '\t': 0, ';': 0 };
  let quoted = false;
  let cellStart = true;
  let i = 0;
  for (; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') i++;
        else quoted = false;
      }
      continue;
    }
    if (c === '\n' || c === '\r') break;
    if (c === '"' && cellStart) quoted = true;
    if (c in separators) separators[c]++;
    cellStart = c in separators || (cellStart && c === ' ');
  }
  return { raw: text.slice(0, i), separators, closed: !quoted };
}

function splitRow(raw, delimiter) {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (raw[i + 1] === '"') cell += raw[++i];
      else quoted = false;
    } else if (c === '"' && !cell.trim()) {
      quoted = true;
    } else if (c === delimiter) {
      cells.push(cell);
      cell = '';
    } else cell += c;
  }
  cells.push(cell);
  return cells;
}

/** A cell that is nothing but an email address or a phone/ID number is data, not a heading. */
const looksLikeResponse = (cell) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cell) || /^\+?\d(?:[\s-]?\d){9,}$/.test(cell);

const clean = (s) => s.replace(/[\u200B\u2060\uFEFF]/g, '').replace(/\s+/g, ' ').trim();

const FALLBACK = 'The form could not be fetched. Check your connection, or paste the questions instead.';

/**
 * Fetch a public Google Form through our own /api/form.
 * @param {string} url
 * @returns {Promise<ParsedForm>}
 */
export async function fetchGoogleForm(url) {
  const link = tidyLink(url);
  let res;
  let body;
  try {
    res = await fetch(`/api/form?url=${encodeURIComponent(link)}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    });
    body = await res.json();
  } catch {
    throw new Error(FALLBACK);
  }
  if (!res.ok) throw new Error(typeof body?.error === 'string' ? body.error : FALLBACK);
  if (!Array.isArray(body?.questions)) throw new Error(FALLBACK);
  return { source: 'link', title: body.title || '', description: body.description || '', questions: body.questions };
}

/** Accept links without a scheme and drop the query, which can hold prefilled answers. */
function tidyLink(input) {
  const text = String(input ?? '').trim().replace(/^http:/i, 'https:');
  let url = null;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    // reported below
  }
  const ok = url?.protocol === 'https:'
    && (url.host === 'forms.gle' || (url.host === 'docs.google.com' && url.pathname.startsWith('/forms/')));
  if (!ok) throw new Error('That is not a Google Form link. Use one that starts with https://docs.google.com/forms/ or https://forms.gle/.');
  return url.origin + url.pathname;
}
