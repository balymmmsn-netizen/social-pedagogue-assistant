# Social Pedagogue Assistant

Әлеуметтік педагогке арналған қазақша және орысша электрондық журнал. Құрал бір айдағы кеңес беру, алдын алу, әлеуметтік көмек және отбасымен жұмыс нәтижелерін жинақтайды.

## Жұмысты бастау

1. Жоба архивін толық ашып, `index.html` файлын браузерде іске қосыңыз. Қосымша бағдарлама немесе API кілті керек емес.
2. Алғашқы экранда алдыңғы айға арналған **18 үлгі жазба** бар. «Өз журналымды ашу» түймесін басыңыз. Үлгілер жеке журналға көшірілмейді.
3. «Жазба қосу» терезесінде күнді, бағытты, жұмыс түрін, қатысушылар тобын және санын енгізіңіз. Әр кездесуді бір рет тіркеңіз.
4. «Журнал» бөлімінде ай, бағыт және топ бойынша сүзгі қолданыңыз. Қарындаш белгісі арқылы жазбаны түзетуге немесе жоюға болады.
5. «Есеп» бөлімінде таңдалған айдағы барлық жазба есепке алынады. Мәтінді көшіріңіз немесе басып шығару терезесі арқылы A4 форматындағы PDF сақтаңыз.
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

Распакуйте архив, откройте `index.html` и выберите «РУС». Нажмите «Открыть мой журнал». Кнопка «Добавить» создаёт одну запись на мероприятие. Записи примера хранятся отдельно. В журнале доступны фильтры и экспорт CSV. В отчёте суммируются все участия за месяц, включая повторные. Печать позволяет сохранить PDF.

Данные остаются в этом профиле браузера. Сделайте резервную копию JSON перед переносом, очисткой или восстановлением журнала. Восстановление заменяет все записи. Не публикуйте экспортированные данные.

## English · Developer guide

A bilingual, browser-based activity journal for school social pedagogues in Kazakhstan. This initial release records aggregate attendance without collecting names or student IDs. There are no runtime dependencies, tracking scripts, API keys or backend services. A sample month uses fictional numbers. Browser storage is local and unencrypted.

Open `index.html` directly or serve the project folder as static files. A stable local origin makes browser persistence more predictable. With Python 3 and Node.js 20 or newer installed, run the following from the project root.

```sh
node --test
python3 -m http.server 8080 --bind 127.0.0.1
```

Then visit [the local application](http://127.0.0.1:8080/). No build step is required.

| Path | Purpose |
| --- | --- |
| `core.js` | Validation, month filtering, totals, bilingual catalogues, JSON and CSV |
| `app.js` | Forms, demo isolation, editing, local persistence and reports |
| `style.css` | Responsive screen layouts and A4 print rules |
| `core.test.js` | Regression tests using the built-in Node.js test runner |

One record represents one event with one audience category. Use “mixed” for mixed groups. The v1 backup contains a schema marker and a list of records. Each record stores a random row identifier, date, area index, activity index, audience index and attendance count. Keep catalogue indexes stable or create a migration before changing them.

## Contributing

Use fictional examples in issues and tests. Never attach a real journal, report, contact details or identifiable screenshots. For a bug report, state the browser, language, reproduction steps, expected result and observed result. Run `node --test` before opening a change. Check both languages, small screens and the print layout.

Released under the [MIT License](LICENSE).
