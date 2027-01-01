/* Builds a Word report without any library. Runs in a browser and in Node's test runner. */
'use strict';
const WordReport = (() => {
  const utf8=new TextEncoder();
  const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);

  // A .docx file is a ZIP archive. Files are stored without compression, which every reader accepts.
  const crcTable=Uint32Array.from({length:256},(_,n)=>{
    for(let i=0;i<8;i++)n=n&1?0xEDB88320^(n>>>1):n>>>1;
    return n;
  });
  function crc32(bytes){
    let c=0xFFFFFFFF;
    for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);
    return (c^0xFFFFFFFF)>>>0;
  }
  function zip(files){
    const local=[], central=[];
    let offset=0;
    // Sizes are in bytes: s writes two of them, l writes four.
    const fields=list=>{
      const out=new DataView(new ArrayBuffer(list.reduce((n,[size])=>n+size,0)));
      let at=0;
      for(const [size,value] of list){
        if(size===2)out.setUint16(at,value,true);else out.setUint32(at,value,true);
        at+=size;
      }
      return new Uint8Array(out.buffer);
    };
    for(const [path,text] of files){
      const name=utf8.encode(path), data=utf8.encode(text);
      // Version 2.0, UTF-8 names, no compression. The fixed date (1 Jan 1980) keeps identical reports identical.
      const common=[[2,20],[2,0x0800],[2,0],[2,0],[2,0x21],[4,crc32(data)],[4,data.length],[4,data.length],[2,name.length],[2,0]];
      const head=fields([[4,0x04034b50],...common]);
      local.push(head,name,data);
      central.push(fields([[4,0x02014b50],[2,20],...common,[2,0],[2,0],[2,0],[4,0],[4,offset]]),name);
      offset+=head.length+name.length+data.length;
    }
    const size=central.reduce((n,part)=>n+part.length,0);
    const end=fields([[4,0x06054b50],[2,0],[2,0],[2,files.length],[2,files.length],[4,size],[4,offset],[2,0]]);
    const parts=[...local,...central,end];
    const out=new Uint8Array(parts.reduce((n,part)=>n+part.length,0));
    let at=0;
    for(const part of parts){out.set(part,at);at+=part.length;}
    return out;
  }

  // Widths and positions are in twentieths of a point. Font sizes are in half-points.
  const textWidth=9355, columns=[5555,1900,1900];
  const run=(text,{bold,size}={})=>`<w:r>${bold||size?`<w:rPr>${bold?'<w:b/><w:bCs/>':''}${size?`<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`:''}</w:rPr>`:''}<w:t xml:space="preserve">${escape(text)}</w:t></w:r>`;
  const paragraph=(content,{align,after=120,before=0,indent=0,keep,tabs=''}={})=>
    `<w:p><w:pPr>${keep?'<w:keepNext/>':''}${tabs}<w:spacing w:before="${before}" w:after="${after}"/>${indent?`<w:ind w:left="${indent}"/>`:''}${align?`<w:jc w:val="${align}"/>`:''}</w:pPr>${content}</w:p>`;
  function row(cells,{head,bold,shade,indent,keep}={}){
    const body=cells.map((text,i)=>`<w:tc><w:tcPr><w:tcW w:w="${columns[i]}" w:type="dxa"/>${shade?`<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>`:''}<w:vAlign w:val="center"/></w:tcPr>`+
      paragraph(run(text,{bold,size:24}),{align:i?'center':'',after:40,before:40,indent:i?0:indent,keep})+'</w:tc>').join('');
    return `<w:tr><w:trPr><w:cantSplit/>${head?'<w:tblHeader/>':''}</w:trPr>${body}</w:tr>`;
  }
  // The blank line is drawn by a tab, so a long label never pushes it onto the next line.
  const line=(label,end)=>paragraph(run(label+' ')+'<w:r><w:tab/></w:r>',{after:200,keep:true,
    tabs:`<w:tabs><w:tab w:val="left" w:leader="underscore" w:pos="${end}"/></w:tabs>`});

  function build({language,sample,title,period,summary,headers,groups,total,note,school,signature,signed}){
    const border=side=>`<w:${side} w:val="single" w:sz="4" w:space="0" w:color="7F8C8D"/>`;
    const table=`<w:tbl><w:tblPr><w:tblW w:w="${textWidth}" w:type="dxa"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(border).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr>`+
      `<w:tblGrid>${columns.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`+
      row(headers,{head:true,bold:true,shade:'E4F3EE',keep:true})+
      groups.map(g=>row(g.cells,{bold:true,keep:g.types.length>0})+g.types.map(cells=>row(cells,{indent:340})).join('')).join('')+
      row(total,{bold:true,shade:'EFF7F4'})+'</w:tbl>';
    const body=(sample?paragraph(run(sample,{bold:true}),{align:'center'}):'')+
      paragraph(run(title,{bold:true}),{align:'center',after:60,keep:true})+
      paragraph(run(period,{bold:true}),{align:'center',after:240,keep:true})+
      line(school,textWidth)+paragraph(run(summary),{after:200})+table+
      paragraph(run(note,{size:20}),{before:160,after:400})+line(signature,textWidth)+line(signed,5200);
    const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const main='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const content='application/vnd.openxmlformats-officedocument.wordprocessingml.';
    const locale={kk:'kk-KZ',ru:'ru-RU',en:'en-GB'}[language];
    if(!locale)throw Error('Invalid language');
    return zip([
      ['[Content_Types].xml',`${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${content}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${content}styles+xml"/></Types>`],
      ['_rels/.rels',`${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${office}/officeDocument" Target="word/document.xml"/></Relationships>`],
      ['word/_rels/document.xml.rels',`${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${office}/styles" Target="styles.xml"/></Relationships>`],
      ['word/styles.xml',`${xml}<w:styles xmlns:w="${main}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="${locale}"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`],
      ['word/document.xml',`${xml}<w:document xmlns:w="${main}"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`]
    ]);
  }
  return {build,crc32,escape};
})();
if(typeof module==='object') module.exports=WordReport;
