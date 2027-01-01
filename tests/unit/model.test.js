'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Model = require('../../js/model.js');
const Calendar = require('../../js/calendar.js');
const Catalogue = require('../../js/catalogue.js');

const id = n => n.toString(16).padStart(16, '0');
const record = (n, changes = {}) => ({id: id(n), date: '2026-11-12', activity: 'bullying-prevention', group: 'students', count: 24, ...changes});
const journal = (records, rest = {}) => ({...Model.empty(), records, ...rest});
const quarters = Calendar.quarters(2026);

test('a valid journal survives saving and opening', () => {
  const source = journal([record(1), record(2, {activity: 'social-profile', group: null, count: 0})], {
    plans: {2026: {'home-visit': [3, 4, 5, 2]}},
    calendars: {2026: quarters},
  });
  const text = Model.pack(source);
  assert.deepEqual(Model.unpack(text), source);
  assert.equal(JSON.parse(text).schema, 'social-pedagogue-assistant/2');
});

test('rejects damaged or foreign records', () => {
  const broken = [
    {id: 'short'}, {id: id(1).toUpperCase().replace('0', 'G')}, {date: '2026-02-30'}, {activity: 'unknown'}, {group: 'unknown'}, {group: null},
    {count: 0}, {count: -1}, {count: 1.5}, {count: '5'}, {count: 100000}, {name: 'Aigerim'}, {activity: 'data-analysis'},
    {activity: 'data-analysis', group: null, count: 5},
  ];
  for (const changes of broken) assert.throws(() => Model.validate(journal([record(1, changes)])), JSON.stringify(changes));
  assert.throws(() => Model.validate(journal([record(1), record(1)])));
  assert.throws(() => Model.validate({...journal([]), note: 'free text'}));
});

test('there is no place for a name or a note', () => {
  // Privacy by design: an extra field makes the whole file invalid, so personal data cannot slip into a backup.
  assert.throws(() => Model.unpack(JSON.stringify({schema: Model.schema, ...journal([{...record(1), note: 'Student name'}])})));
});

test('rejects files that are not journals', () => {
  for (const text of ['', '[]', 'null', '{}', '{"schema":"other/1","records":[]}', 'not json', undefined]) assert.throws(() => Model.unpack(text));
  assert.throws(() => Model.unpack(' '.repeat(Model.limits.characters + 1)));
});

test('rejects impossible plans and calendars', () => {
  const plans = plan => Model.validate(journal([], {plans: {2026: plan}}));
  assert.ok(plans({'home-visit': [0, 0, 1, 0]}));
  for (const plan of [{'home-visit': [0, 0, 0, 0]}, {'home-visit': [1, 2, 3]}, {'home-visit': [1, 2, 3, 1000]}, {unknown: [1, 1, 1, 1]}, []])
    assert.throws(() => plans(plan), JSON.stringify(plan));
  assert.throws(() => Model.validate(journal([], {plans: {next: {}}})));
  assert.throws(() => Model.validate(journal([], {calendars: {2027: quarters}})));
});

test('opens every kind of version 1 record', () => {
  const records = Catalogue.version1.activities.flatMap((list, area) =>
    list.map((_, type) => ({id: id(area * 10 + type + 1), date: '2026-12-05', area, type, audience: type % 4, count: 7}))
  );
  const opened = Model.unpack(JSON.stringify({schema: 'social-pedagogue-assistant/1', records}));
  assert.equal(opened.records.length, 16);
  assert.deepEqual(opened.records.map(item => item.activity), Catalogue.version1.activities.flat());
  assert.deepEqual(opened.records[3], {id: id(11), date: '2026-12-05', activity: 'bullying-prevention', group: 'students', count: 7});
  const wrong = {...records[0], area: 9};
  assert.throws(() => Model.unpack(JSON.stringify({schema: 'social-pedagogue-assistant/1', records: [wrong]})));
});

test('adds, changes and removes one record without touching the others', () => {
  const start = journal([record(1), record(2)]);
  const added = Model.upsert(start, record(3));
  assert.deepEqual(added.records.map(item => item.id), [id(3), id(1), id(2)]);
  const changed = Model.upsert(added, record(1, {count: 30}));
  assert.equal(changed.records[1].count, 30);
  assert.equal(start.records[0].count, 24);
  assert.deepEqual(Model.remove(changed, id(1)).records.map(item => item.id), [id(3), id(2)]);
  assert.throws(() => Model.upsert(start, record(4, {count: 0})));
});

test('merging adds missing records and keeps the current ones', () => {
  const phone = journal([record(1, {count: 10}), record(2)], {plans: {2026: {survey: [1, 0, 0, 0]}}});
  const computer = journal([record(1, {count: 99}), record(3)], {plans: {2026: {survey: [5, 5, 5, 5]}, 2025: {survey: [1, 1, 1, 1]}}});
  const {journal: merged, added} = Model.merge(phone, computer);
  assert.equal(added, 1);
  assert.deepEqual(merged.records.map(item => [item.id, item.count]), [[id(3), 24], [id(1), 10], [id(2), 24]]);
  assert.deepEqual(merged.plans, {2026: {survey: [1, 0, 0, 0]}, 2025: {survey: [1, 1, 1, 1]}});
  assert.equal(Model.merge(merged, computer).added, 0);
});

test('selects by dates, category and group, newest first', () => {
  const list = [record(1, {date: '2026-11-02'}), record(2, {date: '2026-12-27'}), record(3, {date: '2026-12-28'}), record(4, {date: '2026-11-20', activity: 'home-visit', group: 'parents', count: 2})];
  const ids = options => Model.select(list, {from: '2026-11-02', to: '2026-12-27', ...options}).map(item => item.id);
  assert.deepEqual(ids({}), [id(2), id(4), id(1)]);
  assert.deepEqual(ids({category: 'family'}), [id(4)]);
  assert.deepEqual(ids({group: 'students'}), [id(2), id(1)]);
  assert.deepEqual(ids({category: 'family', group: 'students'}), []);
});

test('totals agree by category and by plan section', () => {
  const {records} = Model.sample('2027-06-15');
  for (const by of ['category', 'section']) {
    const tally = Model.tally(records, by);
    assert.equal(tally.rows.length, 6);
    assert.equal(tally.events, records.length);
    assert.equal(tally.count, Model.sum(records.map(item => item.count)));
    for (const row of tally.rows)
      for (const key of ['events', 'count']) assert.equal(row[key], Model.sum(row.items.map(item => item[key])));
  }
});

test('desk work is an activity without attendance', () => {
  const tally = Model.tally([record(1), record(2, {activity: 'data-analysis', group: null, count: 0})]);
  assert.equal(tally.events, 2);
  assert.equal(tally.count, 24);
});

test('extra work never hides a missed target', () => {
  const plan = {'home-visit': [1, 1, 0, 0], 'parent-meeting': [1, 1, 0, 0]};
  const visits = Array.from({length: 6}, (_, i) => record(i + 1, {date: '2026-09-10', activity: 'home-visit', group: 'parents', count: 2}));
  const progress = Model.progress(plan, [...visits, record(9, {date: '2026-10-28', activity: 'survey'})], quarters);
  assert.deepEqual(progress.quarter[0], {target: 2, met: 1});
  assert.deepEqual(progress.quarter[1], {target: 2, met: 0});
  assert.deepEqual(progress.year, {target: 4, met: 2});
  assert.deepEqual(progress.activities.get('home-visit').done, [6, 0, 0, 0]);
  assert.deepEqual(progress.activities.get('survey'), {target: [0, 0, 0, 0], done: [1, 0, 0, 0]});
  assert.equal(Model.percent(progress.year), 50);
  assert.equal(Model.percent({met: 0, target: 0}), 0);
});

test('targets and quarter dates can be set and cleared', () => {
  const planned = Model.setTargets(Model.empty(), 2026, 'survey', [1, 0, 0, 2]);
  assert.deepEqual(planned.plans, {2026: {survey: [1, 0, 0, 2]}});
  assert.deepEqual(Model.setTargets(planned, 2026, 'survey', null).plans, {});
  const dated = Model.setCalendar(planned, 2026, quarters);
  assert.deepEqual(dated.calendars, {2026: quarters});
  assert.deepEqual(Model.setCalendar(dated, 2026, null).calendars, {});
  assert.throws(() => Model.setTargets(Model.empty(), 2026, 'survey', [1, 0, 0, -2]));
});

test('CSV opens in Excel and keeps quotation marks', () => {
  const strings = {header: ['Date', 'Category', 'Activity "A"', 'Group', 'Attendance', 'Section', 'Code', 'Source'], sample: 'Sample', journal: 'Journal'};
  const text = Model.csv([record(1), record(2, {activity: 'data-analysis', group: null, count: 0})], strings, 'en');
  const lines = text.split('\r\n');
  assert.ok(text.startsWith('\uFEFF"Date";"Category";"Activity ""A"""'));
  assert.equal(lines[1], '"2026-11-12";"Prevention";"Bullying prevention";"Students";24;"II";"bullying-prevention";"Journal"');
  assert.equal(lines[2], '"2026-11-12";"Assessment and analysis";"Data analysis and reporting";"";"";"VI";"data-analysis";"Journal"');
  assert.match(Model.csv([record(1)], strings, 'kk', true), /"12\.11\.2026".*"Sample"/);
});

test('sample data is valid in every month of the year', () => {
  for (let month = 1; month <= 12; month++) {
    const today = `2027-${Calendar.pad(month)}-15`;
    const sample = Model.sample(today);
    assert.doesNotThrow(() => Model.validate(sample));
    assert.ok(sample.records.length >= 10, today);
    assert.ok(sample.records.every(item => item.date <= today), today);
    assert.equal(Object.keys(sample.plans).length, 1);
  }
  assert.deepEqual(Model.sample('2027-01-02'), Model.sample('2027-01-31'));
});

test('new identifiers are random and valid', () => {
  const ids = new Set(Array.from({length: 1000}, Model.newId));
  assert.equal(ids.size, 1000);
  for (const value of ids) assert.match(value, /^[0-9a-f]{16}$/);
});
