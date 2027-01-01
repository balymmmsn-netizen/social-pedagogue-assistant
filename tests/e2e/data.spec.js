'use strict';
const {test, expect, act, openWith, entry, saved, download, Model} = require('./helpers.js');

const file = (name, text) => ({name, mimeType: 'application/json', buffer: Buffer.from(text)});

test('a backup restores the whole journal after clearing it', async ({page}) => {
  await openWith(page, {records: [entry(1, '2027-01-12'), entry(2, '2026-10-02')], plans: {2026: {survey: [1, 1, 1, 1]}}}, '#data');
  const before = await saved(page);
  const backup = await download(page, () => act(page, 'backup').click());
  expect(backup.name).toBe('journal-2027-01-15.json');
  await expect(page.locator('.setting').first()).toContainText('Last backup: 15 Jan 2027');

  await act(page, 'clear').click();
  await act(page, 'clear-all').click();
  expect((await saved(page)).records).toEqual([]);

  await page.locator('#file').setInputFiles(file(backup.name, backup.body.toString()));
  await act(page, 'restore-replace').click();
  await expect(page.locator('h1')).toHaveText('January 2027');
  expect(await saved(page)).toEqual(before);
});

test('entries from a second device are added without changing the first', async ({page}) => {
  await openWith(page, {records: [entry(1, '2027-01-12', 'survey', 'students', 10)]}, '#data');
  const other = Model.pack({...Model.empty(), records: [entry(1, '2027-01-12', 'survey', 'students', 99), entry(2, '2027-01-13')]});
  await page.locator('#file').setInputFiles(file('phone.json', other));
  await expect(page.locator('dialog')).toContainText('Entries in the backup: 2. Not yet in your journal: 1.');
  await act(page, 'restore-merge').click();
  const {records} = await saved(page);
  expect(records.map(item => item.count).sort()).toEqual([10, 20]);
});

test('a wrong file changes nothing', async ({page}) => {
  await openWith(page, {records: [entry(1, '2027-01-12')]}, '#data');
  for (const text of ['hello', '{"schema":"something/1"}', JSON.stringify({schema: Model.schema, ...Model.empty(), records: [{...entry(1, '2027-01-12'), name: 'A'}]})]) {
    await page.locator('#file').setInputFiles(file('wrong.json', text));
    await expect(page.locator('#flash')).toContainText('not a journal backup');
  }
  expect((await saved(page)).records).toHaveLength(1);
});

test('a version 1 journal in the browser opens by itself and is kept', async ({page}) => {
  const old = JSON.stringify({
    schema: 'social-pedagogue-assistant/1',
    records: [{id: entry(7, '').id, date: '2027-01-12', area: 1, type: 0, audience: 0, count: 24}],
  });
  await page.addInitScript(text => {
    localStorage.setItem('social-pedagogue.journal.v1', text);
    localStorage.setItem('social-pedagogue.journal.v1.lang', 'ru');
  }, old);
  await page.goto('/');
  await expect(page.locator('.entries')).toContainText('Профилактика травли');
  await act(page, 'add').click();
  await page.locator('[name=count]').fill('5');
  await page.locator('#entry .primary').click();
  await expect(page.locator('.entries tbody tr')).toHaveCount(2);
  expect((await saved(page)).records).toHaveLength(2);
  expect(await page.evaluate(() => localStorage.getItem('social-pedagogue.journal.v1'))).toBe(old);
});

test('a damaged journal can be rescued before starting again', async ({page}) => {
  await openWith(page, '{"schema":"social-pedagogue-assistant/2","records":[{"broken":true}]}');
  await expect(page.locator('.banner')).toContainText('cannot be opened');
  await expect(act(page, 'add')).toBeDisabled();
  const rescued = await download(page, () => act(page, 'rescue').click());
  expect(rescued.body.toString()).toContain('broken');
  await page.goto('/#data');
  await act(page, 'clear').click();
  await act(page, 'clear-all').click();
  await expect(page.locator('.banner')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('social-pedagogue.journal.damaged'))).toContain('broken');
});

test('a reminder appears when many entries have no backup', async ({page}) => {
  await openWith(page, {records: Array.from({length: 12}, (_, i) => entry(i + 1, '2027-01-12'))});
  await expect(page.locator('.banner')).toContainText('Added since the last backup: 12 entries');
  await download(page, () => act(page, 'backup').click());
  await expect(page.locator('.banner')).toHaveCount(0);
});

test('nothing is sent anywhere, and the page forbids it', async ({page, baseURL}) => {
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await openWith(page, {records: [entry(1, '2027-01-12')]});
  for (const name of ['journal', 'report', 'plan', 'data']) await page.goto(`/#${name}`);
  expect(requests.length).toBeGreaterThan(10);
  for (const url of requests) expect(url.startsWith(baseURL) || url.startsWith('data:') || url.startsWith('blob:')).toBe(true);
  const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(policy).toContain("default-src 'none'");
  expect(policy).toContain("connect-src 'none'");
  expect(policy).toContain("form-action 'none'");
});
