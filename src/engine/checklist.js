import { mentionsType, normalise } from './classify.js';
import { REFS } from './legal.js';
import { TYPE_BY_ID } from './types.js';

/** Weight of each notice element in the score. They add up to 30. */
export const NOTICE_WEIGHTS = Object.freeze({
  purpose: 6, itemised: 6, retention: 6, withdrawal: 5, grievance: 3, parental: 4,
});

const DATA = '(?:data|information|details|responses?|answers?|जानकारी|डेटा|विवरण|उत्तर)';

/** Split into sentences, blanking any that still hold an unfilled [placeholder]. */
function sentences(text) {
  return String(text ?? '')
    .slice(0, 20000)
    .split(/[\n।]+|(?<=[.!?])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => (/\[[^\]]+\]/.test(s) ? '' : normalise(s)));
}

/** Everyday words that count as naming a type inside a "we collect ..." sentence. */
const LOOSE = {
  name: 'names?', email: 'e ?mails?', phone: 'phone|mobile|contact number', whatsapp: 'whats ?app', institution: 'college|school|university|institute',
  courseYear: 'course|year|branch|class', dietary: 'food|meals?|dietary', photo: 'photos?|photographs?', address: 'address', age: 'age', gender: 'gender',
  city: 'city|town|district', marks: 'marks|grades', income: 'income', ageGroup: 'age', collegeId: 'college id|student id|roll number',
};
const COLLECTS = /(?:collect|personal data|we (?:ask|need|take|store)|एकत्र|इकट्ठा|व्यक्तिगत डेटा|जानकारी लेते)/u;

const some = (list, ...res) => list.some((s) => res.every((re) => re.test(s)));
const u = (src) => new RegExp(src, 'u');

const WITHDRAWS = /(?:withdraw|stop using|वापस)/u;
// Sentences that talk about purpose without stating one.
const NOT_PURPOSE = /(?:not|never|anything else|above|complain|grievance|withdraw|stop using|किसी और|ऊपर|शिकायत|वापस|अधिकार|बाध्य)/u;
const PURPOSE_HEADING = /^(?:why we (?:collect|need|ask)|purpose|हम यह डेटा क्यों|उद्देश्य)/u;

const hasPurpose = (all) => {
  // A heading such as "Why we collect this data" counts if text follows it.
  if (all.some((x, i) => PURPOSE_HEADING.test(x) && all[i + 1])) return true;
  const s = all.filter((x) => !NOT_PURPOSE.test(x));
  return (
    some(s, /we (?:will )?(?:only )?(?:collect|use|need|ask for) (?:\S+ ){1,25}(?:to|for|so that) /u) ||
    some(s, u(DATA), /(?:used? (?:only |solely |it |this |them )*(?:for|to)|purposes? of|collect\w* (?:\S+ ){0,6}(?:for|to|so that)|(?:needed|required) (?:for|to)|in order to)/u) ||
    some(s, u(DATA), /(?:उद्देश्य|इस्तेमाल|उपयोग|(?:एकत्र|इकट्ठा|लेते|मांगते|माँगते))/u, /(?:के लिए|उद्देश्य)/u)
  );
};

const hasRetention = (all, s = all.filter((x) => !WITHDRAWS.test(x) && !/कब तक/u.test(x))) =>
  some(s, /(?:delet|eras|destroy|retain|kept|keep|store|remov)\w*/u, /(?:\d+ (?:days?|weeks?|months?|years?)|after (?:the|this)|once (?:the|this)|until)/u, u(`${DATA}|it|them`)) ||
  some(s, /(?:हटा|मिटा|नष्ट|रखे|रखें|रखा)/u, /(?:दिन|सप्ताह|महीने|माह|वर्ष|के बाद|तक)/u);

// The way to withdraw may be in the sentence that follows.
const HOW = /(?:contact|write|e ?mail|call|click|reply|form|visit|@|संपर्क|लिखें|ईमेल|फोन)/u;
const hasWithdrawal = (all, s = all.map((x, i) => `${x} . ${all[i + 1] ?? ''}`)) =>
  some(s, /(?:withdraw|revoke|take back) (?:\S+ ){0,3}consent|consent (?:\S+ ){0,4}withdraw|opt out/u, HOW) ||
  some(s, /(?:ask|request|write|email|contact)/u, /(?:delete|remove|erase) (?:your|my|their) (?:data|information|details|response)/u) ||
  some(s, /सहमति/u, /वापस/u, HOW);

const hasGrievance = (s) =>
  some(s, /(?:grievances?|complain\w*|privacy|data protection|(?:questions?|concerns?|queries) about (?:your|this|the) (?:personal )?data)/u, /(?:contact|write|e ?mail|call|@|\d{7,}|officer|phone|reach)/u) ||
  some(s, /शिकायत/u, /(?:संपर्क|लिखें|ईमेल|फोन|@|\d{7,}|करें)/u);

const hasParental = (s) =>
  some(s, /(?:parent|guardian)/u, /(?:consent|permission|approval)/u, /^(?!.*(?:no|not|without) (?:\S+ ){0,3}(?:consent|permission|required|needed))/u) ||
  some(s, /(?:माता|पिता|अभिभावक)/u, /(?:सहमति|अनुमति)/u);

/**
 * Check the form's own title and description for the elements of a DPDP notice.
 * This is keyword matching: "present" means the topic is mentioned, not that
 * the wording is legally sufficient.
 */
export function buildChecklist(form, typeIds, minorsPossible) {
  const text = `${form.title ?? ''}\n${form.description ?? ''}`;
  const list = sentences(text);
  const personal = typeIds.length > 0;
  const missing = typeIds.map((id) => TYPE_BY_ID[id]).filter((type) => !list.some((line) =>
    mentionsType(line, type) ||
    (LOOSE[type.id] && COLLECTS.test(line) && u(`(?<![\\p{L}\\p{M}])(?:${LOOSE[type.id]})(?![\\p{L}\\p{M}])`).test(line))));
  const collects = some(list, COLLECTS);

  const item = (id, label, present, fix, refs, applies = personal) => ({
    id, label, present: applies && present, applies, fix, refs,
  });

  return [
    item('purpose', 'Says why the data is collected', hasPurpose(list),
      'Add one sentence saying exactly what you will use the data for.', [REFS.notice, REFS.purpose]),
    item('itemised', 'Lists the data collected', collects && missing.length === 0,
      missing.length && collects && missing.length < typeIds.length
        ? `Your text does not mention: ${missing.map((t) => t.label).join(', ')}.`
        : 'List every personal detail the form asks for.', [REFS.itemised]),
    item('retention', 'Says when the data will be deleted', hasRetention(list),
      'Say when you will delete the data. Check rule 8(3) before you choose a period shorter than one year.', [REFS.erase, REFS.minRetention]),
    item('withdrawal', 'Says how to withdraw consent', hasWithdrawal(list),
      'Add a simple way to withdraw consent, such as one email address.', [REFS.withdraw, REFS.withdrawNotice]),
    item('grievance', 'Names a contact for complaints', hasGrievance(list),
      'Add the name or contact of the person who handles data complaints, and say people can also complain to the Data Protection Board of India.', [REFS.contact, REFS.grievance, REFS.grievanceTime]),
    item('parental', 'Covers consent for people under 18', hasParental(list),
      'Get a parent’s or guardian’s consent before a child fills in the form, and check that the person is an adult. A tick box by itself does not prove that.',
      [REFS.child, REFS.childAge, REFS.childVerify], personal && Boolean(minorsPossible)),
  ];
}
