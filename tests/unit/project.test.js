'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {existsSync, readdirSync, readFileSync} = require('node:fs');
const {dirname, join} = require('node:path');
const Catalogue = require('../../js/catalogue.js');
const Model = require('../../js/model.js');

const root = join(__dirname, '../..');
const read = path => readFileSync(join(root, path), 'utf8');
const match = (path, pattern) => {
  const found = read(path).match(pattern);
  assert.ok(found, `${path} does not contain ${pattern}`);
  return found[1];
};

test('the version is the same everywhere', () => {
  const {version} = JSON.parse(read('package.json'));
  assert.equal(JSON.parse(read('package-lock.json')).version, version);
  assert.equal(match('js/app.js', /const version = '([^']+)'/), version);
  assert.equal(match('sw.js', /const version = '([^']+)'/), version);
  assert.equal(match('CITATION.cff', /^version: (.+)$/m), version);
  assert.equal(match('CHANGELOG.md', /^## (\S+)/m), version, 'the newest entry of the changelog');
});

test('the offline list holds every file the page needs', () => {
  const index = read('index.html');
  const used = new Set(['./']);
  for (const [, path] of index.matchAll(/(?:src|href)="([^"#:]+)"/g)) used.add(path);
  for (const [, path] of read('css/app.css').matchAll(/url\(['"]?\.\.\/([^'")]+)/g)) used.add(path);
  for (const file of ['js/views.js', 'js/app.js']) for (const [path] of read(file).matchAll(/assets\/[\w./-]+/g)) used.add(path);
  used.delete('assets/apple-touch-icon.png'); // iPhones read it once, while the app is being installed.

  const listed = [...read('sw.js').match(/const files = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(found => found[1]);
  assert.deepEqual([...used].filter(path => !listed.includes(path)), [], 'missing from sw.js');
  for (const path of listed.filter(path => path !== './')) assert.ok(existsSync(join(root, path)), `${path} does not exist`);
});

test('the list of activities in the documentation is up to date', async () => {
  const {activityDocs} = await import('../../tools/catalogue-docs.mjs');
  assert.equal(read('docs/activities.md'), activityDocs(), 'run: npm run docs');
});

test('the single-file download is up to date', async () => {
  const {singleFile, target} = await import('../../tools/build.mjs');
  assert.ok(readFileSync(target, 'utf8') === (await singleFile()), 'run: npm run build');
});

test('the JSON Schema knows the same codes as the app', () => {
  const schema = JSON.parse(read('schema/journal.schema.json'));
  assert.equal(schema.properties.schema.const, Model.schema);
  assert.deepEqual(schema.$defs.activity.enum, Catalogue.activities.map(activity => activity.id));
  const {record} = schema.$defs;
  assert.deepEqual(record.properties.group.enum, [...Catalogue.groups.map(group => group.id), null]);
  const deskWork = Catalogue.activities.map(activity => activity.id).filter(Catalogue.isDesk);
  assert.deepEqual(record.if.properties.activity.enum, deskWork, 'activities without participants');
});

test('the example in the data format page opens as a real backup', () => {
  const example = match('docs/data-format.md', /```json\n([\s\S]*?)```/);
  assert.equal(Model.unpack(example).records.length, 2);
});

test('links between the pages of the documentation work', () => {
  const pages = ['', 'docs', '.github'].flatMap(folder => readdirSync(join(root, folder)).filter(name => name.endsWith('.md')).map(name => join(folder, name)));
  for (const page of pages) {
    for (const [, target] of read(page).matchAll(/(?:\]\(|src=")(?!https?:|#)([^)"#\s]+)/g))
      assert.ok(existsSync(join(root, dirname(page), target)), `${page} links to ${target}`);
  }
});
