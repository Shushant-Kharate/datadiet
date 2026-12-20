# DataDiet

Audit a Google Form for personal data it does not need, get a slimmer version, and generate a consent notice (English and Hindi) that matches it.

**Live:** https://datadiet-mu.vercel.app ([sample audit](https://datadiet-mu.vercel.app/?demo=1))

Built for DevSprint 2027 (IBM User Group Jalandhar), Cybersecurity track.

> Draft guidance, not legal advice.

## The problem

College clubs, coaching classes, NGOs and small shops in India collect personal data through Google Forms. An event registration will often ask for an Aadhaar number, a full date of birth and a parent's phone number without saying why, for how long, or how to withdraw.

The Digital Personal Data Protection (DPDP) Act 2023 and the DPDP Rules 2025 ask for a clear notice and for collecting only what the purpose needs. The main duties start around May 2027. The people running these forms are rarely lawyers.

The free notice generators we looked at start from what the owner says they collect. DataDiet starts from the form itself.

## What it does

1. **Reads the form** from a public Google Form link, pasted questions, or the header row of a response sheet (CSV).
2. **Recognises personal data** with a dictionary of 55 data types, including Aadhaar, PAN, APAAR, voter ID, UPI, caste/category and parent details, in English and common Hindi/Hinglish wording.
3. **Compares it with the purpose** you pick and flags what that purpose does not need, with a reason, a safer alternative and a legal reference.
4. **Scores it** from 0 (low risk) to 100 (high risk).
5. **Puts it on a diet:** the original and slimmed form side by side, with both scores.
6. **Writes the notice** in English and Hindi, listing the personal data that remains.
7. **Exports a report** as Markdown or a printable page.

Try it with the built-in samples, or add `?demo=1` to the address.

## Privacy

- Pasted questions and CSV files are handled in your browser. Only the CSV header row is kept.
- A form link is sent to our one server function, which fetches the public form and returns its questions. We store nothing, but the hosting provider's request logs may include the link.
- No analytics, no cookies, no third-party requests.

## How the score works

Score = min(70, field points) + notice points.

| Status | Low sensitivity | Medium | High |
|---|---|---|---|
| Not needed | 5 | 12 | 30 |
| Review | 1 | 4 | 10 |
| OK | 0 | 0 | 3 |

Points for "not needed" and "review" are halved when the question is optional. Up to 30 notice points are added for missing notice items. 0-24 is green, 25-59 amber, 60-100 red. These weights are our own design; the Act does not define a score.

## Tech

Vite, vanilla JavaScript, one Vercel function, Vitest. No database, no API keys, no AI model: the same form always gives the same result.

```
api/            form fetch (host allowlist, redirect checks, time and size limits) and parser
src/engine/     dictionary, purpose matrix, scoring, notices, report, legal references
src/input/      paste, CSV and link input, sample forms
src/ui/         interface
tests/          unit tests
```

## Run it

```
npm install
npm run dev
npm test
```

## Accuracy, honestly

A separate test pass wrote 136 new question titles without looking at the dictionary. The classifier got 122 right (89.7%): 71 of 74 ordinary titles and 51 of 62 deliberately tricky ones. Several of those misses were fixed afterwards, so the figure describes the version before the fixes. We wrote the titles ourselves (with AI assistance), so expect lower accuracy on real forms.

## Limits

- It matches keywords, so unusual wording, heavy misspellings and other Indian languages can be missed.
- Which fields a purpose "needs" is our judgement. The Act has no such list.
- The notice check looks for topics in the form's title, description and section text, not legal sufficiency. It cannot see images or linked documents.
- Rule 8(3) of the 2025 Rules sets a one-year minimum for keeping some data. How that fits with early deletion is unclear, so the app shows a caution next to the retention field.
- Private forms cannot be fetched; paste the questions instead. Google's page format is undocumented and could change.
- Legal sources and open points: [src/engine/LEGAL_SOURCES.md](src/engine/LEGAL_SOURCES.md).

## Credits

Built by Shushant Kharate with AI coding assistance (Claude Code). All sample forms and organisations are invented.

## License

MIT
