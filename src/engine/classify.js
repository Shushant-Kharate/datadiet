import { BENIGN, BENIGN_QUESTIONS, OPTION_HINTS, STRONG_IDS, TYPES, TYPE_BY_ID, assignOwner } from './types.js';

const MAX_TEXT = 500; // question titles are short; this bounds the regex work on hostile input
const BLANK = ' · ';

/** Bring a title to one predictable spelling before matching. */
export function normalise(text) {
  let s = String(text ?? '').slice(0, MAX_TEXT);
  // CSV headers such as "parentPhone"
  if (!/\s/.test(s) && /^[a-z]+[A-Z]/.test(s)) s = s.replace(/([a-z])([A-Z])/g, '$1 $2');
  return s
    .replace(/^\s*(?:q\s?)?\d{1,2}\s*[.):]\s+/i, '') // leading question number
    .normalize('NFKC')
    .normalize('NFD')
    .replace(/[\u093C\u200B-\u200D\uFEFF]/gu, '') // nukta and zero-width characters
    .normalize('NFC')
    .toLowerCase()
    .replace(/\p{L}(?:\.\p{L}){2,}(?![\p{L}\p{M}])\.?/gu, (m) => m.replace(/\./g, '')) // d.o.b. -> dob
    .replace(/['’‘`"“”]/g, '')
    .replace(/(?<=\d)\s*(?:st|nd|rd)(?![\p{L}])/gu, '')
    .replace(/(?<!\p{L})([acsdw])\/([oc])(?!\p{L})/gu, '$1\u0001$2') // keep a/c, s/o together
    .replace(/\//g, ' / ')
    .replace(/\u0001/g, '/')
    .replace(/[-_.–—!*#।[\]{}<>~=]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Find every type mentioned in one normalised string, most specific first. */
function scan(normalised) {
  if (!normalised || BENIGN_QUESTIONS.some((re) => re.test(normalised))) return [];
  let text = assignOwner(normalised);
  for (const re of BENIGN) text = text.replace(re, BLANK);
  const hits = [];
  for (const type of TYPES) {
    for (const re of type.patterns) {
      let matched = null;
      text = text.replace(re, (m) => {
        matched ??= m.trim();
        return BLANK;
      });
      if (matched && !hits.some((h) => h.type === type)) hits.push({ type, matched });
    }
  }
  // "Name of father's company" style leftovers: a free-text hint next to a real field adds nothing.
  return hits.length > 1 ? hits.filter((h) => h.type.id !== 'freeText') : hits;
}

const looksLikeCaste = (options) => {
  const hint = OPTION_HINTS[0];
  return options.some((o) => hint.strong.test(o));
};

function fromOptions(options) {
  for (const hint of OPTION_HINTS) {
    const found = options.filter((o) => hint.re.test(o));
    if (found.length >= hint.min && (!hint.strong || found.some((o) => hint.strong.test(o)))) {
      return { type: TYPE_BY_ID[hint.id], matched: found.slice(0, 3).join(' / ') };
    }
  }
  return null;
}

/** Answer columns that make a grid a rating or frequency table, not a request for data. */
const RATING =
  /^(?:\d+|(?:very |strongly |somewhat |not |un|dis|highly |extremely )*(?:agree|satisfied|good|bad|poor|fair|excellent|average|important|useful|likely|happy|interested|clear|easy|difficult|low|medium|high)|neutral|never|rarely|sometimes|often|always|daily|weekly|monthly|अच्छा|खराब|सहमत|असहमत|कभी नहीं|हमेशा)$/u;

/** Google Forms grids arrive with their rows in the description as "Rows: a; b". */
export function gridRows(question) {
  const match = /(?:^|\n)\s*Rows:\s*(.+)/.exec(String(question?.description ?? '').slice(0, 5000));
  return match ? match[1].split(';').map((r) => r.trim()).filter(Boolean).slice(0, 50) : [];
}

const WORK_PROMPT =
  /(?:project|idea|solution|abstract|problem|tech stack|prototype|approach|innovation|product|event|session|workshop|speaker|experience of|improve)/u;

/**
 * All personal-data types in a question, highest sensitivity first.
 * @returns {Array<{type: object, matched: string}>}
 */
export function detectTypes(question) {
  const title = normalise(question?.title);
  const options = (Array.isArray(question?.options) ? question.options : []).slice(0, 60).map(normalise).filter(Boolean);
  let hits = scan(title);

  // A bare "Category" whose options are Solo/Duo is not caste.
  if (options.length && /^(?:category|श्रेणी)$/u.test(hits.find((h) => h.type.id === 'caste')?.matched ?? '') && !looksLikeCaste(options)) {
    hits = hits.filter((h) => h.type.id !== 'caste');
  }
  const rows = gridRows(question);
  if (rows.length && !options.some((o) => RATING.test(o)) && !BENIGN_QUESTIONS.some((re) => re.test(title))) {
    for (const hit of rows.flatMap((row) => scan(normalise(row)))) {
      if (!hits.some((h) => h.type === hit.type)) hits.push(hit);
    }
  }
  if (!hits.length) {
    const hint = fromOptions(options);
    if (hint) hits = [hint];
  }
  const vague = !hits.length || hits.every((h) => h.type.id === 'governmentId' || h.type.id === 'freeText');
  const help = rows.length ? '' : normalise(question?.description);
  if (vague && help && !/(?:do not|dont|never|not required|no need|without|avoid|instead of)/u.test(help)) {
    const strong = scan(help).filter((h) => STRONG_IDS.has(h.type.id));
    if (strong.length && /(?:upload|enter|attach|provide|share|submit|copy|number|card|give|fill)/u.test(help)) hits = strong;
  }
  if (!hits.length && title && /para|long/i.test(String(question?.type ?? '')) && !WORK_PROMPT.test(title)) {
    hits = [{ type: TYPE_BY_ID.freeText, matched: 'long answer box' }];
  }
  return hits
    .map((h, i) => ({ ...h, i }))
    .sort((a, b) => b.type.sensitivity - a.type.sensitivity || a.i - b.i)
    .map(({ type, matched }) => ({ type, matched }));
}

/**
 * Classify one question. When a question asks for several things, the most
 * sensitive one is reported and the rest are in `also`.
 */
export function classifyQuestion(question) {
  const [first, ...rest] = detectTypes(question);
  if (!first) return { piiType: null, label: 'Not personal data', labelHi: 'व्यक्तिगत डेटा नहीं', sensitivity: 0, matched: '', also: [] };
  const { id, label, labelHi, sensitivity } = first.type;
  return { piiType: id, label, labelHi, sensitivity, matched: first.matched, also: rest.map((r) => r.type.id) };
}

/** Is this type named in a piece of running text (a notice or form description)? */
export function mentionsType(text, type) {
  const s = ` ${normalise(text)} `;
  if (s.includes(normalise(type.label)) || s.includes(normalise(type.labelHi))) return true;
  return scan(normalise(text)).some((h) => h.type === type);
}
