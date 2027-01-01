/**
 * Writes Word documents (.docx) without a library.
 *
 * A document is a list of blocks:
 *   {type: 'text', text, bold, align, size, before, after, keep, width}
 *   {type: 'line', fields: [[label, end]]}              labels followed by lines to write on, all in one row
 *   {type: 'table', widths, rows: [{cells, style}]}     styles: head, group, item, total, section, plain
 * Widths and distances are in twentieths of a point, font sizes in points.
 */
'use strict';
const Docx = (() => {
  const utf8 = new TextEncoder();
  const escape = text =>
    String(text).replace(/[&<>"]/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[char]);

  // ---- ZIP container. Files are stored without compression, which every reader accepts. ----

  const crcTable = Uint32Array.from({length: 256}, (_, n) => {
    for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n;
  });

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function concat(parts) {
    const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
    let at = 0;
    for (const part of parts) {
      out.set(part, at);
      at += part.length;
    }
    return out;
  }

  // Each field is [size in bytes, value], little-endian.
  function fields(list) {
    const view = new DataView(new ArrayBuffer(list.reduce((total, [size]) => total + size, 0)));
    let at = 0;
    for (const [size, value] of list) {
      if (size === 2) view.setUint16(at, value, true);
      else view.setUint32(at, value, true);
      at += size;
    }
    return new Uint8Array(view.buffer);
  }

  function zip(files) {
    const local = [];
    const central = [];
    let offset = 0;
    for (const [path, text] of files) {
      const name = utf8.encode(path);
      const data = utf8.encode(text);
      // Version 2.0, UTF-8 names, no compression. A fixed date (1 January 1980) keeps equal documents equal.
      const common = [
        [2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 0x21],
        [4, crc32(data)], [4, data.length], [4, data.length], [2, name.length], [2, 0],
      ];
      const header = fields([[4, 0x04034b50], ...common]);
      local.push(header, name, data);
      central.push(fields([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), name);
      offset += header.length + name.length + data.length;
    }
    const size = central.reduce((total, part) => total + part.length, 0);
    const end = fields([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, offset], [2, 0]]);
    return concat([...local, ...central, end]);
  }

  // ---- WordprocessingML. Element order follows the schema; Word rejects some other orders. ----

  function run(text, {bold, size} = {}) {
    const properties = (bold ? '<w:b/><w:bCs/>' : '') + (size ? `<w:sz w:val="${size * 2}"/><w:szCs w:val="${size * 2}"/>` : '');
    return `<w:r>${properties ? `<w:rPr>${properties}</w:rPr>` : ''}<w:t xml:space="preserve">${escape(text)}</w:t></w:r>`;
  }

  function paragraph(content, {align, before = 0, after = 120, indent = 0, keep, tabs = ''} = {}) {
    return (
      `<w:p><w:pPr>${keep ? '<w:keepNext/>' : ''}${tabs}<w:spacing w:before="${before}" w:after="${after}"/>` +
      `${indent ? `<w:ind w:left="${indent}"/>` : ''}${align ? `<w:jc w:val="${align}"/>` : ''}</w:pPr>${content}</w:p>`
    );
  }

  const line = ({fields: list, before = 0, after = 200, indent = 0}) =>
    paragraph(list.map(([label], i) => run(`${i ? '  ' : ''}${label} `) + '<w:r><w:tab/></w:r>').join(''), {
      before,
      after,
      indent,
      keep: true,
      tabs: `<w:tabs>${list.map(([, end]) => `<w:tab w:val="left" w:leader="underscore" w:pos="${end}"/>`).join('')}</w:tabs>`,
    });

  const styles = {
    head: {bold: true, fill: 'E4F0EC', keep: true},
    section: {bold: true, fill: 'F3F7F6', keep: true},
    group: {bold: true, keep: true},
    item: {indent: 300},
    total: {bold: true, fill: 'F3F7F6'},
    plain: {},
  };

  function row({cells, style = 'plain'}, widths, align) {
    const {bold, fill, keep, indent} = styles[style];
    const total = widths.reduce((sum, width) => sum + width, 0);
    const spans = cells.length === 1 && widths.length > 1;
    const body = cells
      .map((text, i) => {
        const properties =
          `<w:tcW w:w="${spans ? total : widths[i]}" w:type="dxa"/>` +
          (spans ? `<w:gridSpan w:val="${widths.length}"/>` : '') +
          (fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : '') +
          '<w:vAlign w:val="center"/>';
        const options = {align: spans ? '' : align[i], before: 20, after: 20, indent: i === 0 ? indent : 0, keep};
        return `<w:tc><w:tcPr>${properties}</w:tcPr>${paragraph(run(text, {bold, size: 12}), options)}</w:tc>`;
      })
      .join('');
    return `<w:tr><w:trPr><w:cantSplit/>${style === 'head' ? '<w:tblHeader/>' : ''}</w:trPr>${body}</w:tr>`;
  }

  function table({widths, rows, align = widths.map((_, i) => (i ? 'center' : ''))}) {
    const border = side => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="7F8C8A"/>`;
    return (
      `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((sum, width) => sum + width, 0)}" w:type="dxa"/>` +
      `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('')}</w:tblBorders>` +
      `<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${widths.map(width => `<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>` +
      `${rows.map(item => row(item, widths, align)).join('')}</w:tbl>`
    );
  }

  const text = ({text: content, bold, size, ...options}) => paragraph(run(content, {bold, size}), options);

  function build({tag, landscape = false, blocks}) {
    const writers = {text, line, table};
    const body = blocks.map(block => writers[block.type](block)).join('');
    const page = landscape
      ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="1134" w:right="1134" w:bottom="850" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/>'
      : '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701" w:header="709" w:footer="709" w:gutter="0"/>';
    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const main = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const packages = 'http://schemas.openxmlformats.org/package/2006';
    const relation = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const type = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
    const font = ['ascii', 'hAnsi', 'eastAsia', 'cs'].map(name => `w:${name}="Times New Roman"`).join(' ');
    return zip([
      [
        '[Content_Types].xml',
        `${xml}<Types xmlns="${packages}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
          `<Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${type}.document.main+xml"/>` +
          `<Override PartName="/word/styles.xml" ContentType="${type}.styles+xml"/></Types>`,
      ],
      [
        '_rels/.rels',
        `${xml}<Relationships xmlns="${packages}/relationships"><Relationship Id="rId1" Type="${relation}/officeDocument" Target="word/document.xml"/></Relationships>`,
      ],
      [
        'word/_rels/document.xml.rels',
        `${xml}<Relationships xmlns="${packages}/relationships"><Relationship Id="rId1" Type="${relation}/styles" Target="styles.xml"/></Relationships>`,
      ],
      [
        'word/styles.xml',
        `${xml}<w:styles xmlns:w="${main}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts ${font}/><w:sz w:val="28"/><w:szCs w:val="28"/>` +
          `<w:lang w:val="${tag}"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults>` +
          '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>',
      ],
      ['word/document.xml', `${xml}<w:document xmlns:w="${main}"><w:body>${body}<w:sectPr>${page}</w:sectPr></w:body></w:document>`],
    ]);
  }

  return {build, crc32, escape};
})();
if (typeof module === 'object') module.exports = Docx;
