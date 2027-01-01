'use strict';
const {test, expect, act, openWith, entry, saved} = require('./helpers.js');

async function fill(page, {date, activity, group, count}) {
  const form = page.locator('#entry');
  if (date !== undefined) await form.locator('[name=date]').fill(date);
  if (activity) await form.locator('[name=activity]').selectOption(activity);
  if (group) await form.locator('[name=group]').selectOption(group);
  if (count !== undefined) await form.locator('[name=count]').fill(String(count));
  await form.getByRole('button', {name: 'Save', exact: true}).click();
}

test('a new user sees sample data and starts an empty journal', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', {name: 'This is a sample journal'})).toBeVisible();
  await act(page, 'own').click();
  await expect(page.getByRole('heading', {name: 'Add your first entry'})).toBeVisible();
  await expect(page.locator('h1')).toHaveText('January 2027');
});

test('an entry can be added, changed and deleted, and survives a reload', async ({page}) => {
  await page.goto('/');
  await act(page, 'own').click();
  await act(page, 'add').click();
  await fill(page, {date: '2027-01-12', activity: 'online-safety', count: 21});
  await expect(page.locator('#flash')).toHaveText('Entry saved');
  await page.reload();
  const row = page.locator('.entries tbody tr');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Online safety');

  await act(page, 'edit').click();
  await fill(page, {count: 25});
  await expect(row.locator('.number')).toHaveText('25');
  expect((await saved(page)).records).toMatchObject([{date: '2027-01-12', activity: 'online-safety', group: 'students', count: 25}]);

  await act(page, 'edit').click();
  await act(page, 'ask-remove').click();
  await act(page, 'remove').click();
  await expect(row).toHaveCount(0);
  expect((await saved(page)).records).toEqual([]);
});

test('the form explains what is wrong and keeps the values', async ({page}) => {
  await openWith(page, {});
  await act(page, 'add').click();
  await fill(page, {activity: 'legal-literacy', count: 0});
  await expect(page.locator('#error')).toHaveText('Enter a whole number from 1 to 99,999.');
  await expect(page.locator('[name=count]')).toBeFocused();
  await expect(page.locator('[name=activity]')).toHaveValue('legal-literacy');
  await fill(page, {date: '', count: 5});
  await expect(page.locator('#error')).toHaveText('Choose a date between 2000 and 2099.');
});

test('desk work asks for no participants', async ({page}) => {
  await openWith(page, {});
  await act(page, 'add').click();
  await page.locator('[name=activity]').selectOption('social-profile');
  await expect(page.locator('#people')).toBeHidden();
  await expect(page.locator('#rule')).toContainText('Attendance is not counted');
  await fill(page, {});
  expect((await saved(page)).records).toMatchObject([{activity: 'social-profile', group: null, count: 0}]);
});

test('several entries can be added in a row', async ({page}) => {
  await openWith(page, {});
  await act(page, 'add').click();
  await page.locator('[name=date]').fill('2027-01-13');
  await page.locator('[name=activity]').selectOption('home-visit');
  await expect(page.locator('[name=group]')).toHaveValue('parents');
  await page.locator('[name=count]').fill('2');
  await act(page, 'save-more').click();
  await expect(page.locator('[name=date]')).toHaveValue('2027-01-13');
  await expect(page.locator('[name=activity]')).toHaveValue('home-visit');
  await fill(page, {count: 3});
  await expect(page.locator('.entries tbody tr')).toHaveCount(2);
});

test('the strip and the filters choose what the journal shows', async ({page}) => {
  await openWith(page, {
    records: [entry(1, '2026-11-02'), entry(2, '2026-12-27', 'home-visit', 'parents', 2), entry(3, '2026-12-28'), entry(4, '2027-01-11')],
  }, '#journal');
  const rows = page.locator('.entries tbody tr');
  await expect(rows).toHaveCount(1);
  await act(page, 'quarter', 1).click();
  await expect(rows).toHaveCount(2);
  await expect(page.locator('.banner.plain')).toContainText('1 entry from the break');
  await act(page, 'include-break').click();
  await expect(rows).toHaveCount(3);
  await act(page, 'year').click();
  await expect(rows).toHaveCount(4);
  await page.locator('#group').selectOption('parents');
  await expect(rows).toHaveCount(1);
  await act(page, 'reset-filters').click();
  await expect(rows).toHaveCount(4);
  await act(page, 'month', 12).click();
  await expect(rows).toHaveCount(2);
});

test('a category on the overview opens its entries', async ({page}) => {
  await openWith(page, {records: [entry(1, '2027-01-12'), entry(2, '2027-01-12', 'home-visit', 'parents', 2)]});
  await act(page, 'open-category', 'family').click();
  await expect(page.locator('h1')).toHaveText('Activity journal');
  await expect(page.locator('.entries tbody tr')).toHaveCount(1);
  await expect(page.locator('#category')).toHaveValue('family');
});

test('the language changes everywhere and is remembered', async ({page}) => {
  await openWith(page, {records: [entry(1, '2027-01-12')]});
  await act(page, 'language', 'kk').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'kk');
  await expect(page.locator('h1')).toHaveText('2027 жылғы қаңтар');
  await expect(page.locator('.entries')).toContainText('Буллингтің алдын алу');
  await expect(act(page, 'language', 'kk')).toBeFocused();
  await page.reload();
  await expect(page.locator('h1')).toHaveText('2027 жылғы қаңтар');
  await act(page, 'language', 'ru').click();
  await expect(page.locator('h1')).toHaveText('Январь 2027');
});

test('a change made in another tab is never overwritten', async ({page, context}) => {
  await openWith(page, {records: [entry(1, '2027-01-12')]});
  await act(page, 'add').click();
  const other = await context.newPage();
  await other.goto('/');
  await other.evaluate(text => localStorage.setItem('social-pedagogue.journal.v2', text), JSON.stringify({
    schema: 'social-pedagogue-assistant/2', records: [entry(1, '2027-01-12'), entry(2, '2027-01-13')], plans: {}, calendars: {},
  }));
  await fill(page, {activity: 'survey', count: 30});
  await expect(page.locator('#flash')).toContainText('changed in another tab');
  await expect(page.locator('.entries tbody tr')).toHaveCount(2);
  expect((await saved(page)).records).toHaveLength(2);
});
