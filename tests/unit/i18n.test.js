'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18n = require('../../js/i18n.js');
const locales = Object.fromEntries(I18n.codes.map(code => [code, require(`../../js/locales/${code}.js`)]));
const pluralForms = ['one', 'few', 'many', 'other'];
const isPlural = value => typeof value === 'object' && !Array.isArray(value) && Object.keys(value).every(key => pluralForms.includes(key));

function flatten(value, prefix = '', out = {}) {
  for (const [key, item] of Object.entries(value)) {
    const name = prefix ? `${prefix}.${key}` : key;
    if (typeof item === 'string' || Array.isArray(item) || isPlural(item)) out[name] = item;
    else flatten(item, name, out);
  }
  return out;
}
const flat = Object.fromEntries(I18n.codes.map(code => [code, flatten(locales[code])]));
const placeholders = value => [...new Set(JSON.stringify(value).match(/\{\w+\}/g) || [])].sort().join();

test('all languages have the same texts and placeholders', () => {
  for (const code of ['kk', 'ru']) {
    assert.deepEqual(Object.keys(flat[code]), Object.keys(flat.en), code);
    for (const key of Object.keys(flat.en)) {
      assert.equal(placeholders(flat[code][key]), placeholders(flat.en[key]), `${code} ${key}`);
      if (Array.isArray(flat.en[key])) assert.equal(flat[code][key].length, flat.en[key].length, `${code} ${key}`);
    }
  }
});

test('no text is empty or left untranslated', () => {
  const sameOnPurpose = new Set(['report.csv', 'meta.separator', 'period.month']);
  for (const key of Object.keys(flat.en)) {
    for (const code of I18n.codes) assert.ok(JSON.stringify(flat[code][key]).length > 2, `${code} ${key}`);
    if (!sameOnPurpose.has(key)) assert.notDeepEqual(flat.kk[key], flat.en[key], `kk ${key}`);
    if (!sameOnPurpose.has(key)) assert.notDeepEqual(flat.ru[key], flat.en[key], `ru ${key}`);
  }
});

test('every text used in the code exists', () => {
  const folder = path.join(__dirname, '../../js');
  const source = ['views.js', 'app.js', 'reports.js'].map(name => fs.readFileSync(path.join(folder, name), 'utf8')).join('\n');
  const used = [...source.matchAll(/'((?:ui|nav|count|period|overview|sample|journal|report|plan|data|editor|message)\.[a-zA-Z]+)'/g)].map(match => match[1]);
  assert.ok(used.length > 120);
  for (const key of used) assert.ok(key in flat.en, key);
});

test('numbers, plurals and dates follow each language', () => {
  const [kk, ru, en] = I18n.codes.map(I18n.language);
  assert.equal(kk.t('count.entries', {n: 1234}), '1\u00a0234 жазба');
  assert.deepEqual([1, 2, 5, 21, 112].map(n => ru.t('count.entries', {n})), ['1 запись', '2 записи', '5 записей', '21 запись', '112 записей']);
  assert.deepEqual([1, 2, 1000].map(n => en.t('count.activities', {n})), ['1 activity', '2 activities', '1,000 activities']);
  assert.equal(kk.date('2026-12-05'), '05.12.2026');
  assert.equal(en.date('2026-12-05'), '5 Dec 2026');
  assert.equal(kk.month(2026, 12), '2026 жылғы желтоқсан');
  assert.equal(ru.year(2026), '2026–2027 учебный год');
  assert.throws(() => en.t('report.unknown'), /Missing text/);
});
