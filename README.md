# Social Pedagogue Assistant

Әлеуметтік педагогке арналған қазақ, орыс және ағылшын тілдеріндегі электрондық журнал. Құрал бір айдағы немесе тоқсандағы кеңес беру, алдын алу, әлеуметтік көмек және отбасымен жұмыс нәтижелерін жинақтап, дайын Word есебін береді.

**ҚАЗ · РУС · EN** — Тілді ауыстырғанда жазбалар мен таңдалған сүзгілер өзгермейді. Тіл таңдауы осы браузерде сақталады.

**[Balnur Sydyk](https://github.com/balymmmsn-netizen)** — жоба идеясының авторы әрі жобаны жүргізуші. Мектептер мен әлеуметтік қызметтердегі пилоттық жобаларды үйлестіруге дайынмын. [Бірлескен жұмысты талқылау](#collaboration)

[Русский](#русский) · [English](#english) · [Pilot proposal](#collaboration)

## Жұмысты бастау

1. Жоба архивін толық ашып, `index.html` файлын браузерде іске қосыңыз. Қосымша бағдарлама немесе API кілті керек емес.
2. Алғашқы экранда алдыңғы айға арналған **18 үлгі жазба** бар. «Өз журналымды ашу» түймесін басыңыз. Үлгілер жеке журналға көшірілмейді.
3. «Жазба қосу» терезесінде күнді, бағытты, жұмыс түрін, қатысушылар тобын және санын енгізіңіз. Әр кездесуді бір рет тіркеңіз.
4. «Журнал» бөлімінде ай, бағыт және топ бойынша сүзгі қолданыңыз. Қарындаш белгісі арқылы жазбаны түзетуге немесе жоюға болады.
5. «Есеп» бөлімінде таңдалған айдағы барлық жазба есепке алынады. Тоқсандық немесе жылдық есеп үшін «Тоқсан / кезең» түймесін басып, екі күнді енгізіңіз. «Word файлы» түймесі есепті DOCX құжаты етіп жүктейді. Мәтінді көшіруге немесе басып шығару терезесі арқылы A4 форматындағы PDF сақтауға да болады.
6. «Деректер» бөлімінен JSON көшірмесін сақтаңыз. Оны қалпына келтіру бұрынғы жазбалардың барлығын алмастырады. Алдымен бұрынғы көшірмені бөлек сақтаңыз.

**Мысал.** 12 оқушы екі кездесуге де қатысса, есепте 2 жұмыс және 24 қатысу көрсетіледі. Бірегей оқушылар санын бұл журнал есептемейді.

## Деректерді сақтау

- Журнал оқушы аты-жөнін, ЖСН-ін, мекенжайын немесе еркін мәтінді қабылдамайды. Жеке іс жүргізуге арналмаған.
- Браузердегі деректер осы құрылғыда қалады. Сайтқа кіруге рұқсаты бар өзге браузерлерге автоматты түрде көшірілмейді.
- Ортақ компьютерде басқа адамдарға қолжетімді браузер профилін қолданбаңыз. Жүктелген көшірмелер шифрланбайды. Шағын топтардың мәліметін бөлісерде құпиялылықты ескеріңіз.
- Браузердің жадын тазалау кезінде жазбалар жойылуы мүмкін. Әсіресе файлды тікелей ашқанда сақтау тәртібі браузерге байланысты.
- Кестені Excel-ге импорттау үшін CSV кодтамасын UTF-8, баған бөлгішін нүктелі үтір етіп таңдаңыз. Толық қалпына келтіруге JSON қажет.
- Бұл жұмысқа арналған үлгі. Мектептің бекітілген есеп нысанына сәйкестігін өзіңіз тексеріңіз.

## Русский

Я **Balnur Sydyk**, автор идеи. Веду проект и готова координировать пилот в школе или социальной службе, собрать отзывы специалистов и представить руководителю предложения по внедрению. [Предложить сотрудничество](#collaboration)

Переключатель **ҚАЗ · РУС · EN** меняет язык интерфейса, отчёта и CSV. Ваши записи и выбранные фильтры сохраняются. Язык запоминается в этом браузере.

Распакуйте архив, откройте `index.html` и выберите «РУС». Нажмите «Открыть мой журнал». Кнопка «Добавить» создаёт одну запись на мероприятие. Записи примера хранятся отдельно. В журнале доступны фильтры и экспорт CSV. В отчёте суммируются все участия за месяц, включая повторные. Для четверти, полугодия или года нажмите «Четверть / период» и укажите две даты. Кнопка «Файл Word» скачивает готовый отчёт в DOCX. Печать позволяет сохранить PDF.

Данные остаются в этом профиле браузера. Сделайте резервную копию JSON перед переносом, очисткой или восстановлением журнала. Восстановление заменяет все записи. Не публикуйте экспортированные данные.

## English

Social Pedagogue Assistant is an offline activity journal for school social pedagogues. It supports Kazakh, Russian and English.

1. Unzip the project, open `index.html` and select **EN**. The first screen shows a sample month with 18 fictional entries.
2. Choose **Open my journal** and then **Add entry**. Record the date, category, activity, group and number of participants. Enter each activity once.
3. In **Journal**, filter by category and group. Select **CSV** to export the filtered rows. English CSV files use ISO dates (YYYY-MM-DD), UTF-8 and a semicolon separator.
4. In **Report**, choose a month, or select **Quarter / period** and enter two dates. The report includes every entry in that period, with totals for each activity. Select **Word file** to download a DOCX document, **Copy report** to copy the text, or **Print** to save a PDF.
5. In **Data**, download a JSON backup before clearing your browser or changing devices. Restoring a backup replaces all current entries.

If the same 12 students attend two sessions, the report shows two activities and total attendance of 24. Switching languages keeps all entries, the selected month and filters. Version 1 backups work in all three languages.

## Collaboration

I’m **[Balnur Sydyk](https://github.com/balymmmsn-netizen)**, the project initiator and maintainer. I work in school social pedagogy and have a background in social services. I’m open to coordinating pilots in education, social protection and digital public services.

If your team is adapting this journal, I can map the current workflow with frontline staff, agree on what to measure and prepare a short recommendation for the implementation lead.

**A pilot to start with.** Three practitioners could compare their usual reporting method with the journal on two sets of fictional activities. I would track completion time, errors and requests for help. One question matters in both reports. Can the reader tell repeat attendance from the number of people reached?

[Propose a pilot on GitHub Issues](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/issues/new?title=Pilot%20proposal). Describe the process you want to improve and one outcome you would like to measure. Issues are public. Please leave out personal details and real case files.

Participation is optional. The [MIT License](LICENSE) applies whether or not we work together.

## Developer guide

The journal records aggregate attendance without collecting names or student IDs. There are no runtime dependencies, tracking scripts, API keys or backend services. A sample month uses fictional numbers. Browser storage is local and unencrypted.

Open `index.html` directly or serve the project folder as static files. A stable local origin makes browser persistence more predictable. With Python 3 and Node.js 20 or newer installed, run the following from the project root.

```sh
node --test
python3 -m http.server 8080 --bind 127.0.0.1
```

Then visit [the local application](http://127.0.0.1:8080/). No build step is required.

| Path | Purpose |
| --- | --- |
| `core.js` | Validation, month filtering, totals, trilingual catalogues, JSON and CSV |
| `app.js` | Forms, demo isolation, editing, local persistence and reports |
| `docx.js` | Word report written directly as a DOCX archive, without a library |
| `style.css` | Responsive screen layouts and A4 print rules |
| `core.test.js`, `docx.test.js` | Regression tests using the built-in Node.js test runner |

One record represents one event with one audience category. Use “mixed” for mixed groups. The v1 backup contains a schema marker and a list of records. Each record stores a random row identifier, date, area index, activity index, audience index and attendance count. Keep catalogue indexes stable or create a migration before changing them.

## Contributing

You can suggest a missing activity or report a problem without writing code. See [CONTRIBUTING.md](CONTRIBUTING.md) in Kazakh, Russian and English, and [CHANGELOG.md](CHANGELOG.md) for what changed.

Use fictional examples in issues and tests. Never attach a real journal, report, contact details or identifiable screenshots. Run `node --test` before opening a change. Check all three languages, small screens and the print layout.

Released under the [MIT License](LICENSE).
