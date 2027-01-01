# Жобаға қосылу · Как помочь · Contributing

[Қазақша](#қазақша) · [Русский](#русский) · [English](#english)

## Қазақша

Бағдарлама жазуды білмесеңіз де көмектесе аласыз. Әлеуметтік педагог ретінде журналда жетіспейтін жұмыс түрін, түсініксіз сөзді немесе қатені [Issues](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/issues/new/choose) бөліміне жазыңыз.

Бұл бөлім баршаға ашық. Оқушылардың аты-жөнін, нақты журналды немесе есепті тіркемеңіз.

## Русский

Помочь можно и без программирования. Если в журнале не хватает вида работы, формулировка непонятна или что-то сломалось, напишите в [Issues](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/issues/new/choose).

Раздел открыт для всех. Не прикладывайте имена учеников, настоящий журнал или отчёт.

## English

You can help without writing code. Tell us in [Issues](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/issues/new/choose) which activity is missing, which wording is unclear or what broke. Issues are public, so never attach names, a real journal or a real report.

### Add an activity type

1. Open `core.js` and find `types`. Each category has its own list, and each activity has three labels in this order: Kazakh, Russian, English.
2. Add the new activity **at the end** of its category. Saved journals store positions in these lists, so reordering or removing an item would change old entries.
3. Run `npm test`. The tests check that all three labels exist and can be exported.
4. Open a pull request that says who uses this activity and how it appears in their report.

### Change the code

- The app has no runtime dependencies and no build step. Please keep it that way.
- Text on screen is always written in all three languages: `t('қазақша','русский','English')`.
- Before opening a pull request, run `npm test` with Node.js 20 or newer. Check the Report tab on a narrow screen and in the print preview.
- Use fictional numbers in tests, examples and screenshots.
