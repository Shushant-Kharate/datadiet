/**
 * Dictionary of personal-data types found in Indian forms.
 *
 * Patterns run on normalised text (see normalise() in classify.js): lower case,
 * no apostrophes, nukta removed, hyphens/underscores/dots turned into spaces.
 *
 * Order matters. Specific types come first; once a type matches, its words are
 * blanked out so that generic types cannot match them again. That is why
 * "father's phone number" is not also reported as "phone".
 *
 * sensitivity is our own grading (the DPDP Act has no "sensitive data" class):
 *   1 routine contact or context data, 2 can be misused or is intrusive,
 *   3 serious harm if leaked (identity fraud, discrimination, financial loss).
 */

// \b only knows ASCII letters, so it breaks on Devanagari. These do the same job for all scripts.
const L = '(?<![\\p{L}\\p{M}\\p{N}])';
const R = '(?![\\p{L}\\p{M}\\p{N}])';

/** Whole-word match. */
const w = (src) => new RegExp(`${L}(?:${src})${R}`, 'gu');

const DETERMINER =
  'your|my|our|the|a|full|complete|enter|upload|attach|share|provide|give|mention|write|type|fill|select|choose|specify|submit|add|please|kindly|recent|latest|updated|current|present|what is|whats|aapka|aapki|aapke|apna|apni|apne|student|students|participant|participants|candidate|candidates|applicant|applicants|child|childs|member|members|leader|volunteer|customer|personal|primary|alternate|alternative|secondary|valid|active|registered|working|same|आपका|आपकी|आपके|अपना|अपनी|अपने|कृपया|छात्र का|छात्र की|विद्यार्थी का|वर्तमान|पूरा|पूरी';
const SEG_START = `(?<=^\\s*|[,/&:;|+()·]\\s*|${L}(?:and|or|with|aur|ya|और|या|एवं|तथा|व|${DETERMINER})\\s+)`;
const SEG_END =
  '(?=\\s*$|\\s*[,/&:;|+()?·*]|\\s+(?:and|or|with|aur|ya|और|या|एवं|तथा|व|as|in|for|of|to|if|on|which|that|where|kya|hai|details?|info|information|here|likhe|likhein|bataye|batayein|dalein|bharein|क्या|है|लिखें|बताएं|भरें|दर्ज|अपलोड|optional|required|mandatory)(?![\\p{L}\\p{M}]))';

/** Match only when the word stands as its own label, e.g. "Photo", "Upload your photo", "Name, Photo". */
const seg = (src) => new RegExp(`${SEG_START}(?:${src})${SEG_END}`, 'gu');

const NUM = '(?:numbers?|nos?|num|nbr|नंबर|नम्बर|संख्या|क्रमांक|नं|न०)';
const KA = '(?:ka|ke|ki|का|के|की)';
const NAAM = '(?:full )?(?:names?|naam|nam|नाम)';
const PERSON =
  '(?:(?:local|legal|lawful) )?(?:fathers?|mothers?|parents?|guardians?|husbands?|spouses?|wifes?|papa|mummy|pita|mata|pitaji|mataji|पिता|माता|माता पिता|अभिभावक|अभिभावकों|पालक|संरक्षक|पति|पत्नी|मां|माँ)(?: ji| जी)?';
const PARENT = `${PERSON}(?:(?:\\s*[/,&]\\s*|\\s+(?:(?:or|and|aur|और|या)\\s+)?)${PERSON}){0,4}`; // bounded, one way to match each gap: looser forms backtrack exponentially
const PHONE =
  '(?:(?:whats ?app|phone|mobile|contact|cell|telephone|tel|mob|ph|calling|फोन|मोबाइल|संपर्क|सम्पर्क|व्हाट्सएप|व्हाट्सऐप|व्हाट्सअप|वॉट्सऐप)\\s*)+';
const WHATSAPP = '(?:whats ?app|whatsap|watsapp|व्हाट्सएप|व्हाट्सऐप|व्हाट्सअप|व्हाट्स ?ऐप|वॉट्सऐप)';
const AADHAAR = '(?:a{1,2}d{1,2}h{1,2}a{1,2}r|uidai|आधार)';
const DOC = '(?: (?:card|id|copy|photo|details|कार्ड|आईडी|आई डी))?';
const SECRET_SRC = '(?:pan|otp|pass ?words?|passport|bank (?:account|details)|account|(?:phone|mobile|contact)|addres(?:s)?|names?|पैन|ओटीपी|पासवर्ड|मोबाइल|फोन|नाम|पता)';
const SECRET = `(?:${AADHAAR}|${SECRET_SRC})${DOC}(?: ${NUM})?`;
const EMAIL = '(?:e ?mails?|gmail|ई ?मेल|जीमेल)';
const SOCIAL = '(?:linked ?in|instagram|insta|facebook|fb|twitter|telegram|snapchat|discord|youtube|social media|सोशल मीडिया|इंस्टाग्राम|फेसबुक)';
// People other than the respondent, named by their role.
const ROLE =
  '(?:(?:project|internal|external|department|college|school|faculty|student|staff|event|club|team|institute|placement|reporting|current|previous|hostel|class|course) )?(?:principals?|hods?|head of (?:the )?department|guides?|managers?|supervisors?|mentors?|coordinators?|co ordinators?|deans?|wardens?|directors?|class teachers?|counsell?ors?|contact persons?|referrers?|referees?|nominees?|प्रधानाचार्य|प्राचार्य|विभागाध्यक्ष|मार्गदर्शक|समन्वयक|संपर्क व्यक्ति)';
const ITEM = `(?:(?:his|her|their) )?(?:${NAAM}|${PHONE}(?:${NUM})?|${NUM}|${EMAIL}(?: (?:ids?|address))?|relation(?:ship)?|occupation|profession|signature)`;
const ITEMS = `${ITEM}(?:\\s*(?:[,&/]|and|aur|और|तथा|एवं)\\s*${ITEM}){0,5}`;
const OWNER = `(?:${PARENT}|${ROLE}|emergency contact(?: persons?)?|आपातकालीन संपर्क)`;
const LEAD = `(?:(?:${DETERMINER}) ){0,3}`;

const OWNER_FIRST = new RegExp(`^${LEAD}(${OWNER})(?: ${KA})?(?: (?:details?|info|information|particulars|विवरण))?\\s*[:(,]?\\s*(${ITEMS})\\s*\\)?\\s*(?:\\([^)]*\\))?\\s*$`, 'u');
const OWNER_LAST = new RegExp(`^${LEAD}(${ITEMS})\\s*(?:(?:of|for)|\\()\\s*(?:your |the |a |an )?(${OWNER})\\s*\\)?\\s*$`, 'u');

/**
 * Give every item in a list to its owner, so that a relative's number is never
 * taken for the respondent's own:
 * "fathers name and mobile number" -> "fathers name , fathers mobile number"
 */
export function assignOwner(text) {
  const first = OWNER_FIRST.exec(text);
  const last = first ? null : OWNER_LAST.exec(text);
  if (!first && !last) return text;
  const [owner, items] = first ? [first[1], first[2]] : [last[2], last[1]];
  if (/^(?:emergency|आपातकालीन)/u.test(owner)) return owner.startsWith('e') ? 'emergency contact' : 'आपातकालीन संपर्क';
  if (new RegExp(`^${ROLE}$`, 'u').test(owner)) return `${owner} contact`;
  return items
    .split(/\s*[,&/]\s*|\s+(?:and|aur|और|तथा|एवं)\s+/u)
    .filter((item) => item && !/^relation/u.test(item))
    .map((item) => `${owner} ${item.replace(/^(?:his|her|their) /u, '')}`)
    .join(' , ');
}

const WHO =
  '(?:students?|team ?mates?|participants?|candidates?|applicants?|members?|leaders?|leads?|captains?|volunteers?|attendees?|customers?|employees?|respondents?|delegates?|teachers?|facultys?|child|childs|childrens?|persons?|guests?|patients?|owners?|users?|visitors?|players?|buyers?|holders?|interns?|donors?|beneficiary|your|aapka|apna|आपका|अपना|छात्र|छात्रा|विद्यार्थी|प्रतिभागी|आवेदक|सदस्य|बच्चे|उम्मीदवार|ग्राहक)';
const COLLEGE = '(?:college|school|university|institute|institution|कॉलेज|कालेज|स्कूल|विद्यालय|महाविद्यालय|विश्वविद्यालय|संस्थान)';

/**
 * Phrases that look like personal data but are not. They are blanked out first.
 */
export const BENIGN = [
  // PAN, Aadhaar, UPI
  w('pan india|pan indian|pan asia|pan masala|pan shop|frying pan'),
  w('के आधार पर|इस आधार पर|आधार पर'),
  w('(?:via|by|through|using|from|accept|prefer) (?:upi|paytm|gpay|phone ?pe)'),
  w(`(?:as (?:in|per|on)|same as(?: in| on)?|linked (?:with|to)|matching) (?:your |the )?(?:${AADHAAR}|pan|passport|government id|govt id|id)(?: card)?`),
  w('(?:payment (?:modes?|methods?|options?)|modes? of payment)(?: ?\\([^)]*\\))?'),
  // instructions not to give something
  w(`(?:do not|dont|never) (?:enter|share|write|give|provide|upload|submit|send|mention|fill|type|include|post)(?: in)? (?:(?:your|the|any|full|real|a) ){0,3}${SECRET}(?:(?:\\s*[/,&]\\s*| or | and )(?:your )?${SECRET}){0,5}`),
  w(`${SECRET}(?: (?:यहाँ|यहां|yahan|इसमें))? (?:न|ना|मत|नहीं|na|mat) (?:लिखें|डालें|भरें|दें|likhe|likhein|dale|dalein|bhare|bharein|de|dein)`),
  w('signature (?:dish(?:es)?|style|move|step|drink|recipe|event|product|item|song|tune)'),
  w('address of (?:the |your |our )?(?:\\w+ )?(?:venue|event|fest|shop|store|office|company|firm|college|school|institute|organi[sz]ation|ngo|hall|stall|hotel|restaurant)'),
  // names of things
  w('(?:event|team|company|project|product|brand|app|file|domain|business|shop|store|startup|organi[sz]ation|organisation|club|society|group|workshop|session|course|subject|book|movie|song|track|topic|game|sport|department|programme?|scheme|exam|paper|city|state|district|village|country|ngo|chapter|category|variable|idea|item|dish|pet|band|venue|hackathon|competition|model|user) names?'),
  w('names? of (?:the |your |an? )?(?:\\w+ )?(?:event|team|company|project|product|brand|app|startup|organi[sz]ation|club|society|group|workshop|session|course|subject|book|movie|song|game|sport|department|programme?|scheme|exam|city|state|village|country|ngo|idea|item|pet|band|venue|hackathon|competition)s?'),
  w(`(?:टीम|कार्यक्रम|कंपनी|प्रोजेक्ट|उत्पाद|परियोजना|पुस्तक|संगठन|दुकान) ${KA} नाम`),
  w(`(?:team|event|company|project|club) ${KA} naam`),
  // "address" as a verb, and non-personal addresses
  w('address (?:the|this|that|these|those|a|an|any|it|how|issues?|problems?|challenges?|social|climate|real)'),
  w('(?:ip|web|website|mac|company|office|event|venue|shop|store|college|school|firm|business|url) address(?:es)?'),
  w('(?:क्या )?(?:आपको|तुम्हें) (?:\\S+ ){0,3}पता (?:है|था|चला)|पता (?:है|चला|नहीं)'),
  // contact as a verb
  w('(?:e ?mail|contact|call|message|whats ?app|text) (?:us|me|him|her|them|the (?:organi[sz]ers?|team))'),
  w(`(?:receive|get|want|send|sent|reach|notified|notify|contacted|updates|informed)(?: \\S+){0,3} (?:via|by|through|over|on) (?:${EMAIL}|phone|${WHATSAPP}|sms)`),
  w(`(?:receive|get|want|like)(?: \\S+){0,2} ${EMAIL} (?:updates?|newsletters?|notifications?|alerts?)`),
  w(`${EMAIL} (?:marketing|newsletter|updates|subject|template|campaign|etiquette)`),
  w('contact (?:hours?|lens|lenses|form|page)'),
  w('(?:phone|mobile|cell ?phone) (?:apps?|application|model|brand|os|games?|gaming|usage|addiction|repair|development|photography|plan|use|screen)|mobile app development'),
  w('मोबाइल (?:ऐप|एप|गेम|की लत)'),
  w(`(?:join|joined|follow|followed|following|like|liked|subscribed?|left)(?: \\S+){0,4} (?:${WHATSAPP}|${SOCIAL})(?: (?:group|channel|page|account|community|handle))?`),
  w(`${WHATSAPP} (?:group|community|channel)(?: link)?|${SOCIAL} (?:marketing|usage|addiction|campaign|post|reel|team)`),
  // categories and groups that are not caste
  w('categor(?:y|ies) (?:of|for) (?:the |your )?\\S+'),
  w('(?:event|product|team|participation|prize|ticket|award|project|problem|job|sports?|competition|weight|service|membership|pass|complaint|issue|feedback|item|track|stall|food|business|content|art|dance|music|booking|registration|entry) categor(?:y|ies)'),
  w('(?:कार्यक्रम|प्रतियोगिता|उत्पाद|इवेंट) (?:की )?श्रेणी'),
  // health and gender as subjects
  w('(?:mental|public|digital|global) health(?: \\w+)?|health ?(?:care|tech)(?: \\w+)?|health (?:track|theme|domain|sector|awareness|camp|minister)'),
  w('disease (?:prediction|detection|outbreak|control)'),
  w('gender (?:equality|equity|studies|bias|gap|pay|issues?|sensiti\\w+|neutral|roles?)'),
  w('(?:caste|religion|religious) (?:system|studies|census|discrimination|politics|history|festival|harmony)'),
  w('how many (?:\\S+ ){0,3}(?:meals?|lunch(?:es)?|dinners?|plates?|tickets?|seats?|people|teams?)'),
  // photos of things, photo events
  w('(?:photos?|pictures?|images?|screenshots?) of (?:the |your |a |an )?(?:project|product|prototype|model|work|artwork|team|event|venue|poster|design|stall|problem|damage|defect|item|shop|receipt|setup|dish)'),
  w('photo ?(?:graphy|copy|copies|booth|contest|competition|editing|walk|gallery|story)(?: \\w+)?|(?:project|product|team|event|group|prototype) (?:photo|picture|image)s?'),
  // ids, numbers, scores and links of things
  w('(?:team|event|project|order|product|invoice|company|stall|booth|gst|gstin) (?:registration |reg )?(?:id|number|no|code|size|registration number)'),
  w('(?:github|git ?hub|gitlab) (?:repo|repos|repository|project)(?: \\w+)?|project (?:github|git ?hub|gitlab|repo)(?: \\w+)?'),
  w('percentages? of (?!marks)\\S+'),
  w('(?:score|marks|rating|grade) (?:out of|from \\d|for (?:this|the) (?:event|session|workshop))'),
  w('resume (?:the|this|your (?:studies|work|course)|work|classes|studies|building|review|writing|workshop|screening)'),
  w('(?:blood|question|power|food|world|item) bank|blood donation(?: \\w+)?'),
  w('age (?:limit|old problem|criteria)|stone age|new age|age of (?:the |your )?(?:startup|company|project|product|business|club|organi[sz]ation|building|school|college)'),
  w('(?:check|use|open) (?:your |the )?(?:e ?mails?|phone|mobile|whats ?app|instagram|facebook)'),
  w('(?:photo|media|parental|parents?|guardians?) (?:release )?(?:consent|permission|approval)'),
  w('state (?:the|your|any|why|how|whether|briefly)'),
  w('(?:operating|computer|payment|management) systems?'),
];

/** Whole questions that are about something else, whatever words they contain. */
export const BENIGN_QUESTIONS = [
  /^\s*(?:how|where) did you (?:hear|find out|find|know|come to know|get to know|learn)(?![\p{L}])/u,
  /^\s*(?:which|what) (?:social media|payment|communication|messaging|contact)(?: \S+){0,3} (?:do|would|should|is|are|have) /u,
  /^\s*(?:आपको|aapko)(?: \S+){0,8} (?:कैसे पता|kaise pata)/u,
  /^\s*(?:preferred|best) (?:mode|method|way|medium|channel|time) (?:of|to|for) (?:contact|communicat|reach|call)/u,
  /^\s*how (?:would|will|do|does|can|could|should) (?:you|your|we|it|this)(?: \S+){0,4} (?:address|contact|email|protect|help|solve|use)(?![\p{L}])/u,
];

/** @type {Array<{id:string,label:string,labelHi:string,sensitivity:1|2|3,why:string,patterns:RegExp[]}>} */
export const TYPES = [
  {
    id: 'idLast4', label: 'Last 4 digits of an ID', labelHi: 'पहचान पत्र के अंतिम 4 अंक', sensitivity: 1,
    why: 'Four digits help match a person without holding the full number.',
    patterns: [
      w(`last (?:4|four) (?:digits?|characters?)(?: (?:of|from))?(?: (?:your|the|an|a))?(?: (?:${AADHAAR}|pan|id|card|passport|voter))*(?: ${NUM})?`),
      w(`(?:${AADHAAR}|pan|पैन|पहचान पत्र)?(?: (?:card|number|कार्ड|नंबर))?(?: ${KA})? ?(?:अंतिम|आखिरी|last) (?:4|चार|four) (?:अंक|digits?)`),
    ],
  },
  {
    id: 'password', label: 'Password, OTP or card number', labelHi: 'पासवर्ड, ओटीपी या कार्ड नंबर', sensitivity: 3,
    why: 'No form should ever ask for this. It gives direct access to an account or money.',
    patterns: [
      w('pass ?words?|otp|cvv|m ?pin|(?:atm|upi|bank|card) pin|पासवर्ड|ओटीपी'),
      w(`(?:debit|credit|atm)(?: (?:/|or) (?:debit|credit))? ?card(?: ${NUM}| details)?|password, otp or card number|पासवर्ड, ओटीपी या कार्ड नंबर|(?:डेबिट|क्रेडिट|एटीएम) कार्ड(?: ${NUM})?`),
      seg(`(?:card|कार्ड) ${NUM}`),
    ],
  },
  {
    id: 'aadhaar', label: 'Aadhaar number', labelHi: 'आधार नंबर', sensitivity: 3,
    why: 'A leaked Aadhaar number or card copy can be misused for identity fraud.',
    patterns: [w(`(?:(?:photo|scan|copy|image|picture|photocopy) of (?:your |the )?)?${AADHAAR}${DOC}(?: ${KA})?(?: ${NUM})?`)],
  },
  {
    id: 'pan', label: 'PAN number', labelHi: 'पैन नंबर', sensitivity: 3,
    why: 'A PAN links to tax and bank records and can be misused for loans in someone else’s name.',
    patterns: [
      w(`pan ?(?:card|id|details)(?: ${KA})?(?: ${NUM})?|pan ${NUM}|permanent account ${NUM}|पैन(?: कार्ड)?(?: ${NUM})?`),
      seg('pan'),
    ],
  },
  {
    id: 'apaar', label: 'APAAR / ABC ID', labelHi: 'अपार / एबीसी आईडी', sensitivity: 2,
    why: 'This ID links to a student’s whole academic record.',
    patterns: [
      w(`apaar(?: (?:/|or) abc)?(?: id)?(?: ${NUM})?|(?:apaar / )?abc (?:id|credit|account|number)(?: ${NUM})?|academic bank of credits?(?: id)?`),
      w('अपार(?: / एबीसी)? (?:आईडी|आई डी)|एबीसी (?:आईडी|आई डी)'),
    ],
  },
  {
    id: 'voterId', label: 'Voter ID', labelHi: 'मतदाता पहचान पत्र', sensitivity: 3,
    why: 'A voter ID is a government identity document that can be misused for identity fraud.',
    patterns: [w(`voters? ?(?:id|card|identity)(?: card)?(?: ${NUM})?|epic ${NUM}|voter ${NUM}|मतदाता (?:पहचान पत्र|कार्ड|आईडी)|वोटर (?:आईडी|आई डी|कार्ड)(?: कार्ड)?(?: ${NUM})?`)],
  },
  {
    id: 'passport', label: 'Passport number', labelHi: 'पासपोर्ट नंबर', sensitivity: 3,
    why: 'A passport is a government identity document that can be misused for identity fraud.',
    patterns: [w(`(?:passport|पासपोर्ट)(?! ?(?:size|साइज|photo|फोटो))(?: (?:copy|details|card))?(?: ${NUM})?`)],
  },
  {
    id: 'drivingLicence', label: 'Driving licence number', labelHi: 'ड्राइविंग लाइसेंस नंबर', sensitivity: 3,
    why: 'A driving licence is a government identity document that also shows address and date of birth.',
    patterns: [w(`(?:driving|drivers?) ?licen[cs]es?(?: ${NUM})?|dl ${NUM}|ड्राइविंग ला[इय]सेंस(?: ${NUM})?`)],
  },
  {
    id: 'rationCard', label: 'Ration card number', labelHi: 'राशन कार्ड नंबर', sensitivity: 3,
    why: 'A ration card shows the whole household and its economic status.',
    patterns: [w(`ration ?card(?: ${NUM})?|bpl ?(?:card|certificate|status)(?: ${NUM})?|राशन ?कार्ड(?: ${NUM})?|बीपीएल(?: कार्ड)?`)],
  },
  {
    id: 'payment', label: 'Payment reference or receipt', labelHi: 'भुगतान संदर्भ या रसीद', sensitivity: 1,
    why: 'Payment screenshots often show the payer’s bank, UPI ID and balance.',
    patterns: [
      w(`(?:upi |payment |bank )?(?:transaction|txn|utr|reference)(?: (?:id|ref|reference|details))?(?: ${NUM})|(?:upi |payment )?(?:transaction|txn|utr) (?:id|details|screenshot)|utr`),
      w('(?:payment|transaction|fee|fees) (?:reference or receipt|screenshots?|proof|receipts?|reference|id|confirmation)|(?:screenshots?|proof|receipts?) of (?:the |your )?(?:payment|transaction|fees?)'),
      w('भुगतान (?:संदर्भ या रसीद|की रसीद|रसीद|का प्रमाण|का स्क्रीनशॉट|स्क्रीनशॉट|संदर्भ)'),
    ],
  },
  {
    id: 'upi', label: 'UPI ID', labelHi: 'यूपीआई आईडी', sensitivity: 2,
    why: 'A UPI ID reveals a payment handle and often a phone number, and invites payment scams.',
    patterns: [w(`(?:upi|bhim|g ?pay|google ?pay|phone ?pe|paytm)(?: / (?:upi|g ?pay|phone ?pe|paytm))* (?:id|handle|address|details|${NUM})|upi|vpa|यूपीआई(?: (?:आईडी|आई डी))?`)],
  },
  {
    id: 'bankAccount', label: 'Bank account details', labelHi: 'बैंक खाते का विवरण', sensitivity: 3,
    why: 'Bank details expose people to payment fraud.',
    patterns: [
      w(`bank (?:account|a/c|ac|details|passbook|name|branch)(?: (?:details|holder names?|holders? names?))?(?: ${NUM})?|(?:account|a/c) (?:${NUM}|holders? names?)|ifsc(?: code)?|passbook|cancelled che(?:que|ck)|names? of (?:the |your )?bank`),
      w(`बैंक (?:खाते का विवरण|खाता|अकाउंट|का नाम|विवरण)(?: ${NUM})?|खाता ${NUM}|आईएफएससी(?: कोड)?`),
      w(`bank (?:khata|khate) ?(?:${KA} )?(?:${NUM})?`),
    ],
  },
  {
    id: 'biometric', label: 'Fingerprint or other biometric', labelHi: 'फिंगरप्रिंट या अन्य बायोमेट्रिक', sensitivity: 3,
    why: 'Biometrics cannot be changed once leaked.',
    patterns: [w('finger ?prints?(?: or other biometric)?|bio ?metrics?|iris scan|retina scan|face scan|thumb impression|फिंगरप्रिंट(?: या अन्य बायोमेट्रिक)?|बायोमेट्रिक|अंगूठे का निशान')],
  },
  {
    id: 'vehicle', label: 'Vehicle number', labelHi: 'वाहन नंबर', sensitivity: 2,
    why: 'A vehicle number can be traced to its owner and address.',
    patterns: [w(`(?:vehicle|car|bike|scooter|two ?wheeler|गाड़ी|गाडी|वाहन)(?: registration)? ${NUM}|number plate|licen[cs]e plate`)],
  },
  {
    id: 'emergencyContact', label: 'Emergency contact', labelHi: 'आपातकालीन संपर्क', sensitivity: 2,
    why: 'This is another person’s data, and that person has not agreed to share it.',
    patterns: [
      w(`(?:${PARENT} )?emergency(?: (?:contact|phone|mobile|persons?|names?|details|relation|relationship|${NUM}|and|/|&))+|(?:contact|person|${NUM})(?: \\S+){0,4} (?:in case of|in an|for) (?:an )?emergency`),
      w(`(?:आपातकालीन|आपातकाल|इमरजेंसी)(?: (?:में|संपर्क|सम्पर्क|फोन|मोबाइल|नाम|व्यक्ति|का|${NUM}))+|emergency me(?:in)? (?:contact|phone)(?: ${NUM})?`),
    ],
  },
  {
    id: 'otherPerson', label: 'Another person’s name or contact', labelHi: 'किसी अन्य व्यक्ति का नाम या संपर्क', sensitivity: 1,
    why: 'This is about someone who is not filling in the form.',
    patterns: [
      w(`${ROLE} (?:${KA} )?(?:${NAAM}|${PHONE}(?:${NUM}|details)?|${EMAIL}(?: (?:ids?|address))?|${NUM}|details)`),
      w(`(?:names?|${PHONE}${NUM}?|contact details|${EMAIL}(?: (?:ids?|address))?) of (?:your |the )?${ROLE}`),
      w('another persons name or contact|किसी अन्य व्यक्ति का नाम या संपर्क|names? of (?:the )?(?:person|friend|member|student) who (?:referred|invited) you|referred by'),
      seg('contact persons?|hod|head of (?:the )?department|principal|project guide|class teacher|संपर्क व्यक्ति|प्रधानाचार्य|प्राचार्य'),
    ],
  },
  {
    id: 'parentOccupation', label: 'Parent / guardian occupation', labelHi: 'माता-पिता / अभिभावक का व्यवसाय', sensitivity: 2,
    why: 'This reveals family background about people who are not filling in the form.',
    patterns: [w(`${PARENT} (?:${KA} )?(?:occupation|profession|job|designation|employer|business|qualification|education|vyavsay|व्यवसाय|पेशा|काम|शिक्षा)|(?:occupation|profession|qualification) of (?:your |the )?${PARENT}`)],
  },
  {
    id: 'income', label: 'Income or salary', labelHi: 'आय या वेतन', sensitivity: 2,
    why: 'Income exposes a family’s financial position.',
    patterns: [
      w(`(?:${PARENT} )?(?:${KA} )?(?:annual |yearly |monthly |total |gross )*(?:family |household |parental |parents )?(?:annual |yearly |monthly )?(?:incomes?|salary|salaries)(?: or salary)?(?: (?:certificate|proof|details|bracket|range|slab|group))?(?: of (?:your |the )?${PARENT})?`),
      w(`(?:current |expected |last )?ctc|(?:parivar|family|pita)(?: ${KA})? (?:varshik |salana )?(?:aay|aamdani)|(?:varshik|salana) (?:aay|aamdani)|(?:(?:parivar|family|pita|mahine|mahina|salana|varshik|masik)(?: ${KA})? )*kamai`),
      w(`(?:${PARENT} )?(?:परिवार )?(?:${KA} )?(?:कुल )?(?:वार्षिक |सालाना |मासिक |पारिवारिक )*(?:आय|आमदनी|कमाई|वेतन)(?: या वेतन)?(?: (?:प्रमाण पत्र|विवरण))?`),
    ],
  },
  {
    id: 'parentPhone', label: 'Parent / guardian contact', labelHi: 'माता-पिता / अभिभावक का संपर्क', sensitivity: 2,
    why: 'This is another person’s contact data, often a target for scam calls.',
    patterns: [
      w(`${PARENT} (?:${KA} )?(?:whats ?app )?(?:${PHONE}(?:${NUM}|details|info)?|${EMAIL}(?: (?:id|address))?|${NUM})(?: (?:and|&|/) ${EMAIL}(?: (?:id|address))?)?`),
      w(`(?:${PHONE}${NUM}?|${EMAIL}(?: (?:id|address))?) (?:of|for) (?:your |the )?${PARENT}`),
    ],
  },
  {
    id: 'parentName', label: 'Parent / guardian name', labelHi: 'माता-पिता / अभिभावक का नाम', sensitivity: 2,
    why: 'A parent’s name is often used as a security answer and is about someone else.',
    patterns: [
      w(`${PARENT} (?:${KA} )?(?:maiden )?(?:${NAAM}|details|info(?:rmation)?|signature|विवरण|हस्ताक्षर)`),
      w(`names? of (?:your |the )?${PARENT}|(?:s/o|d/o|w/o|c/o|son of|daughter of)`),
      seg(PARENT),
    ],
  },
  {
    id: 'family', label: 'Family details', labelHi: 'परिवार का विवरण', sensitivity: 2,
    why: 'This collects data about relatives who have not agreed to share it.',
    patterns: [w('(?:number of |no of )?family (?:members?|details|background|size|information)|siblings?(?: \\w+)?|number of children|परिवार (?:का विवरण|के सदस्य|के सदस्यों की संख्या|की जानकारी)|भाई बहन')],
  },
  {
    id: 'caste', label: 'Caste / reservation category', labelHi: 'जाति / आरक्षण श्रेणी', sensitivity: 3,
    why: 'Caste data can lead to discrimination if it leaks.',
    patterns: [
      w('(?:sub )?caste(?: / reservation category)?(?: (?:category|certificate|details))*|(?:reservation|social|reserved|caste) categor(?:y|ies)(?: certificate)?|category certificate|(?:sc|st|obc|ews)(?:\\s*[/,&]\\s*(?:sc|st|obc|ews|nt|sbc|general|gen|open|vjnt))+(?: (?:certificate|category))?|(?:obc|ews|sc|st) certificate'),
      w('categor(?:y|ies)\\s*[(:/ ]\\s*(?:gen(?:eral)?|open|ur|sc|st|obc|ews|unreserved)(?:\\s*[/,&)]\\s*(?:gen(?:eral)?|open|ur|sc|st|obc|ews|nt|sbc|other|unreserved))*'),
      w('(?:jati|jaati)(?: praman patra)?|(?:उप ?)?जाति(?: / आरक्षण श्रेणी)?(?: (?:प्रमाण पत्र|वर्ग))?|आरक्षण (?:श्रेणी|वर्ग)|सामाजिक वर्ग|अनुसूचित (?:जाति|जनजाति)'),
      seg('category|श्रेणी'),
    ],
  },
  {
    id: 'religion', label: 'Religion', labelHi: 'धर्म', sensitivity: 3,
    why: 'Religion data can lead to discrimination or targeting if it leaks.',
    patterns: [w('religions?|religious (?:belief|affiliation|background|community)s?|minority (?:status|community|certificate)|dharm|धर्म|मजहब|अल्पसंख्यक(?: (?:समुदाय|प्रमाण पत्र))?')],
  },
  {
    id: 'privateLife', label: 'Political views or sexual orientation', labelHi: 'राजनीतिक विचार या यौन रुझान', sensitivity: 3,
    why: 'This is deeply private and can lead to harassment if it leaks.',
    patterns: [w('political (?:views?|affiliation|party|opinions?|leaning)(?: or sexual orientation)?|which party (?:do|did|will) you (?:vote|support)(?: for)?|sexual orientation|trade union membership|राजनीतिक (?:विचार|दल)(?: या यौन रुझान)?|यौन रुझान|criminal record|criminal history')],
  },
  {
    id: 'accessNeeds', label: 'Accessibility or support needs', labelHi: 'सुलभता या सहायता की जरूरत', sensitivity: 1,
    why: 'Asking what support is needed avoids asking for a diagnosis.',
    patterns: [w('accessibility(?: or support)?(?: (?:needs?|support|requirements?|arrangements?))*|(?:special|support) (?:needs|assistance|requirements?|arrangements?)|access needs|सुलभता(?: या सहायता)?(?: की (?:जरूरत|व्यवस्था))?|विशेष सहायता')],
  },
  {
    id: 'disability', label: 'Disability details', labelHi: 'दिव्यांगता का विवरण', sensitivity: 3,
    why: 'Disability status is health information that can lead to discrimination.',
    patterns: [w('(?:physical |any )?disabilit(?:y|ies)(?: (?:certificate|details|status|type|percentage))*|disabled|pwd|pwbd|udid|divyang(?:jan|ta)?|vi[ck]lang(?:ta)?|differently abled|(?:physically )?handicap(?:ped)?|(?:दिव्यांग|विकलांग)(?:ता|जन)?(?: का विवरण| प्रमाण पत्र)?')],
  },
  {
    id: 'bloodGroup', label: 'Blood group', labelHi: 'रक्त समूह', sensitivity: 2,
    why: 'Blood group is health information, and hospitals test it again before treatment anyway.',
    patterns: [w('blood ?(?:groups?|types?|grp)|khoon ka group|रक्त ?(?:समूह|वर्ग|ग्रुप)|ब्लड ?ग्रुप')],
  },
  {
    id: 'health', label: 'Health or medical details', labelHi: 'स्वास्थ्य या चिकित्सा विवरण', sensitivity: 3,
    why: 'Health details are highly private and can lead to discrimination.',
    patterns: [
      w('(?:existing |any |past )?(?:health|medical)(?: or medical)? (?:conditions?|issues?|problems?|details?|status|history|records?|certificates?|reports?|information|fitness|declaration|insurance)(?: \\w+ certificate)?'),
      w('(?:any |food |known )?allerg(?:y|ies|ic)|(?:any|your|chronic|existing|suffering from|past)(?: \\w+)? (?:illness(?:es)?|diseases?|ailments?|surger(?:y|ies)|medications?|injur(?:y|ies))|(?:covid|vaccination|vaccine)(?: 19)?(?: (?:status|certificate|history|dose|doses))?|pregnan(?:t|cy)|bimari'),
      w('स्वास्थ्य(?: (?:या चिकित्सा विवरण|समस्या|स्थिति|संबंधी|विवरण))?|बीमारी|एलर्जी|चिकित्सा (?:विवरण|इतिहास|प्रमाण पत्र|स्थिति)|दवाई|दवा'),
    ],
  },
  {
    id: 'dob', label: 'Date of birth', labelHi: 'जन्म तिथि', sensitivity: 2,
    why: 'A full date of birth is commonly used to verify identity, so a leak helps fraudsters.',
    patterns: [w('(?:date|day|year) of birth|birth ?(?:date|day|year|certificate)|dob|d o b|janm(?:a)? ?(?:tithi|din|tareekh|tarikh)|जन्म ?(?:तिथि|दिन|तारीख|दिनांक|वर्ष|प्रमाण पत्र)')],
  },
  {
    id: 'ageGroup', label: 'Age group', labelHi: 'आयु वर्ग', sensitivity: 1,
    why: 'A bracket answers the age question without an exact date.',
    patterns: [
      w('age ?(?:groups?|range|brackets?|band|category)|(?:आयु|उम्र) ?(?:वर्ग|समूह)|(?:are|is) (?:you|the participant|your child) (?:a minor|an adult|(?:above|over|at least|under|below)? ?(?:the age of )?1[68])(?: years?)?(?: (?:of age|old))?(?: (?:or|and|&) (?:older|above|over))?|(?:above|over|under|below) (?:the age of )?18(?: years?)?|18 ?(?:years? )?(?:or|and|&) (?:above|older|over)|18 ?\\+'),
      w('(?:क्या )?(?:आपकी )?(?:आयु|उम्र) 18(?: (?:वर्ष|साल))?(?: (?:या|से)(?: उससे)? (?:अधिक|ज्यादा|कम|ऊपर))?'),
    ],
  },
  {
    id: 'age', label: 'Age', labelHi: 'आयु', sensitivity: 1,
    why: 'An exact age is rarely needed; a yes/no or a bracket is enough.',
    patterns: [
      seg('age|umar|umr|आयु|उम्र'),
      w('age (?:in|as on|as of|\\(in|\\(years)(?: \\w+)?|how old are you|(?:aapki|apni|aap ki) (?:umar|umr|age)|(?:आपकी|छात्र की|बच्चे की) (?:आयु|उम्र)'),
    ],
  },
  {
    id: 'gender', label: 'Gender', labelHi: 'लिंग', sensitivity: 1,
    why: 'Gender is seldom needed to run an activity.',
    patterns: [w('genders?|male / female|m / f|pronouns?|ling|लिंग|पुरुष / महिला'), seg('sex')],
  },
  {
    id: 'maritalStatus', label: 'Marital status', labelHi: 'वैवाहिक स्थिति', sensitivity: 2,
    why: 'Marital status is private and is sometimes used to discriminate.',
    patterns: [w('marital status|(?:are you )?(?:married|unmarried)(?: / (?:un)?married)?|वैवाहिक स्थिति|विवाहित(?: / अविवाहित)?|shaadi ?shuda')],
  },
  {
    id: 'nationality', label: 'Nationality or domicile', labelHi: 'राष्ट्रीयता या मूल निवास', sensitivity: 1,
    why: 'Origin details matter only where an eligibility rule depends on them.',
    patterns: [w('nationality(?: or domicile)?|citizenship|domicile(?: (?:certificate|state))?|place of birth|birth ?place|राष्ट्रीयता(?: या मूल निवास)?|नागरिकता|मूल निवास(?: प्रमाण पत्र)?|जन्म ?स्थान')],
  },
  {
    id: 'motherTongue', label: 'Mother tongue', labelHi: 'मातृभाषा', sensitivity: 1,
    why: 'Mother tongue can hint at region or community.',
    patterns: [w('mother tongue|native language|matru?bhasha|मातृ ?भाषा')],
  },
  {
    id: 'photo', label: 'Photo of the person', labelHi: 'व्यक्ति की फोटो', sensitivity: 2,
    why: 'A face photo next to a name and phone number can be misused for fake profiles.',
    patterns: [
      w('photo of the person|(?:passport|stamp) ?size(?:d)?(?: (?:colou?r|recent))?(?: (?:photo(?:graph)?|picture|image|pic)s?)?|photographs?|selfies?|profile (?:photo|picture|pic|image)|head ?shot|(?:your|recent|student|students|candidate|candidates|participant|participants|applicant|applicants|clear|colou?r|own|childs?)(?: \\w+)? (?:photo|picture|pic)s?(?! of (?:the|your) (?!face))'),
      seg('(?:photos?|pic|picture)'),
      w('व्यक्ति की फोटो|(?:पासपोर्ट (?:साइज|आकार) (?:की )?)?(?:फोटो|तस्वीर|छायाचित्र)|apni photo'),
    ],
  },
  {
    id: 'signature', label: 'Signature', labelHi: 'हस्ताक्षर', sensitivity: 2,
    why: 'A signature image can be copied onto other documents.',
    patterns: [w('signatures?|hastakshar|हस्ताक्षर|sign here')],
  },
  {
    id: 'whatsapp', label: 'WhatsApp number', labelHi: 'व्हाट्सएप नंबर', sensitivity: 1,
    why: 'One contact number is enough for updates.',
    patterns: [w(`${WHATSAPP}(?: (?:mobile|contact|phone|मोबाइल))?(?: ${KA})? ${NUM}|(?:phone|mobile|contact) ${NUM}?\\s*\\(?${WHATSAPP}(?: only)?\\)?`), seg(WHATSAPP)],
  },
  {
    id: 'email', label: 'Email address', labelHi: 'ईमेल पता', sensitivity: 1,
    why: 'An email address is a contact channel that can be spammed if the sheet is shared.',
    patterns: [w(`(?:(?:college|school|university|institute|official|personal|work|office|कॉलेज) )?(?:${EMAIL}(?: (?:ids?|address(?:es)?|पता|आईडी|आई डी|एड्रेस))?|mail (?:ids?|address)|मेल (?:आईडी|आई डी))`)],
  },
  {
    id: 'phone', label: 'Phone number', labelHi: 'मोबाइल नंबर', sensitivity: 1,
    why: 'A phone number is a direct route to spam and scam calls if the sheet is shared.',
    patterns: [
      w(`${PHONE}(?:${KA} )?${NUM}(?: \\d)?|${NUM} (?:to|for) (?:call|contact)(?: you)?|contact (?:details|info(?:rmation)?)`),
      seg('phone|mobile|contact|mob|cell|telephone|फोन|मोबाइल|संपर्क'),
    ],
  },
  {
    id: 'pincode', label: 'PIN code', labelHi: 'पिन कोड', sensitivity: 1,
    why: 'A PIN code narrows down where someone lives.',
    patterns: [w('(?:area |postal )?pin ?code|zip ?code|postal code|(?:address|area) pin|पिन ?कोड')],
  },
  {
    id: 'address', label: 'Home address', labelHi: 'घर का पता', sensitivity: 2,
    why: 'A home address is a safety risk if the response sheet is shared.',
    patterns: [
      w(`(?:home|residential|residence|permanent|current|present|postal|mailing|correspondence|communication|delivery|shipping|billing|local|street|house|hostel|contact|full|complete)(?: (?:/|and|or|&)? ?(?:home|residential|permanent|postal|delivery|current|mailing))* address(?:es)?(?: (?:line|proof))?(?: \\d)?|address (?:line|proof)(?: \\d)?|proof of address|where do you live|house ?(?:no|number)|flat (?:no|number)|hostel (?:name|room|block)(?: (?:and|&|/) (?:hostel |room )?(?:name|number|no|block))*|room ${NUM}|live location|gps location|google maps? (?:link|location) of your (?:home|house)`),
      w('(?:ghar|aapka|apna|poora|pura|sthayi) (?:ka )?pata|(?:घर का|आपका|अपना|पूरा|स्थायी|वर्तमान|डाक का|निवास का|छात्र का) (?:पूरा )?पता'),
      seg('address(?:es)?|landmark|पता|निवास'),
    ],
  },
  {
    id: 'institution', label: 'College or school name', labelHi: 'कॉलेज या स्कूल का नाम', sensitivity: 1,
    why: 'The college helps group participants but also helps identify a person.',
    patterns: [
      w(`${COLLEGE}(?:\\s*(?:/|,|&|or|and|या|और)\\s*${COLLEGE})* (?:${KA} )?${NAAM}|names? of (?:your |the )?(?:last |previous |current )?${COLLEGE}(?:\\s*(?:/|,|&|or|and)\\s*(?:${COLLEGE}|organi[sz]ation))*|which ${COLLEGE}(?: \\S+){0,5}|(?:kaun ?sa|konsa) ${COLLEGE}|(?:previous|last) ${COLLEGE}(?: attended)?`),
      seg(`${COLLEGE}(?:\\s*/\\s*(?:${COLLEGE}|organi[sz]ation|company))*`),
    ],
  },
  {
    id: 'collegeId', label: 'Student or college ID', labelHi: 'छात्र या कॉलेज आईडी', sensitivity: 1,
    why: 'A college ID means little outside the college, which makes it a safer check.',
    patterns: [
      w(`(?:student|students|college|school|university|institute|erp)(?: or college)?(?: (?:id|identity))(?: card)?(?: ${NUM})?|roll ?${NUM}|enrol?l?ment (?:${NUM}|id)|(?:student |university |college )?(?:registration|reg|admission) ${NUM}|prn(?: ${NUM})?|usn(?: ${NUM})?|bonafide(?: certificate)?`),
      w(`रोल ?${NUM}|अनुक्रमांक|नामांकन ${NUM}|पंजीकरण ${NUM}|(?:छात्र|कॉलेज)(?: या कॉलेज)? (?:आईडी|आई डी|पहचान पत्र)`),
    ],
  },
  {
    id: 'governmentId', label: 'ID proof', labelHi: 'पहचान पत्र', sensitivity: 3,
    why: 'Copies of identity documents are the raw material of identity fraud.',
    patterns: [w(`(?:government|govt|valid|national|photo|any)?(?: (?:issued|approved|photo|valid))* ?(?:id|identity|identification) (?:proofs?|cards?|documents?|${NUM})|(?:government|govt)(?: (?:issued|approved|photo))* id|photo id|kyc(?: (?:documents?|details))?|पहचान (?:पत्र|प्रमाण)|पहचान का प्रमाण`)],
  },
  {
    id: 'marks', label: 'Marks or grades', labelHi: 'अंक या ग्रेड', sensitivity: 2,
    why: 'Academic results are private and can embarrass people if shared.',
    patterns: [
      w('[csg]{0,2}gpa|cpi|mark ?sheets?(?: \\w+)?|marks or grades|marks (?:obtained|secured|scored|percentage)|(?:10|12)(?:th)?(?: (?:standard|class|std|board))? (?:marks?|percentages?|percent|results?|grades?|scores?)|(?:x|xii|ssc|hsc|semester|sem|aggregate|academic|board|previous year|class|last exam|exam|overall)(?: \\w+)? (?:marks?|percentages?|percent|grades?|scores?|results?|performance)|(?:jee|neet|cet|gate|cat|cuet|entrance)(?: \\w+){0,2} (?:scores?|ranks?|marks|percentiles?)|(?:active |number of |any )?backlogs?|percentage of marks|percentile|transcripts?'),
      seg('marks|percentage|grades?'),
      w('अंक(?: या ग्रेड|पत्र| तालिका| प्रतिशत)?|प्राप्तांक|प्रतिशत|मार्कशीट'),
    ],
  },
  {
    id: 'resume', label: 'Resume / CV', labelHi: 'बायोडाटा / रिज्यूमे', sensitivity: 2,
    why: 'A CV bundles phone, address, history and often a photo in one file.',
    patterns: [w('(?:resume|cv)(?: / (?:cv|resume))? (?:link|upload|file|pdf|drive link)|curriculum vitae|bio ?data|बायो ?डाटा(?: / रिज्यूमे)?|रिज्यूमे|रिज़्यूमे'), seg('resume(?:\\s*/\\s*cv)?|cv(?:\\s*/\\s*resume)?')],
  },
  {
    id: 'portfolio', label: 'Portfolio or code profile', labelHi: 'पोर्टफोलियो या कोड प्रोफाइल', sensitivity: 1,
    why: 'A public work profile also reveals a person’s wider online identity.',
    patterns: [w('(?:github|git hub|gitlab|behance|dribbble|leet ?code|code ?forces|hacker ?rank|kaggle|code ?chef)(?: (?:/ )?(?:profile|links?|url|id|username|handle))*|portfolio(?: or code profile)?(?: (?:links?|website|url))?|personal website|पोर्टफोलियो(?: या कोड प्रोफाइल)?')],
  },
  {
    id: 'socialProfile', label: 'Social media profile', labelHi: 'सोशल मीडिया प्रोफाइल', sensitivity: 1,
    why: 'A social profile opens up someone’s friends, photos and opinions.',
    patterns: [w(`${SOCIAL}(?:\\s*/\\s*${SOCIAL})* (?:profiles?|ids?|handles?|links?|urls?|usernames?|accounts?|page|प्रोफाइल|आईडी|अकाउंट)(?: (?:links?|urls?|ids?))?`), seg(`${SOCIAL}(?:\\s*/\\s*${SOCIAL})*`)],
  },
  {
    id: 'city', label: 'City or district', labelHi: 'शहर या जिला', sensitivity: 1,
    why: 'A city is enough for planning travel or venues.',
    patterns: [
      w('city or district|home ?town|native (?:place|village)|place of residence|where are you from|(?:which|your) (?:city|town|state|district)(?: (?:do you live in|are you from))?|(?:शहर|जिला|जिले|गांव|गाँव|राज्य)(?: या जिला)?(?: का नाम)?|sheher|shahar'),
      seg('city|town|district|state|village|taluka|tehsil|location|locality|country|region'),
    ],
  },
  {
    id: 'courseYear', label: 'Course, branch or year', labelHi: 'कोर्स, शाखा या वर्ष', sensitivity: 1,
    why: 'Course details narrow down who a person is, but are routine for college activities.',
    patterns: [
      w('course, branch or year|कोर्स, शाखा या वर्ष|(?:year|semester) (?:of|/) (?:study|studying|graduation|passing|semester|year)|(?:graduation|passing|passout|current|academic) (?:year|semester|class)|(?:highest|educational|academic) qualifications?|which (?:year|class|semester|branch)(?: (?:are you|do you)(?: \\w+)?)?|(?:year|class|course|branch) (?:and|&|/) (?:branch|section|division|year|department|stream)|शैक्षणिक योग्यता'),
      seg('(?:college )?(?:course|branch|stream|department|dept|semester|sem|year|class|division|standard|std|degree|speciali[sz]ation|qualifications?|programme?)|कक्षा|शाखा|कोर्स|विभाग'),
    ],
  },
  {
    id: 'occupation', label: 'Occupation or job role', labelHi: 'व्यवसाय या पद', sensitivity: 1,
    why: 'Job details help identify a person and are rarely needed to take part.',
    patterns: [w(`occupations?(?: or job role)?|professions?|designation|job (?:title|role)|current (?:employer|role|job|company)|employee (?:id|code|${NUM})|(?:years of |work |past |total |relevant )+experience|vyavsay|व्यवसाय(?: या पद)?|पेशा|पदनाम`)],
  },
  {
    id: 'dietary', label: 'Food preference', labelHi: 'भोजन की पसंद', sensitivity: 1,
    why: 'Food choices can hint at religion or health, so ask only when serving food.',
    patterns: [w('(?:food|meal|lunch|dinner|dietary|diet) (?:preferences?|choices?|requirements?|restrictions?|options?|type)|veg ?(?:/|or) ?non ?veg(?:etarian)?|vegetarian(?: (?:/|or) non ?vegetarian)?|jain food|भोजन(?: की पसंद)?|खाने की पसंद|शाकाहारी(?: / मांसाहारी)?|khana (?:preference|pasand)')],
  },
  {
    id: 'name', label: 'Name', labelHi: 'नाम', sensitivity: 1,
    why: 'A name identifies the person directly.',
    patterns: [
      w(`(?:first|last|middle|sur|nick|legal|maiden) ?names?|full names?|${WHO}(?: \\d)?(?: ${KA})? (?:full |first |last |पूरा )?(?:names?|naam|nam|नाम)(?: ${KA})?|names? of (?:the |your |each |all )?(?:team )?${WHO}|names? (?:as per|as on|in block|on certificate|for certificate|to be printed)(?: \\w+)*|(?:पूरा|शुभ) नाम|(?:pura|poora) naam|who are you|good name`),
      seg('names?|naam|नाम'),
    ],
  },
  {
    id: 'freeText', label: 'Free-text answer', labelHi: 'खुले उत्तर', sensitivity: 1,
    why: 'People often type personal details into open boxes without being asked.',
    patterns: [
      w('free ?text answers?|anything else|any(?: other| additional| more)? (?:comments?|suggestions?|remarks?|feedback|information|details|notes?|questions?|quer(?:y|ies))|(?:other|additional) (?:comments?|information|details|notes?|remarks?)|about (?:your ?self|you)|introduce your ?self|short bio|खुले उत्तर|सुझाव|टिप्पणी|अपने बारे में|apne baare? me(?:in)?|koi (?:sujhav|sawal)'),
      seg('comments?|suggestions?|feedback|remarks?|message|bio|quer(?:y|ies)'),
    ],
  },
];

export const TYPE_BY_ID = Object.freeze(Object.fromEntries(TYPES.map((t) => [t.id, t])));

/** Types worth flagging from a question's help text, e.g. title "ID" with help "Upload Aadhaar card". */
export const STRONG_IDS = new Set(['aadhaar', 'pan', 'voterId', 'passport', 'drivingLicence', 'rationCard', 'governmentId', 'bankAccount', 'password', 'biometric']);

/** Answer options that reveal the question when its title is vague. */
export const OPTION_HINTS = [
  { id: 'caste', re: /^(?:general|gen|open|sc|st|obc|ews|obc ncl|nt|vjnt|sc \/ st|sc\/st|unreserved|ur|सामान्य|अनुसूचित जाति|अनुसूचित जनजाति|ओबीसी)(?:\s*\(.*\))?$/u, min: 2, strong: /^(?:sc|st|obc|ews|obc ncl|sc\/st|sc \/ st|अनुसूचित जाति|अनुसूचित जनजाति|ओबीसी)/u },
  { id: 'gender', re: /^(?:male|female|man|woman|non binary|transgender|पुरुष|महिला|स्त्री)$/u, min: 2 },
  { id: 'bloodGroup', re: /^(?:a|b|ab|o) ?(?:\+|−|\+ve|ve|positive|negative|\+ ve)$/u, min: 2 },
  { id: 'religion', re: /^(?:hindu|hinduism|muslim|islam|christian|christianity|sikh|sikhism|buddhist|buddhism|jain|jainism|parsi|हिंदू|हिन्दू|मुस्लिम|सिख|ईसाई|जैन|बौद्ध)$/u, min: 2 },
  { id: 'maritalStatus', re: /^(?:married|unmarried|single|divorced|widowed|विवाहित|अविवाहित)$/u, min: 2, strong: /^(?:married|unmarried|divorced|widowed|विवाहित|अविवाहित)/u },
  { id: 'dietary', re: /^(?:veg|non ?veg|vegetarian|non ?vegetarian|jain|vegan|शाकाहारी|मांसाहारी)$/u, min: 2, strong: /veg|शाकाहारी/u },
];
