# Data format

## Backup (JSON)

A backup holds the whole journal in one UTF-8 file. The structure is described in [`schema/journal.schema.json`](../schema/journal.schema.json).

```json
{
  "schema": "social-pedagogue-assistant/2",
  "records": [
    {"id": "3f9a1c0b7d24e586", "date": "2026-12-10", "activity": "home-visit", "group": "parents", "count": 2},
    {"id": "a07be2915c3d4f68", "date": "2026-12-11", "activity": "data-analysis", "group": null, "count": 0}
  ],
  "plans": {"2026": {"home-visit": [3, 3, 4, 2]}},
  "calendars": {}
}
```

| Field | Meaning |
| --- | --- |
| `id` | A random number that separates one entry from another. It is not linked to a person. |
| `date` | ISO 8601 date |
| `activity`, `group` | Codes from [Activities and counting rules](activities.md) |
| `count` | Number of participants. Zero only for desk work, where `group` is `null`. |
| `plans` | Targets for quarters 1 to 4, by the year in which the school year starts |
| `calendars` | Quarter dates, kept only if the user has changed them |

The app refuses a file with any other field. This keeps names and notes out of backups, also by accident.

**Merging.** Opening a backup can replace the journal or add only the entries it lacks. Entries are compared by `id`. If both copies hold the same entry, the one already in the browser stays.

## Table (CSV)

CSV files open in Excel, LibreOffice and Google Sheets. They are UTF-8 with a byte order mark, a semicolon between columns and one row per entry. Column names and labels follow the chosen language. The last columns are the plan section, the activity code and the source, which separates sample data from a real journal. Dates are ISO 8601 in English and DD.MM.YYYY in Kazakh and Russian.

## Versions

| Schema | App | Notes |
| --- | --- | --- |
| `social-pedagogue-assistant/1` | 1.0 and 1.1 | Positions instead of codes. Version 2 opens these files. |
| `social-pedagogue-assistant/2` | 2.0 | Codes, plans and calendars |

Codes are permanent. A published code is never renamed, reused or removed, and a test checks this. A change that older apps could not read needs a new schema number and a converter.
