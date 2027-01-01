/* The same data model runs in a browser and in Node's test runner. */
'use strict';
const Journal = (() => {
  const schema = 'social-pedagogue-assistant/1';
  // Column order for labels. Journal records never store translated strings.
  const languages=['kk','ru','en'];
  const languageIndex=code=>Math.max(0,languages.indexOf(code));
  const columns=[
    ['Күні','Бағыт','Жұмыс түрі','Топ','Қатысу саны','Дерек көзі'],
    ['Дата','Направление','Вид работы','Группа','Участия','Источник'],
    ['Date','Category','Activity','Group','Attendance','Source']
  ];
  // Keep these positions stable for version 1 backup files.
  const groups = [['Кеңес беру','Консультации','Counselling'], ['Алдын алу','Профилактика','Prevention'],
    ['Әлеуметтік көмек','Социальная помощь','Social support'], ['Отбасымен жұмыс','Работа с семьёй','Family engagement']];
  const audiences = [['Оқушылар','Ученики','Students'],['Ата-аналар','Родители','Parents'],['Педагогтер','Педагоги','Teachers'],['Аралас топ','Смешанная группа','Mixed group']];
  const types = [
    [['Жеке кеңес','Индивидуальная консультация','Individual counselling'],['Топтық кеңес','Групповая консультация','Group counselling'],['Маманға бағыттау','Направление к специалисту','Specialist referral']],
    [['Буллингтің алдын алу','Профилактика травли','Bullying prevention'],['Қауіпсіз интернет','Безопасный интернет','Online safety'],['Құқықтық сауаттылық','Правовая грамотность','Legal literacy'],['Сабаққа қатысуды қолдау','Поддержка посещаемости','School attendance support'],['Қауіпсіз орта','Безопасная среда','Safe school environment']],
    [['Ыстық тамақты ұйымдастыру','Организация горячего питания','School meal coordination'],['Оқу құралдарымен қамту','Обеспечение учебными принадлежностями','School supplies'],['Көмекке өтініш қабылдау','Приём заявлений на помощь','Applications for assistance'],['Қайырымдылық акциясы','Благотворительная акция','Charity drive']],
    [['Ата-аналар жиналысы','Родительское собрание','Parent meeting'],['Отбасымен кездесу','Встреча с семьёй','Family meeting'],['Үйге бару','Посещение на дому','Home visit'],['Ата-аналарға арналған семинар','Семинар для родителей','Parent workshop']]
  ];
  const pad = n => String(n).padStart(2,'0');
  const iso = d => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
  function display(date,lang=0){
    if(languages[lang]!=='en')return date.split('-').reverse().join('.');
    const [year,month,day]=date.split('-');
    const shortMonths='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
    return Number(day)+' '+shortMonths[Number(month)-1]+' '+year;
  }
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
  // Both dates are included, so a quarter can be entered exactly as it is printed in the school calendar.
  const isRange=(from,to)=>validDate(from)&&validDate(to)&&from<=to;
  function range(records,from,to){
    if(!isRange(from,to))throw Error('Invalid period');
    return records.filter(r=>r.date>=from&&r.date<=to).sort((a,b)=>b.date.localeCompare(a.date));
  }
  const monthEnd=month=>{
    if(!isMonth(month))throw Error('Invalid month');
    const [y,m]=month.split('-').map(Number);
    return iso(new Date(y,m,0));
  };
  function tally(records){
    const empty=()=>({events:0,count:0});
    const stats=groups.map((_,area)=>({...empty(),types:types[area].map(empty)}));
    let count=0;
    for(const r of records){
      for(const s of [stats[r.area],stats[r.area].types[r.type]]){
        s.events++;
        s.count+=r.count;
      }
      count+=r.count;
    }
    return {events:records.length,count,stats};
  }
  function csv(records,lang=0,demo=false){
    if(!index(lang,languages))throw Error('Invalid language');
    const out=[columns[lang]];
    const source=(demo?['Үлгі','Пример','Sample']:['Журнал','Журнал','Journal'])[lang];
    for(const r of records){
      if(!valid(r))throw Error('Invalid record');
      out.push([languages[lang]==='en'?r.date:display(r.date,lang),groups[r.area][lang],types[r.area][r.type][lang],audiences[r.audience][lang],
        r.count,source]);
    }
    return '\uFEFF'+out.map(row=>row.map(v=>typeof v==='number'?v:'"'+v.replace(/"/g,'""')+'"').join(';')).join('\r\n')+'\r\n';
  }
  function demo(month){
    return [[27,1,0,0,24],[26,0,0,0,1],[24,3,0,1,18],[23,2,1,0,6],[22,0,1,0,5],
      [20,1,1,0,26],[18,0,0,1,1],[17,2,0,0,35],[16,0,0,0,1],[14,3,1,1,2],[13,1,2,0,19],
      [12,0,2,0,1],[11,1,4,0,23],[10,2,2,1,3],[9,0,1,2,6],[8,0,0,1,1],[6,1,3,0,9],[5,2,1,0,4]
    ].map(([d,area,type,audience,count],i)=>({id:(i+1).toString(16).padStart(16,'0'),date:month+'-'+pad(d),area,type,audience,count}));
  }
  return {schema,languages,languageIndex,columns,groups,audiences,types,pad,iso,display,validDate,shift,isRange,range,monthEnd,valid,pack,unpack,upsert,rows,tally,csv,demo};
})();
if(typeof module==='object') module.exports=Journal;
