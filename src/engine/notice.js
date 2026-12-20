import { PURPOSE_BY_ID } from './purposes.js';

/** One line of user text, with no brackets (they mark unfilled blanks in a notice). */
const clean = (value) =>
  String(value ?? '').replace(/\s+/g, ' ').replace(/\[/g, '(').replace(/\]/g, ')').trim();

const endStop = (text, stop) => (/[.!?।]$/u.test(text) ? text : text + stop);

/**
 * Text for a consent notice that lists exactly the personal data in the audited form.
 * Anything the organiser has not filled in is left as a [placeholder] and its
 * detail key is returned in `missing`.
 *
 * @param {object} audit AuditResult, normally dietForm(...).audit
 * @param {{orgName?:string,purposeText?:string,retentionDays?:number|string,withdrawContact?:string,grievanceContact?:string,minorsPossible?:boolean}} details
 * @param {'en'|'hi'} lang
 * @returns {{text:string, missing:string[]}}
 */
export function generateNotice(audit, details = {}, lang = 'en') {
  const hi = lang === 'hi';
  const missing = [];
  const fill = (key, value, blankEn, blankHi) => {
    if (value) return value;
    if (!missing.includes(key)) missing.push(key);
    return `[${hi ? blankHi : blankEn}]`;
  };

  const purposeDef = PURPOSE_BY_ID[audit.purposeId] ?? PURPOSE_BY_ID.other;
  const days = Number(details.retentionDays);
  const org = fill('orgName', clean(details.orgName), 'name of your organisation', 'आपकी संस्था का नाम');
  const purpose = fill('purposeText', clean(details.purposeText) || (hi ? purposeDef.defaultPurposeHi : purposeDef.defaultPurpose),
    'exactly what you will use the data for', 'डेटा का सटीक उपयोग');
  const period = fill('retentionDays', Number.isFinite(days) && days > 0 ? String(Math.ceil(days)) : '', 'number', 'संख्या');
  const withdraw = fill('withdrawContact', clean(details.withdrawContact), 'email or phone for withdrawing consent', 'सहमति वापस लेने के लिए ईमेल या फोन');
  const grievance = fill('grievanceContact', clean(details.grievanceContact), 'name and contact for data complaints', 'डेटा शिकायत के लिए नाम और संपर्क');
  const minors = Boolean(details.minorsPossible ?? audit.minorsPossible);
  const formTitle = clean(audit.form.title);

  const items = audit.fields.filter((f) => f.types.length).map((f) => {
    const label = f.types.map((t) => (hi ? t.labelHi : t.label)).join(', ');
    const title = clean(f.question.title);
    const optional = f.question.required === false ? (hi ? ' (वैकल्पिक)' : ' (optional)') : '';
    const same = !title || title.toLowerCase() === label.toLowerCase();
    return `- ${label}${optional}${same ? '' : hi ? ` – प्रश्न: "${title}"` : ` – question: "${title}"`}`;
  });
  const hasOtherQuestions = audit.fields.some((f) => !f.types.length);

  if (!items.length) {
    return {
      text: hi
        ? `डेटा सूचना${formTitle ? ` – ${formTitle}` : ''}\n\nहमें इस फॉर्म में व्यक्तिगत डेटा माँगने वाला कोई प्रश्न नहीं मिला। कृपया उत्तरों में अपना नाम, फोन नंबर या अन्य निजी जानकारी न लिखें।`
        : `Data notice${formTitle ? ` – ${formTitle}` : ''}\n\nWe found no question on this form that asks for personal data. Please do not write your name, phone number or other personal details in your answers.`,
      missing: [],
    };
  }

  const lines = hi
    ? [
        `डेटा संरक्षण सूचना और सहमति${formTitle ? ` – ${formTitle}` : ''}`,
        '',
        `यह फॉर्म ${org} की ओर से है।`,
        '',
        '1. हम कौन सा व्यक्तिगत डेटा लेते हैं',
        ...items,
        ...(hasOtherQuestions ? ['इस फॉर्म के बाकी प्रश्नों के आपके उत्तर भी इसी जानकारी के साथ रखे जाएँगे।'] : []),
        '',
        '2. हम यह डेटा क्यों लेते हैं',
        endStop(purpose, '।'),
        'हम इस डेटा का उपयोग किसी और काम के लिए नहीं करेंगे।',
        '',
        '3. हम डेटा कब तक रखेंगे',
        `यह उद्देश्य पूरा होने के ${period} दिनों के भीतर हम आपका डेटा मिटा देंगे, जब तक कि कोई कानून हमें इसे अधिक समय तक रखने के लिए बाध्य न करे।`,
        '',
        '4. सहमति वापस लेना',
        `आप अपनी सहमति कभी भी उतनी ही आसानी से वापस ले सकते हैं जितनी आसानी से आपने दी थी। इसके लिए संपर्क करें: ${withdraw}`,
        'सहमति वापस लेने के बाद हम उचित समय के भीतर आपके डेटा का उपयोग बंद कर देंगे और उसे मिटा देंगे, जब तक कि कोई कानून उसे रखने की माँग न करे। सहमति वापस लेने से पहले आपके डेटा के जो उपयोग हुए, उनकी वैधता पर इसका असर नहीं पड़ेगा।',
        '',
        '5. आपके अधिकार और शिकायत',
        'आप हमसे पूछ सकते हैं कि हमारे पास आपका कौन सा डेटा है। आप उसे ठीक करवा सकते हैं या मिटवा सकते हैं। आप किसी व्यक्ति को नामित भी कर सकते हैं जो आपकी मृत्यु या अक्षमता की स्थिति में आपके अधिकारों का उपयोग करे।',
        `अपने अधिकारों का उपयोग करने या डेटा से जुड़ी शिकायत के लिए संपर्क करें: ${grievance}`,
        'हम अधिक से अधिक 90 दिनों के भीतर शिकायत का उत्तर देंगे।',
        'यदि आप हमारे उत्तर से संतुष्ट नहीं हैं, तो आप भारतीय डेटा संरक्षण बोर्ड में शिकायत कर सकते हैं।',
        '',
        ...(minors
          ? [
              '6. 18 वर्ष से कम आयु के प्रतिभागी',
              'यदि आपकी आयु 18 वर्ष से कम है, तो अभी यह फॉर्म न भरें। पहले आपके माता-पिता या कानूनी अभिभावक को हमें अपनी सहमति देनी होगी, और हम जाँचेंगे कि सहमति देने वाला व्यक्ति वयस्क है।',
              `माता-पिता या अभिभावक संपर्क करें: ${withdraw}`,
              '',
            ]
          : []),
        'सहमति',
        `☐ मैंने यह सूचना पढ़ ली है। मैं ऊपर बताए गए उद्देश्य के लिए ऊपर सूचीबद्ध व्यक्तिगत डेटा के उपयोग की सहमति ${org} को देता/देती हूँ।`,
      ]
    : [
        `Data protection notice and consent${formTitle ? ` – ${formTitle}` : ''}`,
        '',
        `This form is from ${org}.`,
        '',
        '1. Personal data we collect',
        ...items,
        ...(hasOtherQuestions ? ['Your answers to the other questions on this form are kept together with these details.'] : []),
        '',
        '2. Why we collect this data',
        endStop(purpose, '.'),
        'We will not use this data for anything else.',
        '',
        '3. How long we keep it',
        `We will delete your data within ${period} days after this purpose is complete, unless a law requires us to keep it longer.`,
        '',
        '4. Withdrawing your consent',
        `You can withdraw your consent at any time, as easily as you gave it. To do this, contact: ${withdraw}`,
        'We will then stop using your data and delete it within a reasonable time, unless a law requires us to keep it. Withdrawing does not affect the legality of how we used your data before that.',
        '',
        '5. Your rights and complaints',
        'You can ask us what data we hold about you. You can ask us to correct it or delete it. You can also name a person to use these rights for you if you die or become unable to use them.',
        `To use your rights or make a complaint about your data, contact: ${grievance}`,
        'We will answer a complaint within 90 days at most.',
        'If you are not satisfied with our answer, you can complain to the Data Protection Board of India.',
        '',
        ...(minors
          ? [
              '6. If you are under 18',
              'Please do not fill in this form yet. Your parent or lawful guardian must first give us their consent, and we will check that the person giving it is an adult.',
              `Parents and guardians can contact: ${withdraw}`,
              '',
            ]
          : []),
        'Consent',
        `☐ I have read this notice. I consent to ${org} using the personal data listed above for the purpose stated above.`,
      ];

  return { text: lines.join('\n'), missing };
}
