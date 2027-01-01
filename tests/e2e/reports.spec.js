'use strict';
const {test, expect, act, openWith, entry, saved, download} = require('./helpers.js');
const unzip = require('../unit/unzip.js');

const journal = {
  records: [entry(1, '2026-11-05'), entry(2, '2026-12-10', 'home-visit', 'parents', 2), entry(3, '2026-12-11', 'data-analysis', null, 0), entry(4, '2027-01-12')],
  plans: {2026: {'home-visit': [3, 2, 4, 2], 'bullying-prevention': [1, 1, 1, 1]}},
};
const words = file => unzip.rows(unzip(new Uint8Array(file.body))['word/document.xml']);

test('a quarterly report compares work with the plan and matches its Word file', async ({page}) => {
  await openWith(page, journal, '#report');
  await act(page, 'quarter', 1).click();
  await expect(page.locator('article h2')).toHaveText('Quarterly report of the school social pedagogue');
  await expect(page.locator('article .when')).toHaveText('Quarter 2, 2 Nov 2026 – 27 Dec 2026');
  await expect(page.locator('tfoot tr > *')).toHaveText(['Total', '3', '3', '67%', '22']);
  const file = await download(page, () => act(page, 'word').click());
  expect(file.name).toBe('report-2026-2027-q2-en.docx');
  const screen = await page.locator('.figures tr').evaluateAll(rows => rows.map(row => [...row.children].map(cell => cell.textContent)));
  expect(words(file)).toEqual(screen);
});

test('the report can follow the sections of the annual plan', async ({page}) => {
  await openWith(page, journal, '#report');
  await act(page, 'year').click();
  await act(page, 'group-by', 'section').click();
  await expect(page.locator('.group-row th')).toHaveCount(6);
  await expect(page.locator('.group-row').nth(4)).toContainText('V. Prevention work with parents');
  await expect(act(page, 'group-by', 'section')).toBeFocused();
});

test('other dates work, and impossible ones explain themselves', async ({page}) => {
  await openWith(page, journal, '#report');
  await act(page, 'custom').click();
  await page.locator('#from').fill('2026-11-01');
  await page.locator('#to').fill('2026-11-30');
  await expect(page.locator('tfoot tr > *')).toHaveText(['Total', '1', '20']);
  await page.locator('#from').fill('2027-02-01');
  await expect(page.getByRole('heading', {name: 'Check the dates'})).toBeVisible();
  await expect(act(page, 'word')).toHaveCount(0);
});

test('CSV contains the selected period', async ({page}) => {
  await openWith(page, journal, '#report');
  await act(page, 'quarter', 1).click();
  const file = await download(page, () => act(page, 'csv').click());
  expect(file.name).toBe('journal-2026-2027-q2-en.csv');
  const lines = file.body.toString('utf8').trim().split('\r\n');
  expect(lines).toHaveLength(4);
  expect(lines[3]).toBe('"2026-11-05";"Prevention";"Bullying prevention";"Students";20;"II";"bullying-prevention";"Journal"');
});

test('the plan is filled in, compared and downloaded in its official form', async ({page}) => {
  await openWith(page, {records: journal.records}, '#plan');
  await expect(page.getByRole('heading', {name: 'The plan is empty'})).toBeVisible();
  await act(page, 'plan-edit').click();
  await page.locator('#targets [name=activity]').selectOption('home-visit');
  await page.locator('#targets').getByRole('button', {name: 'Save'}).click();
  await expect(page.locator('#error')).toContainText('at least one quarter');
  for (const [i, n] of [3, 2, 4, 2].entries()) await page.locator(`#targets [name=q${i}]`).fill(String(n));
  await page.locator('#targets').getByRole('button', {name: 'Save'}).click();
  await expect(page.locator('.lead')).toHaveText('9% of the plan is done (1 of 11)');
  expect((await saved(page)).plans).toEqual({2026: {'home-visit': [3, 2, 4, 2]}});

  const rows = words(await download(page, () => act(page, 'plan-word').click()));
  expect(rows[0]).toEqual(['No.', 'Activities', 'Deadlines', 'Responsible', 'Reporting forms']);
  expect(rows).toContainEqual(['1', 'Home visit', 'Quarter 1: 3, Quarter 2: 2, Quarter 3: 4, Quarter 4: 2', 'Social pedagogue', 'Visit record, journal entry']);

  await act(page, 'plan-edit', 'home-visit').click();
  await act(page, 'plan-remove').click();
  await expect(page.getByRole('heading', {name: 'The plan is empty'})).toBeVisible();
});

test('last year’s plan can be copied', async ({page}) => {
  await openWith(page, journal, '#plan');
  await act(page, 'year-step', 1).click();
  await expect(page.locator('.banner.plain')).toContainText('Check them against your school calendar');
  await act(page, 'plan-copy').click();
  const {plans} = await saved(page);
  expect(plans[2027]).toEqual(plans[2026]);
});

test('quarter dates can be adjusted to the school calendar', async ({page}) => {
  await openWith(page, journal, '#plan');
  await act(page, 'dates').click();
  await page.locator('#calendar [name=to1]').fill('2026-12-09');
  await page.locator('#calendar').getByRole('button', {name: 'Save'}).click();
  await page.goto('/#report');
  await act(page, 'quarter', 1).click();
  await expect(page.locator('tfoot tr > *').nth(2)).toHaveText('1');
  await page.goto('/#plan');
  await act(page, 'dates').click();
  await page.locator('#calendar [name=from1]').fill('2026-10-01');
  await page.locator('#calendar').getByRole('button', {name: 'Save'}).click();
  await expect(page.locator('#error')).toContainText('one another');
  await act(page, 'dates-reset').click();
  expect((await saved(page)).calendars).toEqual({});
});

test('the printed page holds the report and nothing else', async ({page}) => {
  await openWith(page, journal, '#report');
  await page.emulateMedia({media: 'print'});
  await expect(page.locator('article')).toBeVisible();
  await expect(page.locator('article .sign').first()).toBeVisible();
  for (const hidden of ['#masthead', '.strip', '.actions-row', '.hint', '#file']) await expect(page.locator(hidden).first()).toBeHidden();
});
