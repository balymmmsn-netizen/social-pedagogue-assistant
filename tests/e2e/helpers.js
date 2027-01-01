'use strict';
const {test: base, expect} = require('@playwright/test');
const Model = require('../../js/model.js');

/** Every test runs on Friday, 15 January 2027, in a fresh browser, and fails on any script error. */
const test = base.extend({
  page: async ({page}, use) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => message.type() === 'error' && errors.push(message.text()));
    await page.clock.setFixedTime(new Date('2027-01-15T10:00:00+05:00'));
    await use(page);
    expect(errors).toEqual([]);
  },
});

const act = (page, name, value) => page.locator(`[data-act="${name}"]${value === undefined ? '' : `[data-value="${value}"]`}`).first();

/** Opens the app with a saved journal of the user's own. */
async function openWith(page, journal, hash = '') {
  const text = typeof journal === 'string' ? journal : Model.pack({...Model.empty(), ...journal});
  await page.addInitScript(value => {
    if (!sessionStorage.getItem('prepared')) localStorage.setItem('social-pedagogue.journal.v2', value);
    sessionStorage.setItem('prepared', 'yes');
  }, text);
  await page.goto(`/${hash}`);
}

const entry = (n, date, activity = 'bullying-prevention', group = 'students', count = 20) => ({
  id: n.toString(16).padStart(16, '0'), date, activity, group, count,
});

const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('social-pedagogue.journal.v2')));

async function download(page, click) {
  const [file] = await Promise.all([page.waitForEvent('download'), click()]);
  const stream = await file.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return {name: file.suggestedFilename(), body: Buffer.concat(chunks)};
}

module.exports = {test, expect, act, openWith, entry, saved, download, Model};
