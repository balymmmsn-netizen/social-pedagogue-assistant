# Architecture

A static web page with a local journal. There is no server, and the website runs the files of this repository as they are. A school can keep a copy that works for years.

```mermaid
flowchart LR
  subgraph Logic["Logic, tested in Node.js"]
    calendar[calendar.js<br>dates, quarters]
    catalogue[catalogue.js<br>activities, rules]
    model[model.js<br>journal, totals, plan]
    reports[reports.js<br>report description]
    docx[docx.js<br>Word files]
    i18n[i18n.js + locales]
  end
  subgraph Browser
    store[store.js<br>local storage]
    views[views.js<br>HTML]
    app[app.js<br>state, events]
  end
  calendar --> model
  catalogue --> model
  model --> reports
  model --> store
  reports --> views
  i18n --> views
  reports --> docx
  store --> app
  views --> app
  docx --> app
```

| File | Responsibility |
| --- | --- |
| `js/calendar.js` | Dates as text, school years, quarters and breaks |
| `js/catalogue.js` | Activities, categories, plan sections and counting rules in three languages |
| `js/model.js` | Validation, version 1 files, totals, progress, merging, CSV, sample data |
| `js/reports.js` | One description of a report for the screen, paper, clipboard and Word |
| `js/docx.js` | Writes `.docx` files without a library |
| `js/i18n.js`, `js/locales/` | Interface texts, plurals, numbers and dates |
| `js/store.js` | Reads and writes local storage, notices changes from another tab |
| `js/views.js` | Turns state into HTML |
| `js/app.js` | State, buttons, forms, downloads |
| `sw.js` | Keeps the app's own files for offline use |
| `tools/` | Local server, single-file build, pictures, generated documentation |
| `download/` | The whole app in one HTML file, made by `tools/build.mjs` |

## Decisions

**Plain scripts instead of modules or a framework.** Browsers block JavaScript modules in files opened from a folder. Plain scripts let `index.html` and the single-file version open with a double click.

**No free text.** A note field would be convenient, and sooner or later it would hold a child's name. The data model has no place for one, and validation refuses unknown fields.

**Codes instead of labels.** The journal stores `home-visit`, never the translated name. Changing the language or improving a translation does not touch the data.

**One description for all outputs.** The screen, the printed page and the Word file are drawn from the same object. A test compares the Word table with the page.

**Immutable journal.** Every change creates a new journal, which is validated before it is saved. If saving fails, the old journal stays.

## Supported browsers

Chrome and Edge 109 or newer, Firefox 115 or newer, Safari 15.4 or newer. Chrome 109 and Firefox 115 are the last versions for Windows 7, which some school computers still run. Automated tests use current versions of the three engines. The older versions have not been tested.
