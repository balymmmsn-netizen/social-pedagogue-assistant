'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Docx = require('../../js/docx.js');
const unzip = require('./unzip.js');

const document = {
  tag: 'kk-KZ',
  blocks: [
    {type: 'text', text: 'Әлеуметтік педагогтің есебі', bold: true, align: 'center'},
    {type: 'line', fields: [['Мектеп', 9355]]},
    {
      type: 'table',
      widths: [5555, 1800, 2000],
      rows: [
        {cells: ['Бағыт', 'Жұмыс', 'Қатысу'], style: 'head'},
        {cells: ['Алдын алу'], style: 'section'},
        {cells: ['Буллингтің алдын алу', '2', '40'], style: 'item'},
        {cells: ['Барлығы', '2', '40'], style: 'total'},
      ],
    },
  ],
};

test('checksum matches the published CRC-32 check value', () => {
  assert.equal(Docx.crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  assert.equal(Docx.crc32(new Uint8Array()), 0);
});

test('the file is a complete archive with every required part', () => {
  const files = unzip(Docx.build(document));
  assert.deepEqual(Object.keys(files), ['[Content_Types].xml', '_rels/.rels', 'word/_rels/document.xml.rels', 'word/styles.xml', 'word/document.xml']);
  assert.match(files['word/styles.xml'], /w:lang w:val="kk-KZ"/);
  assert.match(files['word/document.xml'], /<w:pgSz w:w="11906" w:h="16838"\/>/);
  assert.match(unzip(Docx.build({...document, landscape: true}))['word/document.xml'], /w:w="16838" w:h="11906" w:orient="landscape"/);
});

test('tables keep their rows, and a single cell spans the whole width', () => {
  const body = unzip(Docx.build(document))['word/document.xml'];
  assert.deepEqual(unzip.rows(body), document.blocks[2].rows.map(row => row.cells));
  assert.equal(body.match(/<w:gridSpan w:val="3"\/>/g).length, 1);
  assert.equal(body.match(/<w:tblHeader\/>/g).length, 1);
});

test('special characters cannot break the document', () => {
  const body = unzip(Docx.build({...document, blocks: [{type: 'text', text: '<b> & "A"'}]}))['word/document.xml'];
  assert.ok(body.includes('&lt;b&gt; &amp; &quot;A&quot;'));
});

test('the same report always gives the same file', () => {
  assert.deepEqual(Docx.build(document), Docx.build(document));
});
