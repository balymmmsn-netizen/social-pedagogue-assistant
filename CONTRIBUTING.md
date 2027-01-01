# Жобаға қосылу / Как помочь / Contributing

## Қазақша

Бағдарлама жазуды білмесеңіз де көмектесе аласыз. Журналда жетіспейтін жұмыс түрін, түсініксіз сөзді немесе қатені [осы жерге жазыңыз](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/issues/new/choose). Қазақша мәтіндерді тексерген әлеуметтік педагогтердің пікірі әсіресе қажет.

Бұл бет баршаға ашық. Оқушылардың аты-жөнін, нақты журналды немесе есепті тіркемеңіз.

## Русский

Помочь можно и без программирования. Если не хватает вида работы, непонятна формулировка или что-то сломалось, [напишите здесь](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/issues/new/choose). Особенно нужны замечания социальных педагогов к русским и казахским текстам.

Страница открыта для всех. Не прикладывайте имена учеников, настоящий журнал или отчёт.

## English

You can help without writing code. [Tell us](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/issues/new/choose) which activity is missing, which wording is unclear or what broke. Comments from practising social pedagogues matter most.

Issues are public. Never attach names, a real journal or a real report. Everyone is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).

### Improve a text

Interface texts are in `js/locales/`, one file per language. Names of activities and counting rules are in `js/catalogue.js`. Change the words, keep the keys and the `{placeholders}`, and open a pull request. `npm test` finds missing or mismatched texts.

### Add an activity

1. In `js/catalogue.js`, add a line to `activities` with a new code, a category, a plan section, a counting rule and three names.
2. Add the code to the list in `tests/unit/catalogue.test.js` and to `schema/journal.schema.json`. Codes are permanent, so choose a plain one.
3. Run `npm run docs` and `npm test`.
4. In the pull request, say who uses this activity and how it appears in their plan.

### Add a language

Copy `js/locales/en.js`, translate it, and add the language to `js/i18n.js`, `js/catalogue.js`, `index.html` and `sw.js`. Then run `npm run build` and `npm run docs`. The tests list what is still missing. Please name two people who can check the translation, at least one of them a practitioner.

### Change the code

- The app has no runtime dependencies and runs without a build. Please keep it that way.
- Nothing may add a free-text field or a network request. These are the two promises the project makes about privacy.
- Every change needs a test. Run `npm test` and `npm run test:browser`. To use an installed Chrome instead of downloading browsers, set `CHROME_PATH` and add `-- --project=chromium`.
- After a change, run `npm run build`. It refreshes the single-file version in `download/`, and a test fails if you forget.
- Installed copies update only when the version changes. Raise it in `package.json`, `package-lock.json`, `js/app.js`, `sw.js` and `CITATION.cff`, and describe the change in `CHANGELOG.md`.
- Use fictional numbers in tests, examples and pictures. `node tools/images.mjs` redraws the pictures.
- If you used an AI assistant, say so in the commit message.

Small, separate pull requests are easier to review. The maintainer merges a change when the tests pass and the reason for it is clear.
