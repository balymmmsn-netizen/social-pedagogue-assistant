'use strict';
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {test, expect, act} = require('./helpers.js');

test.use({serviceWorkers: 'allow'});

test('the app opens without internet after the first visit', async ({page, context, browserName}) => {
  test.skip(browserName !== 'chromium', 'Playwright can take service workers offline only in Chromium');
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', {name: 'This is a sample journal'})).toBeVisible();
  expect(await page.locator('.brand img').evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  await context.setOffline(false);
});

test('the offline copy does not stand in for other pages of the site', async ({page, browserName}) => {
  test.skip(browserName !== 'chromium', 'One engine is enough to check the rule');
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.goto('/download/social-pedagogue-assistant.html');
  await expect(page.getByRole('heading', {name: 'This is a sample journal'})).toBeVisible();
  await expect(page.locator('script[src]')).toHaveCount(0);
});

test('the single file works from a folder', async ({page}) => {
  await page.goto(pathToFileURL(path.join(__dirname, '../../download/social-pedagogue-assistant.html')).href);
  await expect(page.getByRole('heading', {name: 'This is a sample journal'})).toBeVisible();
  await act(page, 'own').click();
  await act(page, 'add').click();
  await page.locator('[name=activity]').selectOption('survey');
  await page.locator('[name=count]').fill('31');
  await page.locator('#entry .primary').click();
  await expect(page.locator('.entries')).toContainText('Survey');
  await page.reload();
  await expect(page.locator('.entries')).toContainText('31');
});
