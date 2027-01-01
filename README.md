# Social Pedagogue Assistant

**English** | [Қазақша](README.kk.md) | [Русский](README.ru.md)

An open, offline journal for school social pedagogues. It records activities, compares them with the annual plan and writes Word reports in Kazakh, Russian and English. It never asks for a name, and nothing leaves the browser.

**[Open the journal](https://balymmmsn-netizen.github.io/social-pedagogue-assistant/)** or [download it as one file](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/releases/latest/download/social-pedagogue-assistant.html) for a computer without internet.

[![Tests](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/actions/workflows/test.yml/badge.svg)](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/actions/workflows/test.yml)

![Overview with the school-year strip, totals by category and progress against the plan](docs/images/overview-en.png)

## The problem it solves

Every school social pedagogue in Kazakhstan keeps an annual work plan in a form set by [Order No. 130](https://adilet.zan.kz/rus/docs/V2000020317), and then has to show what was done. This journal keeps the plan and the record of the work in one place. A quarterly report becomes a download instead of a recount.

## What it does

- **Journal.** An entry is a date, an activity and a number of participants. Thirty activities draw on the official [duties of a social pedagogue](https://adilet.zan.kz/rus/docs/V090005750_), and each one shows [how to count it](docs/activities.md).
- **School-year strip.** One control shows the whole year and selects a month, a quarter or the year. Quarter dates for 2026–2027 follow Order No. 213-НҚ and can be changed.
- **Annual plan.** Targets by quarter under the six sections of the official form, with live progress. The plan downloads as a Word document in that form.
- **Reports.** A month, a quarter, a school year or any dates, grouped by category or by plan section. Word, print, plain text and CSV.
- **Offline.** It installs on a phone or computer and opens without internet. A single HTML file works from a USB stick.
- **Three languages.** The same entries can be read and reported in Kazakh, Russian or English.

<p><img src="docs/images/plan-en.png" width="74%" alt="Annual plan with targets and results by quarter"> <img src="docs/images/phone-en.png" width="24%" alt="The journal on a phone with the second quarter selected"></p>

## Private by design

- There are no free-text fields, so there is nowhere to type a child's name, an ID number or a diagnosis.
- The page forbids itself to contact any server (`connect-src 'none'`). There are no accounts, cookies, analytics or external fonts.
- Entries stay in the browser. Backups are files that only the user saves. They are not encrypted.

[Privacy and security](docs/privacy.md) explains what this protects against and what it does not.

## Status and limits

Version 2 is a first public version. **No school has evaluated it yet.** The [pilot protocol](docs/pilot.md) describes how to do that with fictional data.

- This is an independent project, not a system of the Ministry of Education. Check reports against the form your school uses.
- Order No. 130 names the sections of the plan but not the activities. Placing activities in sections is our reading.
- Attendance is not the number of people. The journal cannot tell one person from another, on purpose.
- Automated checks cover accessibility. Testing with people who use screen readers is still to come.

The [standards self-assessment](docs/standards.md) lists what is met, what is partly met and what is missing.

## Documentation

| | |
| --- | --- |
| [Activities and counting rules](docs/activities.md) | All activities in three languages, with codes and plan sections |
| [Method](docs/method.md) | How totals, attendance and progress are calculated |
| [Data format](docs/data-format.md) | Backup and CSV files, [JSON Schema](schema/journal.schema.json) |
| [Privacy and security](docs/privacy.md) | What is stored, risks and advice |
| [Accessibility](docs/accessibility.md) | Target, checks and known gaps |
| [Standards](docs/standards.md) | Self-assessment against the Digital Public Goods Standard |
| [Architecture](docs/architecture.md) | How the code is organised |
| [Pilot protocol](docs/pilot.md) | How a school can evaluate the journal |

## Development

The app is plain HTML, CSS and JavaScript. It has no runtime dependencies and no build step. Node.js 22 or newer runs the tools.

```sh
npm start               # http://127.0.0.1:8080
npm test                # logic, translations, Word files, documentation
npm install && npx playwright install
npm run test:browser    # Chrome, Firefox, Safari engine and two phone sizes
```

You can also open `index.html` directly. See [CONTRIBUTING.md](CONTRIBUTING.md) to suggest an activity, improve a translation or change the code. No programming is needed for the first two.

## People

**[Balnur Sydyk](https://github.com/balymmmsn-netizen)** started the project and maintains it. She works as a social pedagogue in a school in Kazakhstan and has a background in social services. She is open to coordinating pilots in education, social protection and digital public services. [Propose a pilot](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/issues/new?template=pilot.yml).

Parts of the code and documentation were written with AI assistants. Commits name them, and automated tests check the result.

Released under the [MIT License](LICENSE). The Golos Text typeface is under the [SIL Open Font License](assets/fonts/OFL.txt). To cite the project, use [CITATION.cff](CITATION.cff).
