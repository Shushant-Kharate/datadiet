/**
 * Purpose -> necessary fields.
 *
 * need:  normally required for this purpose -> status "ok"
 * maybe: fair only under the stated condition -> status "review"
 * anything not listed -> status "excess"
 *
 * This matrix is our own judgement of what is "necessary" in the sense of
 * DPDP Act s. 6(1). The Act does not contain such a list.
 */

const FREE = 'Add a line asking people not to write personal details here.';
const STATS = 'Keep it only if you will really compare answers by this, and let people skip it.';
const OTHER = 'We cannot tell without a specific purpose. Keep it only if you can say in one sentence why you need it.';

export const PURPOSES = [
  {
    id: 'event', label: 'Event registration', labelHi: 'कार्यक्रम पंजीकरण',
    phrase: 'registering people for an event',
    defaultPurpose: 'To register you for the event, manage entry and send you updates about it.',
    defaultPurposeHi: 'कार्यक्रम के लिए आपका पंजीकरण करना, प्रवेश की व्यवस्था करना और आपको उससे जुड़ी सूचनाएँ भेजना।',
    need: ['name', 'email', 'phone', 'whatsapp', 'collegeId', 'institution', 'courseYear', 'ageGroup', 'payment', 'dietary', 'accessNeeds'],
    maybe: {
      age: 'Keep it only if the event has an age rule.',
      gender: 'Keep it only if you need it for separate contests or stay arrangements.',
      city: 'Keep it only if you plan travel or stay.',
      occupation: 'Keep it only if entry depends on it.',
      emergencyContact: 'Keep it only for treks, trips, sports or overnight events.',
      upi: 'Keep it only if you will send refunds or prizes; better to ask winners later.',
      idLast4: 'Keep it only if entry checks need it.',
      freeText: FREE,
    },
  },
  {
    id: 'hackathon', label: 'Hackathon or contest', labelHi: 'हैकाथॉन या प्रतियोगिता',
    phrase: 'running a hackathon or contest',
    defaultPurpose: 'To register you and your team, run the contest and send you updates and results.',
    defaultPurposeHi: 'आपका और आपकी टीम का पंजीकरण करना, प्रतियोगिता कराना और आपको सूचनाएँ व परिणाम भेजना।',
    need: ['name', 'email', 'phone', 'whatsapp', 'collegeId', 'institution', 'courseYear', 'ageGroup', 'payment', 'dietary', 'accessNeeds', 'portfolio'],
    maybe: {
      age: 'Keep it only if the contest has an age rule.',
      gender: 'Keep it only for stay arrangements or a stated diversity prize.',
      city: 'Keep it only if you plan travel or stay.',
      occupation: 'Keep it only if eligibility depends on it.',
      resume: 'Keep it only if sponsors are hiring, and say so in the notice.',
      socialProfile: 'Keep it only if judges or recruiters will use it, and make it optional.',
      emergencyContact: 'Keep it only for overnight or in-person events.',
      idLast4: 'Keep it only if entry checks need it.',
      freeText: FREE,
    },
  },
  {
    id: 'scholarship', label: 'Scholarship or financial aid', labelHi: 'छात्रवृत्ति या आर्थिक सहायता',
    phrase: 'deciding on a scholarship',
    defaultPurpose: 'To check whether you are eligible for the scholarship, decide on your application and contact you about it.',
    defaultPurposeHi: 'छात्रवृत्ति के लिए आपकी पात्रता जाँचना, आपके आवेदन पर निर्णय लेना और उसके बारे में आपसे संपर्क करना।',
    need: ['name', 'email', 'phone', 'whatsapp', 'institution', 'courseYear', 'collegeId', 'marks', 'income', 'ageGroup', 'city', 'accessNeeds'],
    maybe: {
      caste: 'Fair if the scheme is reserved for certain categories; otherwise remove it.',
      religion: 'Fair only for a minority-community scheme; otherwise remove it.',
      disability: 'Fair if the scheme has a disability quota; otherwise remove it.',
      gender: 'Fair if the scheme is for a particular gender; otherwise remove it.',
      nationality: 'Fair if the scheme has a domicile rule.',
      dob: 'Fair if the scheme has an age limit.',
      age: 'Fair if the scheme has an age limit.',
      aadhaar: 'The full number is seldom needed to apply. If a rule requires it, check it once for selected students.',
      bankAccount: 'Needed only to pay the winners. Ask selected students later instead of every applicant.',
      upi: 'Needed only to pay the winners. Ask selected students later instead of every applicant.',
      parentName: 'Fair where family income is assessed.',
      parentPhone: 'Fair if the applicant is under 18 or cannot be reached directly.',
      parentOccupation: 'Fair where family income is assessed.',
      family: 'Fair where family income is assessed.',
      rationCard: 'Fair only if the scheme uses it as income proof; check it for shortlisted students.',
      address: 'City and PIN code usually do; take the full address only if you post documents.',
      pincode: 'Fair if the scheme covers certain areas.',
      apaar: 'Keep it only if you will use it to fetch academic records.',
      governmentId: 'Check it once for shortlisted students and do not keep a copy.',
      idLast4: 'Fair if you must match an applicant to an ID.',
      photo: 'Keep it only if someone will actually compare it with the applicant.',
      signature: 'A tick box is enough for an online form unless a rule asks for a signature.',
      occupation: 'Fair if working applicants are treated differently.',
      freeText: FREE,
    },
  },
  {
    id: 'internship', label: 'Internship or placement drive', labelHi: 'इंटर्नशिप या प्लेसमेंट अभियान',
    phrase: 'shortlisting people for an internship or job',
    defaultPurpose: 'To review your application for the internship or job and contact you about it.',
    defaultPurposeHi: 'इंटर्नशिप या नौकरी के लिए आपके आवेदन पर विचार करना और उसके बारे में आपसे संपर्क करना।',
    need: ['name', 'email', 'phone', 'whatsapp', 'resume', 'institution', 'courseYear', 'portfolio', 'occupation', 'ageGroup', 'accessNeeds'],
    maybe: {
      collegeId: 'Fair if the placement cell must match students to college records.',
      marks: 'Fair if there is a stated cut-off.',
      socialProfile: 'A professional profile such as LinkedIn is fair if optional; personal accounts are not.',
      gender: 'Keep it only for a stated diversity drive, and make it optional.',
      city: 'Fair if the job is tied to a place.',
      nationality: 'Fair if the job has a work-permit rule.',
      disability: 'Keep it only for reserved posts, and make it optional.',
      caste: 'Keep it only if reservation applies to the posts.',
      income: 'Expected pay can be discussed after shortlisting.',
      freeText: FREE,
    },
  },
  {
    id: 'admission', label: 'Admission or enrolment', labelHi: 'प्रवेश या नामांकन',
    phrase: 'admitting a student',
    defaultPurpose: 'To process your admission, keep the student record and contact you or your family about it.',
    defaultPurposeHi: 'आपके प्रवेश की प्रक्रिया पूरी करना, छात्र का रिकॉर्ड रखना और उसके बारे में आपसे या आपके परिवार से संपर्क करना।',
    need: ['name', 'email', 'phone', 'whatsapp', 'dob', 'ageGroup', 'gender', 'parentName', 'parentPhone', 'address', 'pincode', 'city', 'marks', 'photo', 'institution', 'courseYear', 'collegeId', 'nationality', 'emergencyContact', 'payment', 'accessNeeds'],
    maybe: {
      aadhaar: 'Ask for the full number only if a rule you can name requires it.',
      apaar: 'Fair if you will link academic records; say so in the notice.',
      caste: 'Fair if you apply reservation or must report it; let others skip it.',
      religion: 'Fair only for a minority quota or a report you must file; let others skip it.',
      disability: 'Fair for reserved seats or support; let others skip it.',
      health: 'Ask admitted students only, and only what staff must know.',
      bloodGroup: 'Ask admitted students only, if at all.',
      income: 'Fair only if you offer fee concessions.',
      parentOccupation: 'Keep it only if a report you must file asks for it.',
      motherTongue: 'Keep it only if a report you must file asks for it.',
      family: 'Fair only for a sibling quota or fee concession.',
      governmentId: 'Check it once and do not keep a copy.',
      idLast4: 'Fair if you must match a student to an ID.',
      signature: 'A tick box is enough for an online form unless a rule asks for a signature.',
      age: 'You do not need this if you already ask for date of birth.',
      occupation: 'Fair for courses meant for working people.',
      freeText: FREE,
    },
  },
  {
    id: 'survey', label: 'Survey or feedback', labelHi: 'सर्वेक्षण या प्रतिक्रिया',
    phrase: 'collecting opinions or feedback',
    defaultPurpose: 'To understand your feedback and improve what we do. We look at answers as a group.',
    defaultPurposeHi: 'आपकी प्रतिक्रिया को समझना और अपने काम को बेहतर बनाना। हम उत्तरों को समूह के रूप में देखते हैं।',
    need: ['ageGroup', 'courseYear', 'freeText'],
    maybe: {
      name: 'Most surveys work better without names. Keep it optional.',
      email: 'Keep it only if people want a reply or the results, and make it optional.',
      institution: STATS, city: STATS, pincode: STATS, gender: STATS, age: STATS, occupation: STATS,
      income: 'Use broad brackets, and keep it only if you will compare answers by income.',
      caste: 'Keep it only if this is the subject of the study, and never together with names.',
      religion: 'Keep it only if this is the subject of the study, and never together with names.',
      disability: 'Keep it only if this is the subject of the study, and never together with names.',
      health: 'Keep it only if this is the subject of the study, and never together with names.',
      privateLife: 'Keep it only if this is the subject of the study, and never together with names.',
      maritalStatus: STATS, motherTongue: STATS, family: STATS, dietary: STATS, accessNeeds: STATS, nationality: STATS,
    },
  },
  {
    id: 'shop', label: 'Shop order or loyalty programme', labelHi: 'दुकान का ऑर्डर या लॉयल्टी कार्यक्रम',
    phrase: 'taking orders or running a loyalty programme',
    defaultPurpose: 'To take your order or run your membership, and contact you about it.',
    defaultPurposeHi: 'आपका ऑर्डर लेना या आपकी सदस्यता चलाना, और उसके बारे में आपसे संपर्क करना।',
    need: ['name', 'phone', 'whatsapp', 'email', 'payment'],
    maybe: {
      address: 'Needed for home delivery only. Let others skip it.',
      pincode: 'Needed to check whether you deliver there.',
      city: 'Needed to check whether you deliver there.',
      ageGroup: 'Needed only if you sell age-restricted goods.',
      age: 'Needed only if you sell age-restricted goods.',
      upi: 'Needed only for refunds. Ask when a refund is due.',
      dietary: 'Fair for food orders.',
      freeText: FREE,
    },
  },
  {
    id: 'volunteer', label: 'Volunteer or member sign-up', labelHi: 'स्वयंसेवक या सदस्य पंजीकरण',
    phrase: 'signing up volunteers or members',
    defaultPurpose: 'To sign you up as a volunteer or member, plan activities and contact you about them.',
    defaultPurposeHi: 'आपको स्वयंसेवक या सदस्य के रूप में जोड़ना, गतिविधियों की योजना बनाना और उनके बारे में आपसे संपर्क करना।',
    need: ['name', 'email', 'phone', 'whatsapp', 'city', 'ageGroup', 'institution', 'courseYear', 'collegeId', 'occupation', 'dietary', 'accessNeeds'],
    maybe: {
      emergencyContact: 'Fair for field work; not for online or desk roles.',
      age: 'Keep it only if roles have an age rule.',
      gender: 'Keep it only if you need it for team or stay planning.',
      bloodGroup: 'Fair for a blood-donor list; otherwise remove it.',
      pincode: 'Fair if you assign people to nearby areas.',
      resume: 'Fair only for roles that need specific skills.',
      portfolio: 'Fair only for roles that need specific skills.',
      socialProfile: 'Fair only for social media roles.',
      drivingLicence: 'Fair only for people who will drive for you. Check it in person instead of storing it.',
      vehicle: 'Fair only for people who will drive for you.',
      governmentId: 'Fair for work with children or at secure sites. Check it in person and do not keep a copy.',
      idLast4: 'Fair if you must match a volunteer to an ID.',
      photo: 'Fair only if you print photo badges.',
      freeText: FREE,
    },
  },
  {
    id: 'other', label: 'Something else', labelHi: 'कुछ और',
    phrase: 'the purpose you described',
    defaultPurpose: null,
    defaultPurposeHi: null,
    need: ['name', 'email', 'phone'],
    // every other type is "review", except these
    never: ['aadhaar', 'password', 'biometric'],
    maybeDefault: OTHER,
    maybe: { freeText: FREE },
  },
];

export const PURPOSE_BY_ID = Object.freeze(Object.fromEntries(PURPOSES.map((p) => [p.id, p])));

/** Safer questions to ask instead. `type` is what the new question will be classified as. */
const ASK = {
  collegeId: { title: 'Student or college ID number', titleHi: 'छात्र या कॉलेज आईडी नंबर', type: 'collegeId' },
  last4: { title: 'Last 4 digits of Aadhaar', titleHi: 'आधार के अंतिम 4 अंक', type: 'idLast4' },
  adult: { title: 'Are you 18 or older?', titleHi: 'क्या आपकी उम्र 18 साल या उससे अधिक है?', type: 'ageGroup', options: ['Yes', 'No'], optionsHi: ['हाँ', 'नहीं'] },
  ageGroup: { title: 'Age group', titleHi: 'आयु वर्ग', type: 'ageGroup', options: ['Under 18', '18 to 24', '25 to 34', '35 to 59', '60 or above', 'Prefer not to say'], optionsHi: ['18 से कम', '18 से 24', '25 से 34', '35 से 59', '60 या अधिक', 'नहीं बताना चाहते'] },
  city: { title: 'City or district', titleHi: 'शहर या जिला', type: 'city' },
  support: { title: 'Do you have any accessibility or support needs we should plan for?', titleHi: 'क्या आपको किसी विशेष सहायता की जरूरत है?', type: 'accessNeeds', required: false },
  emergency: { title: 'Emergency contact number (used only in an emergency)', titleHi: 'आपातकालीन संपर्क नंबर (केवल आपात स्थिति के लिए)', type: 'emergencyContact', required: false },
};
const IDS = ['aadhaar', 'pan', 'voterId', 'passport', 'drivingLicence', 'rationCard', 'governmentId', 'apaar'];
const forTypes = (types, ask) => Object.fromEntries(types.map((t) => [t, ask]));

const SWAPS = {
  event: { ...forTypes(IDS, ASK.collegeId), dob: ASK.adult, age: ASK.adult, health: ASK.support, disability: ASK.support },
  hackathon: { ...forTypes(IDS, ASK.collegeId), dob: ASK.adult, age: ASK.adult, address: ASK.city, pincode: ASK.city, health: ASK.support, disability: ASK.support, parentPhone: ASK.emergency },
  scholarship: { aadhaar: ASK.last4, address: ASK.city, health: ASK.support },
  internship: { dob: ASK.adult, age: ASK.adult, address: ASK.city, pincode: ASK.city, health: ASK.support },
  admission: { aadhaar: ASK.last4 },
  survey: { dob: ASK.ageGroup, age: ASK.ageGroup, address: ASK.city },
  shop: {},
  volunteer: { dob: ASK.adult, age: ASK.adult, address: ASK.city, health: ASK.support, disability: ASK.support, parentPhone: ASK.emergency },
  other: { aadhaar: ASK.last4 },
};

/** Advice when the field should simply go. */
const TIPS = {
  aadhaar: 'If you must check identity, look at any ID in person and do not record it.',
  photo: 'If you need a badge, print it without a photo.',
  bankAccount: 'If you must pay someone, ask that person later.',
  password: 'Remove it now.',
  parentPhone: 'Contact the participant directly.',
  phone: 'An optional email address is enough if people want a reply.',
};

/** Conditions that are the same for every purpose. */
const COMMON = {
  otherPerson: 'Keep it only if you will really contact this person, and make sure they know you have their details.',
};

/**
 * Judge one type for one purpose.
 * @returns {{status:'ok'|'review'|'excess', reason:string, ask:object|null}}
 */
export function judge(type, purposeId, minorsPossible = false) {
  const purpose = PURPOSE_BY_ID[purposeId] ?? PURPOSE_BY_ID.other;
  const { id, why } = type;
  if (purpose.need.includes(id)) {
    return { status: 'ok', reason: `Normally needed for ${purpose.phrase}.`, ask: null };
  }
  // A parent's details are the only practical way to ask for parental consent.
  if (minorsPossible && (id === 'parentName' || id === 'parentPhone')) {
    return {
      status: 'review',
      reason: 'Children may respond, so you may need this to get a parent’s consent. Ask only people under 18 to fill it in.',
      ask: null,
    };
  }
  const ask = SWAPS[purpose.id]?.[id] ?? null;
  const condition = purpose.maybe[id] ?? COMMON[id] ?? (purpose.maybeDefault && !purpose.never.includes(id) ? purpose.maybeDefault : null);
  if (condition) return { status: 'review', reason: `${condition} ${why}`, ask };
  const tip = !ask && TIPS[id] ? ` ${TIPS[id]}` : '';
  return { status: 'excess', reason: `Not needed for ${purpose.phrase}. ${why}${tip}`, ask };
}
