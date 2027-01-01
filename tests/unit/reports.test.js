'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Calendar = require('../../js/calendar.js');
const Catalogue = require('../../js/catalogue.js');
const Model = require('../../js/model.js');
const Reports = require('../../js/reports.js');
const Docx = require('../../js/docx.js');
const I18n = require('../../js/i18n.js');
const unzip = require('./unzip.js');

const journal = Model.sample('2027-06-15');
const quarters = Calendar.quarters(2026);
const periods = {
  month: {kind: 'month', year: 2026, month: 2},
  quarter: {kind: 'quarter', year: 2026, quarter: 1},
  year: {kind: 'year', year: 2026},
  custom: {kind: 'custom', year: 2026, from: '2026-10-05', to: '2026-11-20'},
};
const english = I18n.language('en');
const describe = (period, by = 'category', language = english) => Reports.describe({journal, period, by, language, quarters, sample: false});
const toNumber = text => (text === '—' ? 0 : Number(text.replace(/[,\u00a0]/g, '')));

test('each period covers the right dates', () => {
  assert.deepEqual(Reports.span(periods.month, quarters), ['2027-02-01', '2027-02-28']);
  assert.deepEqual(Reports.span({kind: 'month', year: 2026, month: 10}, quarters), ['2026-10-01', '2026-10-31']);
  assert.deepEqual(Reports.span(periods.quarter, quarters), ['2026-11-02', '2026-12-27']);
  assert.deepEqual(Reports.span(periods.year, quarters), ['2026-09-01', '2027-08-31']);
  assert.equal(Reports.name(periods.quarter, I18n.language('kk'), quarters), '2-тоқсан, 02.11.2026\u00a0– 27.12.2026');
});

test('rows add up to the total in every period and grouping', () => {
  for (const period of Object.values(periods))
    for (const by of ['category', 'section']) {
      const report = describe(period, by);
      assert.equal(report.rows.length, 6);
      const last = report.columns.length - 1;
      const done = report.columns.length === 5 ? 2 : 1;
      for (const column of [done, last]) {
        assert.equal(Model.sum(report.rows.map(row => toNumber(row.cells[column]))), toNumber(report.total[column]));
        for (const row of report.rows) assert.equal(Model.sum(row.items.map(item => toNumber(item[column]))), toNumber(row.cells[column]));
      }
    }
});

test('only quarters and school years are compared with the plan', () => {
  assert.deepEqual(describe(periods.quarter).columns, ['Category', 'Planned', 'Done', '%', 'Attendance']);
  assert.deepEqual(describe(periods.year).columns.length, 5);
  assert.deepEqual(describe(periods.month).columns, ['Category', 'Activities', 'Attendance']);
  assert.deepEqual(describe(periods.custom).columns.length, 3);
  const planned = toNumber(describe(periods.year).total[1]);
  assert.equal(planned, Model.sum(Object.values(journal.plans[2026]).map(Model.sum)));
});

test('planned work is listed even before it starts', () => {
  const report = Reports.describe({
    journal: {...Model.empty(), plans: {2026: {'home-visit': [0, 3, 0, 0]}}}, period: periods.quarter, by: 'section', language: english, quarters, sample: false,
  });
  const section = report.rows[4];
  assert.deepEqual(section.cells, ['V. Prevention work with parents, families and legal guardians', '3', '0', '0%', '0']);
  assert.deepEqual(section.items, [['Home visit', '3', '0', '0%', '0']]);
  assert.equal(report.empty, true);
});

test('sample reports say so, real ones do not', () => {
  const report = sample => Reports.describe({journal, period: periods.month, by: 'category', language: english, quarters, sample});
  assert.equal(report(true).sample, 'Sample data');
  assert.equal(report(false).sample, '');
  const body = value => unzip(Docx.build(Reports.toWord(report(value), english)))['word/document.xml'];
  assert.ok(body(true).includes('Sample data'));
  assert.ok(!body(false).includes('Sample data'));
});

test('the Word file shows the same table as the screen in every language', () => {
  for (const code of I18n.codes) {
    const language = I18n.language(code);
    const report = describe(periods.quarter, 'section', language);
    const rows = unzip.rows(unzip(Docx.build(Reports.toWord(report, language)))['word/document.xml']);
    assert.deepEqual(rows, [report.columns, ...report.rows.flatMap(row => [row.cells, ...row.items]), report.total]);
  }
});

test('the plan follows the form of Order No. 130', () => {
  for (const code of I18n.codes) {
    const language = I18n.language(code);
    const plan = journal.plans[2026];
    const rows = unzip.rows(unzip(Docx.build(Reports.planForm({plan, year: 2026, language, sample: false})))['word/document.xml']);
    assert.equal(rows[0].length, 5);
    const headings = rows.filter(row => row.length === 1).map(row => row[0]);
    assert.deepEqual(headings, Catalogue.sections.map(section => `${section.id}. ${(section.formal || section.label)[code]}`));
    const numbered = rows.slice(1).filter(row => row.length === 5);
    assert.deepEqual(numbered.map(row => Number(row[0])), Object.keys(plan).map((_, i) => i + 1));
  }
  const kazakh = I18n.language('kk');
  const empty = unzip.rows(unzip(Docx.build(Reports.planForm({year: 2026, language: kazakh, sample: false})))['word/document.xml']);
  assert.deepEqual(empty[0], ['№ р/с', 'Іс-шаралар', 'Орындау мерзімдері', 'Жауаптылар', 'Есеп беру нысандары']);
  assert.equal(empty.length, 1 + 6 * 2);
});
