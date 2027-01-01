'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Catalogue = require('../../js/catalogue.js');

// Codes are stored in people's journals. Add new ones to this list, but never change or remove one.
const publishedCodes = [
  'individual-counselling', 'group-counselling', 'registered-student', 'specialist-referral', 'bullying-prevention', 'online-safety',
  'legal-literacy', 'safe-environment', 'substance-use-prevention', 'life-skills', 'attendance-support', 'school-meals', 'school-supplies',
  'charity-drive', 'assistance-applications', 'guardianship-support', 'special-needs-support', 'parent-meeting', 'parent-workshop',
  'family-meeting', 'home-visit', 'living-conditions', 'teacher-consultation', 'prevention-council', 'juvenile-police', 'public-services',
  'social-profile', 'needs-assessment', 'survey', 'data-analysis',
];

test('published codes still exist', () => {
  for (const code of publishedCodes) assert.ok(Catalogue.find('activity', code), code);
});

test('codes are unique and machine readable', () => {
  for (const list of [Catalogue.activities, Catalogue.categories, Catalogue.sections, Catalogue.groups]) {
    const ids = list.map(item => item.id);
    assert.equal(new Set(ids).size, ids.length);
  }
  for (const {id} of Catalogue.activities) assert.match(id, /^[a-z]+(-[a-z]+)*$/);
});

test('everything is named in Kazakh, Russian and English', () => {
  const labels = [
    ...[Catalogue.activities, Catalogue.categories, Catalogue.sections, Catalogue.groups].flat().flatMap(item => [item.label, item.formal || item.label]),
    ...Object.values(Catalogue.rules).flatMap(rule => [rule.count, rule.evidence]),
  ];
  for (const label of labels) {
    assert.deepEqual(Object.keys(label), ['kk', 'ru', 'en']);
    for (const text of Object.values(label)) assert.ok(text.trim().length > 1);
    // Cyrillic letters in an English name usually mean that columns were swapped.
    assert.doesNotMatch(label.en, /[Ѐ-ӿ]/, label.en);
  }
});

test('labels of activities are unique in every language', () => {
  for (const code of ['kk', 'ru', 'en']) {
    const names = Catalogue.activities.map(activity => activity.label[code]);
    assert.equal(new Set(names).size, names.length);
  }
});

test('every activity points to a real category, plan section and counting rule', () => {
  for (const activity of Catalogue.activities) {
    assert.ok(Catalogue.find('category', activity.category), activity.id);
    assert.ok(Catalogue.find('section', activity.section), activity.id);
    assert.ok(Catalogue.rules[activity.rule], activity.id);
  }
});

test('all six sections of the plan form and all categories are covered', () => {
  assert.deepEqual(Catalogue.sections.map(section => section.id), ['I', 'II', 'III', 'IV', 'V', 'VI']);
  for (const {id} of Catalogue.sections) assert.ok(Catalogue.activities.some(activity => activity.section === id), id);
  for (const {id} of Catalogue.categories) assert.ok(Catalogue.activities.some(activity => activity.category === id), id);
});

test('version 1 positions lead to existing codes', () => {
  assert.deepEqual(Catalogue.version1.activities.map(list => list.length), [3, 5, 4, 4]);
  for (const code of Catalogue.version1.activities.flat()) assert.ok(Catalogue.find('activity', code), code);
  for (const code of Catalogue.version1.groups) assert.ok(Catalogue.find('group', code), code);
});
