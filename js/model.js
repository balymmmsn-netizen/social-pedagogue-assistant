/**
 * The journal: entries, annual plans and school calendars. Pure functions, no browser APIs.
 *
 * journal = {
 *   records:   [{id, date, activity, group, count}],
 *   plans:     {"2026": {"home-visit": [3, 4, 5, 2]}},        targets for quarters 1 to 4
 *   calendars: {"2026": [["2026-09-01", "2026-10-25"], …]}    only when the user changed the dates
 * }
 */
'use strict';
const Model = ((Catalogue, Calendar) => {
  const schema = 'social-pedagogue-assistant/2';
  const legacySchema = 'social-pedagogue-assistant/1';
  const limits = {records: 30000, characters: 8000000, count: 99999, target: 999};

  const empty = () => ({records: [], plans: {}, calendars: {}});
  const sum = list => list.reduce((total, value) => total + value, 0);
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const hasKeys = (value, names) => isObject(value) && Object.keys(value).sort().join() === names;
  const isCount = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;
  const isYear = key => /^(1999|20\d{2})$/.test(key);

  function validRecord(record) {
    if (!hasKeys(record, 'activity,count,date,group,id')) return false;
    if (typeof record.id !== 'string' || !/^[0-9a-f]{16}$/.test(record.id)) return false;
    if (!Calendar.isDate(record.date) || !Catalogue.find('activity', record.activity)) return false;
    return Catalogue.isDesk(record.activity)
      ? record.group === null && record.count === 0
      : !!Catalogue.find('group', record.group) && isCount(record.count, limits.count) && record.count > 0;
  }

  const validTargets = targets =>
    Array.isArray(targets) && targets.length === 4 && targets.every(n => isCount(n, limits.target)) && sum(targets) > 0;
  const validPlan = plan =>
    isObject(plan) && Object.keys(plan).every(id => Catalogue.find('activity', id) && validTargets(plan[id]));

  function validate(journal) {
    const fail = reason => {
      throw new Error(`Invalid journal: ${reason}`);
    };
    if (!hasKeys(journal, 'calendars,plans,records')) fail('unexpected structure');
    const {records, plans, calendars} = journal;
    if (!Array.isArray(records) || records.length > limits.records) fail('records');
    if (!records.every(validRecord)) fail('a record is not valid');
    if (new Set(records.map(record => record.id)).size !== records.length) fail('duplicate record');
    if (!isObject(plans) || !Object.keys(plans).every(year => isYear(year) && validPlan(plans[year]))) fail('plans');
    if (!isObject(calendars) || !Object.keys(calendars).every(year => isYear(year) && Calendar.validQuarters(Number(year), calendars[year])))
      fail('calendars');
    return journal;
  }

  function migrate(data) {
    if (!hasKeys(data, 'records,schema') || !Array.isArray(data.records)) throw new Error('Invalid version 1 journal');
    const {activities, groups} = Catalogue.version1;
    const records = data.records.map(record => {
      if (!hasKeys(record, 'area,audience,count,date,id,type')) throw new Error('Invalid version 1 record');
      const {id, date, count} = record;
      return {id, date, activity: activities[record.area]?.[record.type], group: groups[record.audience], count};
    });
    return validate({...empty(), records});
  }

  function unpack(text) {
    if (typeof text !== 'string' || text.length > limits.characters) throw new Error('Invalid file');
    const data = JSON.parse(text);
    if (data?.schema === legacySchema) return migrate(data);
    if (data?.schema !== schema) throw new Error('Unknown schema');
    const {schema: _, ...journal} = data;
    return validate(journal);
  }

  function pack(journal) {
    validate(journal);
    return JSON.stringify({schema, ...journal});
  }

  const newId = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, '0')).join('');

  function upsert(journal, record) {
    if (!validRecord(record)) throw new Error('Invalid record');
    const exists = journal.records.some(item => item.id === record.id);
    const records = exists
      ? journal.records.map(item => (item.id === record.id ? record : item))
      : [record, ...journal.records];
    return {...journal, records};
  }

  const remove = (journal, id) => ({...journal, records: journal.records.filter(record => record.id !== id)});

  function setTargets(journal, year, activity, targets) {
    const plan = {...journal.plans[year]};
    if (targets) plan[activity] = targets;
    else delete plan[activity];
    const plans = {...journal.plans, [year]: plan};
    if (!Object.keys(plan).length) delete plans[year];
    return validate({...journal, plans});
  }

  function setCalendar(journal, year, quarters) {
    const calendars = {...journal.calendars};
    if (quarters) calendars[year] = quarters;
    else delete calendars[year];
    return validate({...journal, calendars});
  }

  // Adds what the other copy has and this one lacks. Nothing that is already here changes.
  function merge(current, incoming) {
    const known = new Set(current.records.map(record => record.id));
    const added = incoming.records.filter(record => !known.has(record.id));
    return {
      added: added.length,
      journal: validate({
        records: [...added, ...current.records],
        plans: {...incoming.plans, ...current.plans},
        calendars: {...incoming.calendars, ...current.calendars},
      }),
    };
  }

  function select(records, {from, to, category = '', group = ''}) {
    return records
      .filter(
        record =>
          record.date >= from &&
          record.date <= to &&
          (!category || Catalogue.find('activity', record.activity).category === category) &&
          (!group || record.group === group)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  // Totals by category or by section of the annual plan. Empty rows are kept, so reports always have the same shape.
  function tally(records, by = 'category') {
    const rows = (by === 'section' ? Catalogue.sections : Catalogue.categories).map(({id}) => ({
      id,
      events: 0,
      count: 0,
      items: Catalogue.activities.filter(activity => activity[by] === id).map(activity => ({id: activity.id, events: 0, count: 0})),
    }));
    const items = new Map(rows.flatMap(row => row.items.map(item => [item.id, [row, item]])));
    for (const record of records)
      for (const target of items.get(record.activity)) {
        target.events += 1;
        target.count += record.count;
      }
    return {events: records.length, count: sum(rows.map(row => row.count)), rows};
  }

  /**
   * Compares the plan with the work done in one school year.
   * `met` counts planned work only: extra home visits cannot hide a missing parent meeting.
   */
  function progress(plan = {}, records, quarters) {
    const activities = new Map();
    const entry = id => {
      if (!activities.has(id)) activities.set(id, {target: plan[id] || [0, 0, 0, 0], done: [0, 0, 0, 0]});
      return activities.get(id);
    };
    Object.keys(plan).forEach(entry);
    for (const record of records) entry(record.activity).done[Calendar.quarterOf(record.date, quarters)] += 1;
    const rows = [...activities.values()];
    const quarter = [0, 1, 2, 3].map(i => ({
      target: sum(rows.map(row => row.target[i])),
      met: sum(rows.map(row => Math.min(row.done[i], row.target[i]))),
    }));
    const year = {
      target: sum(rows.map(row => sum(row.target))),
      met: sum(rows.map(row => Math.min(sum(row.done), sum(row.target)))),
    };
    return {activities, quarter, year};
  }

  const percent = ({met, target}) => (target ? Math.round((100 * met) / target) : 0);

  function csv(records, strings, lang, sample = false) {
    const quote = value => (typeof value === 'number' ? value : `"${value.replace(/"/g, '""')}"`);
    const rows = records.map(record => {
      const activity = Catalogue.find('activity', record.activity);
      const desk = Catalogue.isDesk(record.activity);
      return [
        lang === 'en' ? record.date : record.date.split('-').reverse().join('.'),
        Catalogue.find('category', activity.category).label[lang],
        activity.label[lang],
        desk ? '' : Catalogue.find('group', record.group).label[lang],
        desk ? '' : record.count,
        activity.section,
        record.activity,
        sample ? strings.sample : strings.journal,
      ];
    });
    // The byte order mark lets Excel recognise Kazakh letters.
    return '\uFEFF' + [strings.header, ...rows].map(row => row.map(quote).join(';') + '\r\n').join('');
  }

  // Fictional journal for the months of the school year that are already over.
  function sample(today) {
    const [thisYear, thisMonth] = today.split('-').map(Number);
    const previous = Calendar.iso(new Date(thisYear, thisMonth - 2, 1));
    const year = Calendar.schoolYear(previous);
    const pattern = [
      [3, 'social-profile'], [4, 'individual-counselling', 'students', 1], [5, 'school-supplies', 'students', 6],
      [6, 'online-safety', 'students', 22], [8, 'registered-student', 'students', 1], [9, 'group-counselling', 'students', 7],
      [10, 'parent-meeting', 'parents', 24], [11, 'assistance-applications', 'parents', 4], [12, 'home-visit', 'parents', 2],
      [13, 'bullying-prevention', 'students', 26], [14, 'teacher-consultation', 'teachers', 5], [16, 'individual-counselling', 'students', 1],
      [17, 'school-meals', 'students', 38], [18, 'legal-literacy', 'students', 19], [19, 'prevention-council', 'mixed', 9],
      [20, 'attendance-support', 'students', 1], [21, 'specialist-referral', 'students', 1], [22, 'living-conditions', 'parents', 3],
      [23, 'charity-drive', 'mixed', 31], [24, 'family-meeting', 'parents', 2], [25, 'survey', 'students', 47], [26, 'data-analysis'],
    ];
    const months = Calendar.yearMonths(year).filter(({year: y, month}) => {
      const key = `${y}-${Calendar.pad(month)}`;
      return key <= previous.slice(0, 7) && (month > 8 || month < 6);
    });
    const records = months.flatMap(({year: y, month}, m) =>
      pattern
        .filter((_, i) => (i * 5 + m * 3) % 9 < [8, 6, 7, 4, 5, 7, 6, 8, 5][m])
        .map(([day, activity, group = null, base = 0], i) => ({
          id: ((m + 1) * 1000 + i).toString(16).padStart(16, '0'),
          date: `${y}-${Calendar.pad(month)}-${Calendar.pad(day)}`,
          activity,
          group,
          count: base > 2 ? base + ((i * 3 + m * 5) % 7) - 3 : base,
        }))
        .map(record => ({...record, count: record.group ? Math.max(1, record.count) : 0}))
    );
    const plan = {
      'social-profile': [1, 1, 1, 1], 'individual-counselling': [4, 4, 5, 3], 'group-counselling': [2, 2, 3, 2],
      'registered-student': [2, 2, 3, 2], 'attendance-support': [2, 2, 3, 2], 'bullying-prevention': [2, 2, 2, 1],
      'online-safety': [1, 1, 2, 1], 'legal-literacy': [1, 2, 2, 1], 'school-meals': [2, 2, 3, 2], 'school-supplies': [2, 1, 1, 0],
      'charity-drive': [1, 1, 1, 1], 'prevention-council': [2, 2, 3, 2], 'teacher-consultation': [1, 1, 2, 1],
      'parent-meeting': [2, 1, 1, 1], 'home-visit': [3, 3, 4, 2], 'living-conditions': [2, 1, 1, 0], survey: [1, 1, 1, 1], 'data-analysis': [1, 1, 1, 1],
    };
    return validate({records: records.reverse(), plans: {[year]: plan}, calendars: {}});
  }

  return {
    schema, limits, empty, sum, validRecord, validate, unpack, pack, newId, upsert, remove, setTargets, setCalendar,
    merge, select, tally, progress, percent, csv, sample,
  };
})(
  typeof require === 'function' ? require('./catalogue.js') : Catalogue,
  typeof require === 'function' ? require('./calendar.js') : Calendar
);
if (typeof module === 'object') module.exports = Model;
