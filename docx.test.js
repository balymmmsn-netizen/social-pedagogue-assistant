'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('./docx.js');
const report={
  language:'kk',sample:'',title:'Әлеуметтік педагогтің есебі',period:'02.11.2026 – 28.12.2026',summary:'Жұмыс саны — 3.',
  headers:['Бағыт','Жұмыс','Қатысу'],
  groups:[{cells:['Кеңес беру',0,0],types:[]},{cells:['Алдын алу',3,41],types:[['Буллингтің алдын алу',2,40],['Қауіпсіз орта',1,1]]}],
  total:['Барлығы',3,41],note:'Ескерту',school:'Мектеп',signature:'Әлеуметтік педагог',signed:'Қолы'
};
// Reads the archive the way Word does: from the central directory at the end.
function unzip(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length), decode=(at,size)=>new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(at,at+size));
  const end=bytes.length-22;
  assert.equal(view.getUint32(end,true),0x06054b50);
  const files={};
  let at=view.getUint32(end+16,true);
  assert.equal(at+view.getUint32(end+12,true),end);
  for(let i=0;i<view.getUint16(end+10,true);i++){
    assert.equal(view.getUint32(at,true),0x02014b50);
    const crc=view.getUint32(at+16,true), size=view.getUint32(at+24,true), length=view.getUint16(at+28,true), local=view.getUint32(at+42,true);
    assert.equal(view.getUint32(local,true),0x04034b50);
    const name=decode(at+46,length), start=local+30+length;
    assert.equal(decode(local+30,length),name);
    assert.equal(W.crc32(bytes.subarray(start,start+size)),crc);
    files[name]=decode(start,size);
    at+=46+length;
  }
  assert.equal(at,end);
  return files;
}
test('checksum matches the published CRC-32 check value',()=>{
  assert.equal(W.crc32(new TextEncoder().encode('123456789')),0xCBF43926);
  assert.equal(W.crc32(new Uint8Array()),0);
});
test('the Word file is a complete archive with every required part',()=>{
  const files=unzip(W.build(report));
  assert.deepEqual(Object.keys(files),['[Content_Types].xml','_rels/.rels','word/_rels/document.xml.rels','word/styles.xml','word/document.xml']);
  assert.match(files['word/styles.xml'],/Times New Roman/);
  assert.match(files['word/document.xml'],/<w:pgSz w:w="11906" w:h="16838"\/>/);
});
test('the table keeps the order and totals of the report',()=>{
  const body=unzip(W.build(report))['word/document.xml'];
  const rows=body.split('<w:tr>').slice(1).map(r=>[...r.split('</w:tbl>')[0].matchAll(/<w:t [^>]*>([^<]*)<\/w:t>/g)].map(x=>x[1]));
  assert.deepEqual(rows,[report.headers,['Кеңес беру','0','0'],['Алдын алу','3','41'],['Буллингтің алдын алу','2','40'],['Қауіпсіз орта','1','1'],['Барлығы','3','41']]);
});
test('sample reports are marked and special characters are escaped',()=>{
  const body=unzip(W.build({...report,sample:'ҮЛГІ <&> "A"'}))['word/document.xml'];
  assert.ok(body.includes('ҮЛГІ &lt;&amp;&gt; &quot;A&quot;'));
  assert.ok(!unzip(W.build(report))['word/document.xml'].includes('ҮЛГІ'));
});
test('each language sets its own spelling language and identical reports are identical files',()=>{
  for(const [language,locale] of [['kk','kk-KZ'],['ru','ru-RU'],['en','en-GB']])
    assert.ok(unzip(W.build({...report,language}))['word/styles.xml'].includes(`w:lang w:val="${locale}"`));
  assert.throws(()=>W.build({...report,language:'de'}));
  assert.deepEqual(W.build(report),W.build(report));
});
