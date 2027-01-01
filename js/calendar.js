/**
 * Dates, school years and quarters.
 * Every date is a plain "YYYY-MM-DD" string, so a time zone can never move an entry to another day.
 */
'use strict';
const Calendar = (() => {
  // Quarter dates by the calendar year in which the school year starts.
  // 2026: Order No. 213-НҚ of the Ministry of Education of Kazakhstan, 29 July 2026.
  const official = Object.freeze({
    2026: [
      ['2026-09-01', '2026-10-25'],
      ['2026-11-02', '2026-12-27'],
      ['2027-01-11', '2027-03-21'],
      ['2027-03-29', '2027-05-25'],
    ],
  });

  const pad = number => String(number).padStart(2, '0');
  const iso = date => [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  const today = () => iso(new Date());

  function isDate(value) {
    if (typeof value !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    return iso(new Date(year, month - 1, day)) === value;
  }

  /** Rebuilds a date from its numbers, so that nothing but a date can enter the journal. Anything else becomes ''. */
  function clean(text) {
    const [year, month, day] = String(text).split('-').map(Number);
    const date = `${year}-${pad(month)}-${pad(day)}`;
    return isDate(date) ? date : '';
  }

  const isRange = (from, to) => isDate(from) && isDate(to) && from <= to;

  function addDays(date, days) {
    const [year, month, day] = date.split('-').map(Number);
    return iso(new Date(year, month - 1, day + days));
  }

  const monthRange = (year, month) => [`${year}-${pad(month)}-01`, iso(new Date(year, month, 0))];

  // A school year runs from 1 September to 31 August, so summer work is never left out.
  const schoolYear = date => Number(date.slice(0, 4)) - (date.slice(5, 7) < '09' ? 1 : 0);
  const yearRange = start => [`${start}-09-01`, `${start + 1}-08-31`];
  const yearMonths = start =>
    Array.from({length: 12}, (_, i) => ({year: start + (i > 3 ? 1 : 0), month: ((i + 8) % 12) + 1}));

  const isOfficial = start => Object.prototype.hasOwnProperty.call(official, start);

  // Years without an official order borrow the 2026 dates. The app then asks the user to check them.
  const estimate = start =>
    official[2026].map(pair => pair.map(date => Number(date.slice(0, 4)) + start - 2026 + date.slice(4)));

  const quarters = (start, custom) => custom || official[start] || estimate(start);

  function validQuarters(start, list) {
    const [first, last] = yearRange(start);
    return (
      Array.isArray(list) &&
      list.length === 4 &&
      list.every(
        (pair, i) =>
          Array.isArray(pair) &&
          pair.length === 2 &&
          isRange(pair[0], pair[1]) &&
          pair[0] >= first &&
          pair[1] <= last &&
          (i === 0 || pair[0] > list[i - 1][1])
      )
    );
  }

  // Work done during a break belongs to the quarter before it. Summer belongs to the fourth quarter.
  function quarterOf(date, list) {
    for (let i = 3; i > 0; i--) if (date >= list[i][0]) return i;
    return 0;
  }

  function breakAfter(index, list, start) {
    const from = addDays(list[index][1], 1);
    const to = index < 3 ? addDays(list[index + 1][0], -1) : yearRange(start)[1];
    return from <= to ? [from, to] : null;
  }

  return {
    pad, iso, today, isDate, clean, isRange, addDays, monthRange, schoolYear, yearRange, yearMonths,
    isOfficial, quarters, validQuarters, quarterOf, breakAfter,
  };
})();
if (typeof module === 'object') module.exports = Calendar;
