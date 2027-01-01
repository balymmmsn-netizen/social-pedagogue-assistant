/* The same data model runs in a browser and in Node's test runner. */
'use strict';
const Journal = (() => {
  const schema = 'social-pedagogue-assistant/1';
  // Keep these positions stable for version 1 backup files.
  const groups = [['Кеңес беру','Консультации'], ['Алдын алу','Профилактика'],
    ['Әлеуметтік көмек','Социальная помощь'], ['Отбасымен жұмыс','Работа с семьёй']];
  const audiences = [['Оқушылар','Ученики'],['Ата-аналар','Родители'],['Педагогтер','Педагоги'],['Аралас топ','Смешанная группа']];
  const types = [
    [['Жеке кеңес','Индивидуальная консультация'],['Топтық кеңес','Групповая консультация'],['Маманға бағыттау','Направление к специалисту']],
    [['Буллингтің алдын алу','Профилактика травли'],['Қауіпсіз интернет','Безопасный интернет'],['Құқықтық сауаттылық','Правовая грамотность'],['Сабаққа қатысуды қолдау','Поддержка посещаемости'],['Қауіпсіз орта','Безопасная среда']],
    [['Ыстық тамақты ұйымдастыру','Организация горячего питания'],['Оқу құралдарымен қамту','Обеспечение учебными принадлежностями'],['Көмекке өтініш қабылдау','Приём заявлений на помощь'],['Қайырымдылық акциясы','Благотворительная акция']],
    [['Ата-аналар жиналысы','Родительское собрание'],['Отбасымен кездесу','Встреча с семьёй'],['Үйге бару','Посещение на дому'],['Ата-аналарға арналған семинар','Семинар для родителей']]
  ];
  const pad = n => String(n).padStart(2,'0');
  const iso = d => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
  const display = date => date.split('-').reverse().join('.');
  const isMonth = s => typeof s==='string' && /^20\d{2}-(0[1-9]|1[0-2])$/.test(s);
  function validDate(date){
    if(typeof date!=='string' || !/^20\d{2}-\d\d-\d\d$/.test(date))return false;
    const [y,m,d] = date.split('-').map(Number);
    return iso(new Date(y,m-1,d))===date;
  }
  function shift(month,n){
    if(!isMonth(month)||!Number.isInteger(n))throw Error('Invalid month');
    const [y,m]=month.split('-').map(Number);
    const next=iso(new Date(y,m-1+n,1)).slice(0,7);
    return isMonth(next)?next:month;
  }
  const keys=(v,names)=>v && typeof v==='object' && !Array.isArray(v) && Object.keys(v).sort().join(',')===names;
  const index=(n,items)=>Number.isInteger(n)&&n>=0&&n<items.length;
  function valid(r){
    return !!(keys(r,'area,audience,count,date,id,type') && typeof r.id==='string' && /^[0-9a-f]{16}$/.test(r.id)
      && validDate(r.date) && index(r.area,groups) && index(r.type,types[r.area]) && index(r.audience,audiences)
      && Number.isInteger(r.count) && r.count>0 && r.count<=99999);
  }
  function validate(data){
    if(!keys(data,'records,schema')||data.schema!==schema||!Array.isArray(data.records)||data.records.length>30000||
      !data.records.every(valid)||new Set(data.records.map(r=>r.id)).size!==data.records.length)
      throw Error('Invalid journal');
    return data.records;
  }
  function unpack(text){
    if(typeof text!=='string'||text.length>6000000)throw Error('Invalid file');
    return validate(JSON.parse(text));
  }
  function pack(records){
    validate({schema,records});
    return JSON.stringify({schema,records});
  }
  function upsert(records,r){
    if(!valid(r))throw Error('Invalid record');
    return records.some(x=>x.id===r.id)?records.map(x=>x.id===r.id?r:x):[r,...records];
  }
  function rows(records,month,area='',audience=''){
    if(!isMonth(month))throw Error('Invalid month');
    return records.filter(r=>r.date.startsWith(month)&&(area===''||r.area===Number(area))&&
      (audience===''||r.audience===Number(audience))).sort((a,b)=>b.date.localeCompare(a.date));
  }
  function tally(records){
    const stats=groups.map(()=>({events:0,count:0}));
    let count=0;
    for(const r of records){
      stats[r.area].events++;
      stats[r.area].count+=r.count;
      count+=r.count;
    }
    return {events:records.length,count,stats};
  }
  function csv(records,lang=0,demo=false){
    const out=[lang?['Дата','Направление','Вид работы','Группа','Участия','Источник']:
      ['Күні','Бағыт','Жұмыс түрі','Топ','Қатысу саны','Дерек көзі']];
    for(const r of records){
      if(!valid(r))throw Error('Invalid record');
      out.push([display(r.date),groups[r.area][lang],types[r.area][r.type][lang],audiences[r.audience][lang],
        r.count,demo?['Үлгі','Пример'][lang]:'Журнал']);
    }
    return '\uFEFF'+out.map(row=>row.map(v=>typeof v==='number'?v:'"'+v.replace(/"/g,'""')+'"').join(';')).join('\r\n')+'\r\n';
  }
  function demo(month){
    return [[27,1,0,0,24],[26,0,0,0,1],[24,3,0,1,18],[23,2,1,0,6],[22,0,1,0,5],
      [20,1,1,0,26],[18,0,0,1,1],[17,2,0,0,35],[16,0,0,0,1],[14,3,1,1,2],[13,1,2,0,19],
      [12,0,2,0,1],[11,1,4,0,23],[10,2,2,1,3],[9,0,1,2,6],[8,0,0,1,1],[6,1,3,0,9],[5,2,1,0,4]
    ].map(([d,area,type,audience,count],i)=>({id:(i+1).toString(16).padStart(16,'0'),date:month+'-'+pad(d),area,type,audience,count}));
  }
  return {schema,groups,audiences,types,pad,iso,display,validDate,shift,valid,pack,unpack,upsert,rows,tally,csv,demo};
})();
if(typeof module==='object') module.exports=Journal;
