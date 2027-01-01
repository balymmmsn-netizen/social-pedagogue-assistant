'use strict';
const assert = require('node:assert/strict');
const {crc32} = require('../../js/docx.js');

/** Reads an uncompressed archive the way Word does: from the central directory at the end. */
function unzip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const decode = (at, size) => new TextDecoder('utf-8', {fatal: true}).decode(bytes.subarray(at, at + size));
  const end = bytes.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50);
  const files = {};
  let at = view.getUint32(end + 16, true);
  assert.equal(at + view.getUint32(end + 12, true), end);
  for (let i = 0; i < view.getUint16(end + 10, true); i++) {
    assert.equal(view.getUint32(at, true), 0x02014b50);
    const [crc, size, length, local] = [view.getUint32(at + 16, true), view.getUint32(at + 24, true), view.getUint16(at + 28, true), view.getUint32(at + 42, true)];
    assert.equal(view.getUint32(local, true), 0x04034b50);
    const name = decode(at + 46, length);
    const start = local + 30 + length;
    assert.equal(decode(local + 30, length), name);
    assert.equal(crc32(bytes.subarray(start, start + size)), crc);
    files[name] = decode(start, size);
    at += 46 + length;
  }
  assert.equal(at, end);
  return files;
}

const unescape = text => text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

/** Text of every table row in a document body. */
unzip.rows = body =>
  body.split('<w:tr>').slice(1).map(row => [...row.split('</w:tr>')[0].matchAll(/<w:t [^>]*>([^<]*)<\/w:t>/g)].map(match => unescape(match[1])));

module.exports = unzip;
