/**
 * Pure parser for the FB_PUBLIC_LOAD_DATA_ array embedded in a public Google Form page.
 * The layout is undocumented; these indexes were worked out from live forms.
 *   data[1][0] description      data[1][8] title        data[1][10][6] email collection
 *   data[1][1] items: [id, title, description, type, entries]
 *   entry: [entryId, options, required, [grid row title], ..., [grid: 1 = checkboxes] at 11]
 */
const MARKER = /FB_PUBLIC_LOAD_DATA_\s*=\s*(?=\[)/g;
const MAX_QUESTIONS = 500;
const MAX_OPTIONS = 200;
const MAX_DESCRIPTION = 20000;

const TYPES = {
  0: 'short_text',
  1: 'paragraph',
  2: 'multiple_choice',
  3: 'dropdown',
  4: 'checkboxes',
  5: 'scale',
  7: 'grid',
  9: 'date',
  10: 'time',
  13: 'file_upload',
  18: 'rating',
};
const TEXT_BLOCKS = new Set([6, 8]); // title and description block, section header
const NOT_QUESTIONS = new Set([...TEXT_BLOCKS, 11, 12]); // and image, video

/**
 * @param {string} html
 * @returns {{ title: string, description: string, questions: object[] } | null} null when unreadable
 */
export function parseFormHtml(html) {
  const data = extractLoadData(html);
  const form = Array.isArray(data) ? data[1] : null;
  if (!Array.isArray(form) || !(Array.isArray(form[1]) || form[1] == null)) return null;

  const questions = [];
  // 1 = off, 2 = verified sign-in address, 3 = typed by the respondent.
  if (form[10]?.[6] === 2 || form[10]?.[6] === 3) {
    questions.push({
      id: 'form-email',
      title: 'Email address',
      description: 'Collected through the form settings, not as a separate question.',
      type: 'email',
      required: true,
    });
  }
  for (const item of form[1] || []) {
    if (questions.length >= MAX_QUESTIONS) break;
    const question = toQuestion(item, questions.length);
    if (question) questions.push(question);
  }
  return {
    title: line(form[8], 300) || line(data[3], 300) || 'Untitled form',
    description: fullDescription(form),
    questions,
  };
}

/** Form description plus the text of sections and text blocks, where privacy notices often sit. */
function fullDescription(form) {
  const parts = [block(form[0], 10000)];
  for (const item of form[1] || []) {
    if (Array.isArray(item) && TEXT_BLOCKS.has(item[3])) {
      parts.push([line(item[1], 1000), block(item[2], 10000)].filter(Boolean).join('\n'));
    }
  }
  return parts.filter(Boolean).join('\n\n').slice(0, MAX_DESCRIPTION).trim();
}

/** Find the array and JSON.parse it; nothing is evaluated. */
export function extractLoadData(html) {
  for (const match of String(html).matchAll(MARKER)) {
    const start = match.index + match[0].length;
    const end = arrayEnd(html, start);
    if (end < 0) return null;
    try {
      return JSON.parse(html.slice(start, end));
    } catch {
      // keep looking: the name can also occur inside other text
    }
  }
  return null;
}

/** Index just past the bracket that closes the array at `start`, ignoring brackets in strings. */
function arrayEnd(text, start) {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '[') depth++;
    else if (c === ']' && --depth === 0) return i + 1;
  }
  return -1;
}

function toQuestion(item, index) {
  if (!Array.isArray(item) || NOT_QUESTIONS.has(item[3])) return null;
  const entries = Array.isArray(item[4]) ? item[4].filter(Array.isArray) : [];
  if (!entries.length) return null;

  const type = TYPES[item[3]] || 'other';
  let description = block(item[2], 4000);
  // A grid is one question: rows go in the description, columns are the options.
  if (type === 'grid') {
    const rows = entries.map((e) => line(e[3]?.[0], 300)).filter(Boolean);
    if (rows.length) description = [description, `Rows: ${rows.join('; ')}`].filter(Boolean).join('\n');
  }
  const question = {
    id: `q${item[0] ?? index}`,
    title: line(item[1], 1000) || 'Untitled question',
    type: type === 'grid' && entries[0][11]?.[0] === 1 ? 'checkbox_grid' : type,
    required: entries.some((e) => e[2] === 1),
  };
  if (description) question.description = description;

  const options = (Array.isArray(entries[0][1]) ? entries[0][1] : [])
    .slice(0, MAX_OPTIONS)
    .map((o) => (Array.isArray(o) ? line(o[0], 500) || (o[4] === 1 ? 'Other' : '') : ''))
    .filter(Boolean);
  if (options.length) question.options = options;
  return question;
}

const line = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const block = (v, max) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim().slice(0, max) : '');
