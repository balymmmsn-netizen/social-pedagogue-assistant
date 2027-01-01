'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Calendar = require('../../js/calendar.js');

test('accepts real dates only', () => {
  for (const date of ['2026-09-01', '2028-02-29', '2000-01-01', '2099-12-31']) assert.equal(Calendar.isDate(date), true, date);
  for (const date of ['2026-02-29', '2026-13-01', '2026-00-10', '1999-12-31', '2100-01-01', '26-01-01', '', null, 20260101])
    assert.equal(Calendar.isDate(date), false, String(date));
});

test('a range needs two dates in order', () => {
  assert.equal(Calendar.isRange('2026-09-01', '2026-09-01'), true);
  assert.equal(Calendar.isRange('2026-09-02', '2026-09-01'), false);
  assert.equal(Calendar.isRange('', '2026-09-01'), false);
});

test('a school year runs from 1 September to 31 August', () => {
  assert.equal(Calendar.schoolYear('2026-08-31'), 2025);
  assert.equal(Calendar.schoolYear('2026-09-01'), 2026);
  assert.equal(Calendar.schoolYear('2027-01-02'), 2026);
  assert.deepEqual(Calendar.yearRange(2026), ['2026-09-01', '2027-08-31']);
  const months = Calendar.yearMonths(2026);
  assert.deepEqual([months[0], months[3], months[4], months[11]], [
    {year: 2026, month: 9}, {year: 2026, month: 12}, {year: 2027, month: 1}, {year: 2027, month: 8},
  ]);
});

test('months end on the right day, including leap years', () => {
  assert.deepEqual(Calendar.monthRange(2026, 12), ['2026-12-01', '2026-12-31']);
  assert.deepEqual(Calendar.monthRange(2027, 2), ['2027-02-01', '2027-02-28']);
  assert.deepEqual(Calendar.monthRange(2028, 2), ['2028-02-01', '2028-02-29']);
  assert.equal(Calendar.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(Calendar.addDays('2027-03-01', -1), '2027-02-28');
});

test('2026–2027 quarters follow Order No. 213-НҚ', () => {
  // Breaks in the order: 26 Oct – 1 Nov 2026, 28 Dec 2026 – 10 Jan 2027, 22 – 28 Mar 2027. Last day: 25 May 2027.
  const quarters = Calendar.quarters(2026);
  assert.equal(Calendar.isOfficial(2026), true);
  assert.equal(quarters[0][0], '2026-09-01');
  assert.equal(quarters[3][1], '2027-05-25');
  assert.deepEqual(Calendar.breakAfter(0, quarters, 2026), ['2026-10-26', '2026-11-01']);
  assert.deepEqual(Calendar.breakAfter(1, quarters, 2026), ['2026-12-28', '2027-01-10']);
  assert.deepEqual(Calendar.breakAfter(2, quarters, 2026), ['2027-03-22', '2027-03-28']);
  assert.deepEqual(Calendar.breakAfter(3, quarters, 2026), ['2027-05-26', '2027-08-31']);
});

test('years without an order get valid estimated quarters', () => {
  for (const year of [2000, 2025, 2027, 2050, 2098]) {
    assert.equal(Calendar.isOfficial(year), false);
    assert.equal(Calendar.validQuarters(year, Calendar.quarters(year)), true, String(year));
  }
  const own = Calendar.quarters(2026).map(pair => [...pair]);
  own[0][1] = '2026-10-24';
  assert.equal(Calendar.quarters(2026, own), own);
});

test('quarters must be ordered and stay inside the school year', () => {
  const change = (index, side, value) => {
    const list = Calendar.quarters(2026).map(pair => [...pair]);
    list[index][side] = value;
    return Calendar.validQuarters(2026, list);
  };
  assert.equal(change(0, 1, '2026-10-20'), true);
  assert.equal(change(0, 1, '2026-11-02'), false);
  assert.equal(change(0, 0, '2026-08-31'), false);
  assert.equal(change(3, 1, '2027-09-01'), false);
  assert.equal(change(2, 0, ''), false);
  assert.equal(Calendar.validQuarters(2026, Calendar.quarters(2026).slice(1)), false);
});

test('work during a break belongs to the quarter before it', () => {
  const quarters = Calendar.quarters(2026);
  const expected = {'2026-09-01': 0, '2026-10-28': 0, '2026-11-02': 1, '2027-01-05': 1, '2027-01-11': 2, '2027-03-25': 2, '2027-03-29': 3, '2027-07-15': 3};
  for (const [date, quarter] of Object.entries(expected)) assert.equal(Calendar.quarterOf(date, quarters), quarter, date);
});

test('only real dates get through from the page', () => {
  assert.equal(Calendar.clean('2027-01-15'), '2027-01-15');
  for (const text of ['', '2027-02-30', '1999-01-01', '2027-01', '"><b>', '2027-01-15"><b>', undefined]) assert.equal(Calendar.clean(text), '', text);
});
