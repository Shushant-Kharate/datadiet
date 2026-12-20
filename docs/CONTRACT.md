# DataDiet module contract

Stack: Vite 5+ + vanilla JS (ES modules, JSDoc types), Vitest. One Vercel function. No database, no analytics, no LLM, no third-party requests from the page (system fonts or self-hosted only).

## Ownership (touch only your own files)
- Engine builder: `package.json`, `vite.config.js`, `.gitignore`, `src/engine/**`, `tests/engine/**`
- API builder: `api/**`, `src/input/**`, `tests/input/**`, `vercel.json`
- Frontend builder: `index.html`, `src/ui/**`, `src/main.js`, `src/styles.css`, `public/**`
- Lead: git commits, README, `docs/**`. Builders do not run git.

## Data shapes
```js
// Question: the only input the engine needs
{ id: string, title: string, description?: string, type?: string, required?: boolean, options?: string[] }
// ParsedForm
{ source: 'link'|'paste'|'csv'|'sample', title: string, description: string, questions: Question[] }
```

## src/engine/index.js
```js
export const PURPOSES   // [{ id, label, labelHi }]
// ids: event, hackathon, scholarship, internship, admission, survey, shop, volunteer, other
export function classifyQuestion(question) // -> { piiType: string|null, label, labelHi, sensitivity: 0|1|2|3, matched: string }
export function auditForm(parsedForm, { purposeId, minorsPossible }) // -> AuditResult
export function dietForm(auditResult) // -> { form: ParsedForm, audit: AuditResult, changes: [{ questionId, action:'remove'|'replace'|'make-optional', from, to|null, reason }] }
export function generateNotice(auditResult, details, lang) // lang 'en'|'hi' -> { text: string, missing: string[] }
// details: { orgName, purposeText, retentionDays, withdrawContact, grievanceContact, minorsPossible }
export function toMarkdownReport({ before, diet, details }) // -> string
```
AuditResult:
```js
{
  form: ParsedForm, purposeId, minorsPossible,
  score: number,            // Privacy Risk Score 0 (good) .. 100 (bad)
  level: 'green'|'amber'|'red',
  fields: [{ question, piiType, label, sensitivity,
             status: 'ok'|'review'|'excess'|'none',   // none = not personal data
             reason: string,                       // plain language
             alternative: string|null,             // safer question to ask instead
             refs: [{ cite: string, text: string }] }],
  checklist: [{ id:'purpose'|'itemised'|'retention'|'withdrawal'|'grievance'|'parental', label, present: boolean, applies: boolean, fix: string, refs }],
  summary: { total, personal, excess, review }
}
```
The checklist is judged from the form title + description text. After `dietForm`, the checklist stays honest: an item counts as present only if it appears in the description. The UI may pass a description containing the generated notice to show the "after adding the notice" score, labelled as such.

## src/input/index.js
```js
export function parsePaste(text)       // one question per line -> ParsedForm
export function parseCsvHeader(text)   // first row only; later rows are dropped and never kept -> ParsedForm
export async function fetchGoogleForm(url) // calls /api/form?url=... -> ParsedForm, throws Error with user-readable message
export const SAMPLES                   // [{ id, label, purposeId, form: ParsedForm }], at least 3
```

## GET /api/form?url=
200 `{ source:'link', title, description, questions }`, 4xx/5xx `{ error: string, code: string }`.
Allow only https://docs.google.com/forms/... and https://forms.gle/... ; re-validate every redirect hop, timeout, size cap, no logging of content, `Cache-Control: no-store`. Codes: bad_url, not_public, not_found, parse_failed, upstream.
