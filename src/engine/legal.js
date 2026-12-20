/**
 * Legal references used by the app. Every entry was checked against the text
 * of the Act and the notified Rules; see LEGAL_SOURCES.md for source URLs.
 * The `text` values are short paraphrases, not quotations.
 */
const ref = (cite, text) => Object.freeze({ cite, text });

export const REFS = Object.freeze({
  necessary: ref(
    'DPDP Act 2023, s. 6(1)',
    'Consent covers only the personal data that is necessary for the stated purpose.',
  ),
  notice: ref(
    'DPDP Act 2023, s. 5(1)',
    'A request for consent must come with a notice of the personal data, the purpose, how to use your rights and how to complain to the Board.',
  ),
  itemised: ref(
    'DPDP Rules 2025, r. 3(b)(i)',
    'The notice must include an itemised description of the personal data.',
  ),
  purpose: ref(
    'DPDP Rules 2025, r. 3(b)(ii)',
    'The notice must state the specified purpose and what the processing is for.',
  ),
  erase: ref(
    'DPDP Act 2023, s. 8(7)',
    'Personal data must be erased once consent is withdrawn or the purpose is over, unless a law requires it to be kept.',
  ),
  minRetention: ref(
    'DPDP Rules 2025, r. 8(3)',
    'An organisation must keep personal data and processing logs for at least one year for the purposes in the Seventh Schedule, which are uses by the State. The duty is on the organisation holding the data: the Rules’ own example is an e-book platform that must keep order details for a year even if the customer deletes the account.',
  ),
  withdraw: ref(
    'DPDP Act 2023, s. 6(4)',
    'People can withdraw consent at any time, as easily as they gave it.',
  ),
  withdrawNotice: ref(
    'DPDP Rules 2025, r. 3(c)',
    'The notice must say how to withdraw consent, use rights and complain to the Board.',
  ),
  contact: ref(
    'DPDP Act 2023, s. 6(3)',
    'A consent request must be in plain language and give contact details of a person who answers for the organisation.',
  ),
  grievance: ref(
    'DPDP Act 2023, s. 13(1)',
    'People have the right to a readily available way to raise a grievance.',
  ),
  grievanceTime: ref(
    'DPDP Rules 2025, r. 14(3)',
    'Grievances must be answered within a reasonable period of at most ninety days.',
  ),
  child: ref(
    'DPDP Act 2023, s. 9(1)',
    "A parent's or lawful guardian's verifiable consent is needed before processing a child's personal data.",
  ),
  childAge: ref('DPDP Act 2023, s. 2(f)', 'A child is anyone who has not completed eighteen years.'),
  childVerify: ref(
    'DPDP Rules 2025, r. 10(1)',
    'The organisation must check that the person giving parental consent is an identifiable adult.',
  ),
});

/** Plain-language warning to show next to the "delete after N days" field. */
export const RETENTION_CAUTION =
  'Check before you promise to delete data in less than one year. Rule 8(3) of the DPDP Rules 2025 tells organisations to keep personal data and logs for at least one year, so that government bodies can use them where the law allows. The Rules’ own example is an ordinary e-book shop, so a club or small shop may be covered too. It is unclear how this fits with the duty to delete data once it is no longer needed. The rule starts around 13 May 2027.';

/** When the cited duties start to apply. Shown in the report. */
export const COMMENCEMENT_NOTE =
  'The notice, consent, erasure, children and grievance duties cited here start eighteen months after the November 2025 gazette notification, that is, around 13 May 2027. Until then, treat this as preparation.';

export const DISCLAIMER = 'Draft guidance, not legal advice.';
