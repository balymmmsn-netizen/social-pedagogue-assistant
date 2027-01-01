# Privacy and security

Social pedagogues work with children in difficult situations. The safest record of a child is one that was never made, so the journal is built to work without personal data.

## What is stored

| Data | Where | Who can see it |
| --- | --- | --- |
| Entries: date, activity, type of group, number of participants | Local storage of one browser | Anyone who opens that browser profile |
| Annual targets and quarter dates | The same place | The same people |
| Language and the date of the last backup | The same place | The same people |
| Backups, Word and CSV files | Where the user saves them | Anyone with access to the files |

The project has no server. The maintainers cannot see, restore or delete anyone's journal. The website is served by GitHub Pages, and GitHub may log the address of visitors under its own privacy statement. After installation, or with the single-file version, the journal opens without contacting GitHub.

## How the design protects people

- **No free text.** Every field is a date, a choice from a list or a number. A name, an ID number, an address or a diagnosis cannot be entered.
- **No network access.** The content security policy of the page sets `connect-src 'none'` and `form-action 'none'`, so the browser itself refuses to send entries with ordinary web requests.
- **No third parties.** There are no analytics, cookies, external fonts or libraries. Automated tests fail if the page requests anything from another address.
- **Strict files.** A backup with an unknown field is refused.

## What it does not protect against

| Risk | What to do |
| --- | --- |
| Someone uses your unlocked phone or computer | Lock the device. Do not keep the journal on a shared computer. |
| A backup is lost or sent to the wrong person | Backups are not encrypted. Keep them where you keep work documents. |
| The browser is cleared or the phone breaks | Save a backup once a week. The journal reminds you after ten new entries. |
| Small numbers point to one person | See below |
| A malicious browser extension | Use a browser profile without extensions you do not know |
| A changed copy of the app | Open the official address or download the file from the releases page, where a checksum is published |

**Small numbers.** "Home visit, 12 December, 2 participants" names nobody, but in a small village people may know whose home it was. Share monthly or quarterly totals, not the list of entries. Look at categories with one or two activities before you publish a report.

## Legal notes

The journal is designed to hold no personal data in the sense of Kazakhstan's Law No. 94-V "On Personal Data and Their Protection" or the EU's GDPR. Small numbers can change that in a particular case. A school that adopts the journal should decide for itself, with its own rules on documents and retention. This page is not legal advice.

The journal does not replace case files, the National Educational Database or any report that the law requires.

## Reporting a security problem

See [SECURITY.md](../SECURITY.md).
