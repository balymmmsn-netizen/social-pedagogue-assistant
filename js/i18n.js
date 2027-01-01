/** Looks up interface text. Numbers in {placeholders} are grouped the way each language expects. */
'use strict';
const I18n = (locales => {
  const codes = ['kk', 'ru', 'en'];

  function language(code) {
    const strings = locales[code];
    const plurals = new Intl.PluralRules(code);
    const number = value => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, strings.meta.separator);

    // t('count.entries', {n: 5}) → "5 entries"
    function t(key, values = {}) {
      let text = key.split('.').reduce((node, part) => node?.[part], strings);
      if (text && typeof text === 'object' && !Array.isArray(text)) text = text[plurals.select(values.n)] || text.other;
      if (text === undefined) throw new Error(`Missing text: ${code} ${key}`);
      if (Array.isArray(text)) return text;
      return text.replace(/\{(\w+)\}/g, (_, name) => (typeof values[name] === 'number' ? number(values[name]) : values[name]));
    }

    function date(value) {
      if (code !== 'en') return value.split('-').reverse().join('.');
      const [year, month, day] = value.split('-');
      return `${Number(day)} ${strings.monthsShort[month - 1]} ${year}`;
    }

    // The space before the dash does not break, so a line never starts with a dash.
    const range = ([from, to]) => `${date(from)}\u00a0– ${date(to)}`;

    // Years are text, so they are never grouped like numbers.
    const month = (year, number_) => t('period.month', {year: String(year), month: strings.months[number_ - 1]});
    const year = start => t('period.year', {from: String(start), to: String(start + 1)});

    return {code, t, number, date, range, month, year, tag: strings.meta.tag};
  }

  return {codes, language};
})(
  typeof require === 'function'
    ? {kk: require('./locales/kk.js'), ru: require('./locales/ru.js'), en: require('./locales/en.js')}
    : window.LOCALES
);
if (typeof module === 'object') module.exports = I18n;
