'use strict';
const {AxeBuilder} = require('@axe-core/playwright');
const {test, expect, act, openWith, entry, Model} = require('./helpers.js');

const pages = ['overview', 'journal', 'report', 'plan', 'data'];
const rules = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const problems = async page => {
  const {violations} = await new AxeBuilder({page}).withTags(rules).analyze();
  return violations.map(({id, nodes}) => `${id}: ${nodes.map(node => node.target.join(' ')).join(', ')}`);
};

for (const scheme of ['light', 'dark'])
  test(`no accessibility problems in the ${scheme} theme`, async ({page}) => {
    await page.emulateMedia({colorScheme: scheme, reducedMotion: 'reduce'});
    await openWith(page, Model.sample('2027-01-15'));
    for (const name of pages) {
      await page.goto(`/#${name}`);
      if (name !== 'data' && name !== 'plan') await act(page, 'quarter', 1).click();
      expect(await problems(page), name).toEqual([]);
    }
    await page.goto('/#overview');
    for (const open of [['add'], ['help']]) {
      await act(page, ...open).click();
      expect(await problems(page), open[0]).toEqual([]);
      await page.keyboard.press('Escape');
    }
  });

test('the sample and the empty journal have no accessibility problems', async ({page}) => {
  await page.goto('/');
  expect(await problems(page)).toEqual([]);
  await act(page, 'own').click();
  expect(await problems(page)).toEqual([]);
});

test('nothing is cut off on a screen 320 pixels wide', async ({page}) => {
  await page.setViewportSize({width: 320, height: 640});
  await openWith(page, Model.sample('2027-01-15'));
  for (const language of ['kk', 'ru', 'en']) {
    await act(page, 'language', language).click();
    for (const name of pages) {
      await page.goto(`/#${name}`);
      if (name === 'report') await act(page, 'year').click();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${language} ${name}`).toBeLessThanOrEqual(0);
    }
  }
});

test('an entry can be added with the keyboard alone', async ({page, browserName, isMobile}) => {
  test.skip(isMobile || browserName === 'webkit', 'Safari moves focus to buttons only when the system setting is on');
  await openWith(page, {});
  await page.keyboard.press('Tab');
  await expect(page.locator('#skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(act(page, 'add')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[name=activity]')).toBeFocused();
  await page.locator('[name=count]').focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('12');
  await page.keyboard.press('Enter');
  await expect(page.locator('#flash')).toHaveText('Entry saved');
  await expect(act(page, 'add')).toBeFocused();
});

test('opening a section moves the focus to its heading', async ({page}) => {
  await openWith(page, {records: [entry(1, '2027-01-12')]});
  await page.getByRole('link', {name: 'Report'}).click();
  await expect(page.locator('h1')).toBeFocused();
  await expect(page).toHaveTitle('Report | Social Pedagogue Assistant');
  await page.goBack();
  await expect(page.locator('h1')).toHaveText('January 2027');
});
