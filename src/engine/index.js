/** DataDiet engine. Pure functions: no network, no storage, no DOM. */
import { PURPOSES as MATRIX } from './purposes.js';

export const PURPOSES = MATRIX.map(({ id, label, labelHi }) => ({ id, label, labelHi }));
export { classifyQuestion } from './classify.js';
export { auditForm, dietForm } from './audit.js';
export { generateNotice } from './notice.js';
export { toMarkdownReport } from './report.js';
export { SCORING } from './score.js';
export { COMMENCEMENT_NOTE, DISCLAIMER, RETENTION_CAUTION } from './legal.js';
