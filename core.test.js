'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('./core.js');
const examples=C.demo('2026-12');
const base=examples[0];
test('valid date boundaries and calendar rollovers',()=>{
  assert.ok(C.validDate('2028-02-29'));
  for(const v of ['2027-02-29','2027-04-31','2027-00-10','2027-13-01','2026-1-01',null])assert.equal(C.validDate(v),false);
  assert.equal(C.shift('2027-01',-1),'2026-12');
  assert.equal(C.shift('2026-12',1),'2027-01');
  assert.equal(C.shift('2099-12',1),'2099-12');
  assert.equal(C.shift('2000-01',-1),'2000-01');
});
test('empty journal yields four zeroes',()=>{
  assert.equal(C.tally([]).count,0);
  assert.deepEqual(C.tally([]).stats.map(g=>g.events),[0,0,0,0]);
});
test('demo totals distinguish events from attendance',()=>{
  const s=C.tally(examples);
  assert.deepEqual([s.events,s.count],[18,185]);
  assert.deepEqual(s.stats.map(g=>g.events),[7,5,4,2]);
  assert.deepEqual(s.stats.map(g=>g.count),[16,101,48,20]);
});
test('filter by month, area and audience zero or nonzero',()=>{
  assert.equal(C.rows(examples,'2027-01').length,0);
  assert.equal(C.rows(examples,'2026-12','0','0').length,4);
  assert.equal(C.rows(examples,'2026-12','1','0').length,5);
  assert.equal(C.rows(examples,'2026-12','1','1').length,0);
});
test('editing a row moves it to another month without duplicating it',()=>{
  const copy=C.upsert(examples,{...base,date:'2027-01-01',count:27});
  assert.equal(copy.length,18);
  assert.equal(C.tally(C.rows(copy,'2027-01')).count,27);
  assert.equal(C.rows(copy,'2026-12').length,17);
  assert.equal(base.count,24);
});
test('rejects empty, fractional or unreasonable attendance',()=>{
  for(const count of [0,-2,4.5,100000,'2',null,NaN])assert.equal(C.valid({...base,count}),false);
});
test('no arbitrary text or additional properties accepted',()=>{
  for(const extra of [{name:'demo'},{id:'bad'},{type:100},{audience:4},{area:-1},{date:'2030-01-02T01:01Z'}]){
    assert.throws(()=>C.pack([{...base,...extra}]));
  }
});
test('JSON round trip preserves every entry',()=>{
  assert.deepEqual(C.unpack(C.pack(examples)),examples);
  assert.deepEqual(C.unpack(C.pack([])),[]);
});
test('rejects malformed files, duplicates and wrong schema',()=>{
  for(const input of ['{','{}','null','[]','{"schema":"v2","records":[]}',JSON.stringify({schema:C.schema,records:[base,base]})])assert.throws(()=>C.unpack(input));
});
test('CSV exports localised text, sample marker and no row IDs',()=>{
  const kk=C.csv([base],0,true);
  assert.equal(kk.charCodeAt(0),65279);
  assert.ok(kk.includes('"27.12.2026";"Алдын алу"') && kk.includes('24;"Үлгі"'));
  assert.ok(!kk.includes(base.id));
  assert.match(C.csv([base],1),/Профилактика травли/);
  assert.throws(()=>C.csv([{...base,area:"=2+2"}]));
});
test('every activity in all three languages can be exported',()=>{
  C.types.forEach((items,area)=>items.forEach((labels,type)=>{
    for(const lang of C.languages.keys())assert.ok(C.csv([{...base,area,type}],lang).includes(labels[lang]));
  }));
});
test('language preferences preserve earlier choices and default to Kazakh',()=>{
  assert.deepEqual(C.languages,['kk','ru','en']);
  assert.deepEqual([null,'kk','ru','en','other'].map(C.languageIndex),[0,0,1,2,0]);
  assert.throws(()=>C.csv(examples,3));
});
test('every category, activity and participant group has three labels',()=>{
  for(const labels of [...C.groups,...C.audiences,...C.types.flat()]){
    assert.equal(labels.length,3);
    assert.ok(labels.every(s=>s.trim().length>0));
    assert.match(labels[2],/^[A-Za-z ]+$/);
  }
  assert.deepEqual(C.columns.map(x=>x.length),[6,6,6]);
});
test('English CSV distinguishes sample and personal entries and uses ISO dates',()=>{
  const text=C.csv([base],2,true);
  assert.equal(text,'\uFEFF"Date";"Category";"Activity";"Group";"Attendance";"Source"\r\n"2026-12-27";"Prevention";"Bullying prevention";"Students";24;"Sample"\r\n');
  assert.ok(C.csv([base],2).endsWith('24;"Journal"\r\n'));
  assert.doesNotMatch(C.csv(examples,2,true),/[\p{Script=Cyrillic}]|undefined/u);
  assert.equal(C.display('2026-12-01',2),'1 Dec 2026');
  assert.equal(C.display('2026-12-01',1),'01.12.2026');
});
test('language changes preserve the v1 backup, attendance and filter results',()=>{
  const old='{"schema":"social-pedagogue-assistant/1","records":[{"id":"0000000000000001","date":"2026-12-27","area":1,"type":0,"audience":0,"count":24}]}';
  const entries=C.unpack(old);
  for(const lang of [2,0,1,2]){
    const rows=C.rows(entries,'2026-12','1','0');
    assert.equal(C.tally(rows).count,24);
    assert.ok(C.csv(rows,lang).includes(C.types[1][0][lang]));
    assert.equal(C.pack(entries),old);
  }
});
test('a period includes both of its dates and can cross a new year',()=>{
  const list=['2026-11-01','2026-11-02','2026-12-28','2026-12-29','2027-01-10'].map((date,i)=>({...base,id:String(i).padStart(16,'0'),date}));
  assert.deepEqual(C.range(list,'2026-11-02','2026-12-28').map(r=>r.date),['2026-12-28','2026-11-02']);
  assert.equal(C.range(list,'2026-12-29','2027-01-10').length,2);
  assert.equal(C.range(list,'2026-11-02','2026-11-02').length,1);
  assert.deepEqual(C.range(list,'2025-09-01','2025-10-31'),[]);
});
test('rejects reversed, missing or impossible period dates',()=>{
  for(const [from,to] of [['2026-12-02','2026-12-01'],['','2026-12-01'],['2026-12-01',''],['2026-02-30','2026-03-01'],[null,undefined]]){
    assert.equal(C.isRange(from,to),false);
    assert.throws(()=>C.range(examples,from,to));
  }
});
test('month length is correct, including leap years',()=>{
  assert.deepEqual(['2026-12','2027-02','2028-02','2027-04'].map(C.monthEnd),['2026-12-31','2027-02-28','2028-02-29','2027-04-30']);
  assert.throws(()=>C.monthEnd('2026-13'));
});
test('activity totals add up to their category and a full month matches the month filter',()=>{
  const s=C.tally(examples);
  s.stats.forEach((g,area)=>{
    assert.equal(g.types.length,C.types[area].length);
    for(const key of ['events','count'])assert.equal(g.types.reduce((n,x)=>n+x[key],0),g[key]);
  });
  assert.deepEqual(C.range(examples,'2026-12-01',C.monthEnd('2026-12')),C.rows(examples,'2026-12'));
});
