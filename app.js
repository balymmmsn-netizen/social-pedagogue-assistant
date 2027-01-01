/**
 * Social Pedagogue Assistant
 * Project initiator and maintainer: Balnur Sydyk (@balymmmsn-netizen).
 * For pilot coordination in education or social services, see
 * https://github.com/balymmmsn-netizen/social-pedagogue-assistant#collaboration
 */
'use strict';
(() => {
const C=Journal, $=s=>document.querySelector(s), modal=$('#modal'), flash=$('#flash');
const storeKey='social-pedagogue.journal.v1';
const today=()=>C.iso(new Date());
const exampleMonth=C.shift(today().slice(0,7),-1), sample=C.demo(exampleMonth);
let lang=0, stored=null, memory=false, damaged=false, mine=[], pending, timer;
try{
  stored=localStorage.getItem(storeKey);
  lang=C.languageIndex(localStorage.getItem(storeKey+'.lang'));
} catch {memory=true;}
if(stored!==null)try{mine=C.unpack(stored);}catch{damaged=true;}
const lastMonth=()=>mine.map(r=>r.date.slice(0,7)).sort().pop()||today().slice(0,7);
let demo=stored===null, month=demo?exampleMonth:lastMonth(), page=0, area='',target='';
// Report period: one month, or any two dates (a quarter, half-year or school year).
let ranged=false, from='', to='';
const t=(kk,ru,en)=>[kk,ru,en][lang];
const names=()=>[t('Айлық шолу','Обзор','Overview'), t('Журнал','Журнал','Journal'),t('Есеп','Отчёт','Report'),t('Деректер','Данные','Data')];
const months=()=>t('Қаңтар Ақпан Наурыз Сәуір Мамыр Маусым Шілде Тамыз Қыркүйек Қазан Қараша Желтоқсан','Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь','January February March April May June July August September October November December').split(' ');
const period=()=>months()[Number(month.slice(-2))-1]+' '+month.slice(0,4);
const results=(filter=false)=>C.rows(demo?sample:mine,month,filter?area:'',filter?target:'');
const reportReady=()=>!ranged||C.isRange(from,to);
const reportRows=()=>!ranged?results():reportReady()?C.range(demo?sample:mine,from,to):[];
const reportSpan=()=>ranged?C.display(from,lang)+' – '+C.display(to,lang):period();
const reportName=()=>(demo?'demo-':'')+'report-'+(ranged?from+'_'+to:month)+'-'+C.languages[lang];
const paths={
 overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 journal:'M6 21h14V3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3Zm14-5H6a3 3 0 0 0-3 3M8 8h7m-7 4h5',
 report:'M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm7 0v6h6M8 17v-3m4 3v-6m4 6v-4',
 data:'M3 5a9 3 0 1 0 18 0 9 3 0 1 0-18 0v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9h.01',
 help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.01',
 lock:'M5 10h14v11H5ZM8 10V6a4 4 0 0 1 8 0v4m-4 5v2',
 a0:'M7 19 3 21l1.2-4.4a9 9 0 1 1 2.8 2.4ZM8 10h8m-8 4h5',
 a1:'M12 2 3.5 6v5q0 7 8.5 11 8.5-4 8.5-11V6L12 2Zm-4 10 3 3 5-6',
 a2:'M12 21 3.8 12C-2 4 8 0 12 7c4-7 14-3 8.2 5Z',
 a3:'M2 10 12 2l10 8m-17-2v13h5v-7h4v7h5V8',
 calendar:'M3 5h18v16H3zM7 3v5m10-5v5M3 11h18',
 add:'M12 4v16M4 12h16', close:'m6 6 12 12M18 6 6 18',
 prev:'m15 5-7 7 7 7', next:'m9 5 7 7-7 7',
 edit:'m15 5 4 4m-2-6 4 4L8 20l-5 1 1-5Z',
 print:'M6 9V3h12v6M6 18H2V9h20v9h-4M6 14h12v8H6zM18 12h.1'
};
const icon=id=>id?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id]}"/></svg>`:'';
const btn=(act,label,style='btn',ico='',attrs='')=>`<button type="button" class="${style}" data-act="${act}" ${attrs}>${icon(ico)}${label}</button>`;
const ib=(act,label,attrs='')=>btn(act,'','ic',act,`aria-label="${label}" title="${label}" ${attrs}`);
const option=(v,l,s)=>`<option value="${v}" ${String(v)===String(s)?'selected':''}>${l}</option>`;
const options=(list,s)=>list.map((l,i)=>option(i,l[lang],s)).join('');
const note=()=>t('Бір адам бірнеше рет қатысуы мүмкін.','Один человек может участвовать несколько раз.','A person who attends twice counts twice.');
function message(s){
  if(modal.open){$('#error').textContent=s;return;}
  clearTimeout(timer); flash.textContent=s; flash.hidden=false;
  timer=setTimeout(()=>flash.hidden=true,4200);
}
function save(list){
  try{
    const text=C.pack(list);
    if(!memory){
      if(damaged||localStorage.getItem(storeKey)!==stored){
        message(t('Журнал өзгерді немесе оқылмады. Бетті жаңартыңыз.','Журнал изменился или не читается. Обновите страницу.','The journal changed or could not be read. Reload the page.'));return false;
      }
      localStorage.setItem(storeKey,text);
      stored=text;
    }
    mine=list;
    return true;
  }catch{message(t('Сақтау мүмкін болмады. Деректер мен бос орынды тексеріңіз.','Не удалось сохранить. Проверьте данные и свободное место.','Unable to save. Check the entries and available storage.'));return false;}
}
function sidebar(){
  const logo=`<div class="logo"><img src="mark.svg" alt="" width="43" height="43"><b>Social Pedagogue<br><span>Assistant</span></b></div>`;
  const labels=['Қазақша','Русский','English'];
  const langs=`<div class="lang" role="group" aria-label="${t('Тіл','Язык','Language')}">${C.languages.map((code,i)=>
    btn(code,['ҚАЗ','РУС','EN'][i],'','',`lang="${code}" aria-label="${labels[i]}" title="${labels[i]}" aria-pressed="${lang===i}"`)
  ).join('')}</div>`;
  const help=t('Нұсқаулық','Справка','Help');
  const nav=names().map((s,i)=>btn('p'+i,s,'tab',['overview','journal','report','data'][i],i===page?'aria-current="page"':'')).join('');
  return `<header>${logo}<div class="row">${langs}${ib('help',help)}</div></header>
    <aside>${logo}<nav>${nav}</nav><div class="bottom">${btn('help',help,'tab','help')}${langs}
    <div class="lock">${icon('lock')}${t('Журнал осы браузерде сақталады','Журнал хранится в этом браузере','This journal is stored in this browser.')}</div></div></aside>`;
}
function top(){
  const date=page===2&&ranged?'':`<div class="date">${ib('prev',t('Өткен ай','Предыдущий месяц','Previous month'),month==='2000-01'?'disabled':'')}
    ${btn('month',period(),'ic','calendar')}${ib('next',t('Келесі ай','Следующий месяц','Next month'),month==='2099-12'?'disabled':'')}</div>`;
  const action=page===2?btn('print',t('Басып шығару','Печать','Print'),'btn green','print',reportReady()?'':'disabled'):
    btn('add',t('Жазба қосу','Добавить','Add entry'),'btn green','add',damaged?'disabled':'');
  const title=[t('Айлық шолу','Обзор за месяц','Monthly overview'),t('Жұмыс журналы','Журнал работы','Activity journal'),ranged?t('Кезең есебі','Отчёт за период','Period report'):t('Айлық есеп','Отчёт за месяц','Monthly report'),names()[3]][page];
  let out=`<div class="top split"><h1>${title}</h1>${page===3?'':`<div class="row">${date}${action}</div>`}</div>`;
  if(memory)out+=`<p class="banner">${t('Сақтау өшірулі. Бетті жаппас бұрын JSON көшірмесін жүктеңіз.','Хранилище недоступно. Скачайте JSON до закрытия страницы.','Storage is unavailable. Download a JSON backup before closing this page.')}</p>`;
  if(damaged)out+=`<p class="banner">${t('Журнал оқылмады. Бастапқы көшірмені «Деректер» бөлімінен сақтаңыз.','Журнал не читается. Сохраните оригинал в разделе «Данные».','Cannot read the journal. Save the original file from the Data tab.')}</p>`;
  if(demo&&page!==3)out+=`<div class="banner">${icon('info')}<span><b>${t('Үлгі деректер.','Пример данных.','Sample data.')}</b> ${t('Бұл жазбалар жеке журналыңызға қосылмайды.','Эти записи не попадут в ваш журнал.','These entries won’t appear in your journal.')}</span>
  ${btn('personal',t('Өз журналымды ашу','Открыть мой журнал','Open my journal'),'link')}</div>`;
  return out;
}
function table(rows){
  if(!rows.length)return `<div class="empty">${icon('journal')}<h3>${t('Жазба табылмады','Записей нет','No entries found')}</h3>
    <p>${page===1&&(area||target)?t('Сүзгіні өзгертіп көріңіз.','Измените фильтр.','Try changing the filters.'):t('Басқа айды таңдаңыз немесе жаңа жазба қосыңыз.','Выберите другой месяц или добавьте запись.','Choose another month or add an entry.')}</p>
    ${demo?btn('examples',t('Үлгі айға оралу','К примеру','Back to sample month')):''}</div>`;
  const headers=C.columns[lang].slice(0,5);
  const data=rows.map(r=>{
    const date=C.display(r.date,lang), label=C.types[r.area][r.type][lang];
    const edit=ib('edit',t('Өңдеу','Изменить','Edit')+' · '+date+' · '+label,`data-id="${r.id}"`);
    return `<tr><td class="day">${date}</td><td class="group"><span class="pill g${r.area}">${icon('a'+r.area)}${C.groups[r.area][lang]}</span></td>
    <td class="work">${label}</td><td class="who">${C.audiences[r.audience][lang]}</td><td class="num" data-unit="${t('қатысу','уч.','attended')}">${r.count}</td>
    ${demo?'':`<td class="edit">${edit}</td>`}</tr>`;
  }).join('');
  return `<table class="log"><thead><tr>${headers.map((s,i)=>`<th class="${i===4?'num':''}">${s}</th>`).join('')}${demo?'':'<th class="edit"></th>'}</tr></thead><tbody>${data}</tbody></table>`;
}
function overview(){
  const rows=results(), s=C.tally(rows);
  const bars=s.stats.map((g,i)=>`<div class="bar g${i}"><div class="split">${C.groups[i][lang]}<b>${g.events}</b></div>
    <div class="track"><i style="width:${s.events?100*g.events/s.events:0}%"></i></div></div>`).join('');
  return `<div class="cards"><section class="hero"><div>${t('Өткізілген жұмыс саны','Проведено мероприятий','Activities this month')}<div class="big">${s.events}</div></div>
    <div><div class="metric">${t(`<b>${s.count}</b> қатысу`,`<b>${s.count}</b> участий`,`Total attendance <b>${s.count}</b>`)}</div><p>${note()}</p></div></section>
    <section class="box bars"><h2>${t('Жұмыс бағыттары','Направления работы','Activities by category')}</h2>${bars}</section></div>
    <section class="box"><div class="split head"><h2>${t('Соңғы жазбалар','Последние записи','Recent entries')}</h2>
    ${btn('p1',t('Барлық жазба','Все записи','All entries'),'link')}</div>${table(rows.slice(0,5))}</section>`;
}
function journal(){
  const rows=results(true);
  return `<section class="box"><div class="filters row">
  <select id="area" aria-label="${t('Бағыт','Направление','Category')}">${option('',t('Барлық бағыт','Все направления','All categories'),area)+options(C.groups,area)}</select>
  <select id="target" aria-label="${t('Топ','Группа','Group')}">${option('',t('Барлық топ','Все группы','All groups'),target)+options(C.audiences,target)}</select>
  ${btn('csv','CSV','btn','report',rows.length?'':'disabled')}</div>
  <div class="split head"><span>${t('Жазба саны','Записей','Entries')} · ${rows.length}</span>${area||target?btn('reset',t('Сүзгіні тазалау','Сбросить фильтры','Clear filters'),'link'):''}</div>${table(rows)}</section>`;
}
// One description of the report feeds the screen, the printed page and the Word file.
function reportParts(){
  const s=C.tally(reportRows()), cells=(label,g)=>[label,g.events,g.count];
  return {
    language:C.languages[lang],
    sample:demo?t('ҮЛГІ ДЕРЕКТЕР','ПРИМЕР ДАННЫХ','SAMPLE DATA'):'',
    title:ranged?t('Әлеуметтік педагогтің есебі','Отчёт социального педагога','Report of the school social pedagogue'):
      t('Әлеуметтік педагогтің айлық есебі','Ежемесячный отчёт социального педагога','Monthly report for the school social pedagogue'),
    period:reportSpan(),
    summary:ranged?t(`Осы кезеңде өткізілген жұмыс саны — ${s.events}. Жалпы қатысу саны — ${s.count}.`,`Число мероприятий за период — ${s.events}. Всего участий — ${s.count}.`,
      `${s.events===1?'There was 1 activity':'There were '+s.events+' activities'} in this period. Total attendance was ${s.count}.`):
      t(`Ай ішінде өткізілген жұмыс саны — ${s.events}. Жалпы қатысу саны — ${s.count}.`,`Число мероприятий за месяц — ${s.events}. Всего участий — ${s.count}.`,
      `${s.events===1?'There was 1 activity':'There were '+s.events+' activities'} this month. Total attendance was ${s.count}.`),
    headers:[t('Жұмыс бағыты','Направление','Category'),t('Жұмыс саны','Мероприятия','Activities'),t('Қатысу саны','Участия','Attendance')],
    groups:s.stats.map((g,i)=>({cells:cells(C.groups[i][lang],g),types:g.types.map((x,k)=>cells(C.types[i][k][lang],x)).filter(x=>x[1])})),
    total:cells(t('Барлығы','Всего','Total'),s),
    note:t('Әр жазба бір жұмыс ретінде есептеледі. Қатысу саны барлық жазба бойынша қосылады. ','Одна запись соответствует одному мероприятию. Участия суммируются по всем записям. ','Each entry counts as one activity. Attendance is summed across all entries. ')+note(),
    school:t('Мектеп','Школа','School'),
    signature:t('Әлеуметтік педагог','Социальный педагог','Social pedagogue'),
    signed:t('Қолы','Подпись','Signature')
  };
}
function reportBody(){
  if(!reportReady())return `<div class="box empty">${icon('calendar')}<h3>${t('Кезең дұрыс таңдалмаған','Период указан неверно','Check the dates')}</h3>
    <p>${t('Басталу күні аяқталу күнінен кеш болмауы керек.','Дата начала не должна быть позже даты окончания.','The start date must not be later than the end date.')}</p></div>`;
  const r=reportParts();
  const row=([label,events,count],style='')=>`<tr${style?` class="${style}"`:''}><td>${label}</td><td class="num">${events}</td><td class="num">${count}</td></tr>`;
  return `<article class="box"><div class="pad">${r.sample?`<b>${r.sample}</b>`:''}<h2>${r.title}</h2>
  <b>${r.period}</b><p class="print">${r.school} __________________________________</p><p>${r.summary}</p></div>
  <table><thead><tr>${r.headers.map((h,i)=>`<th${i?' class="num"':''}>${h}</th>`).join('')}</tr></thead>
  <tbody>${r.groups.map(g=>row(g.cells,'main')+g.types.map(x=>row(x,'sub')).join('')).join('')}</tbody><tfoot>${row(r.total)}</tfoot></table>
  <div class="pad"><small>${r.note}</small>
  <p class="print">${r.signature} ____________________ &nbsp; ${r.signed} __________</p></div></article>
  <p class="hint">${t('PDF алу үшін басып шығару терезесінде «PDF ретінде сақтау» тармағын таңдаңыз.','Для PDF выберите «Сохранить как PDF» в окне печати.','To save a PDF, choose “Save as PDF” in the print window.')}</p>`;
}
function report(){
  const choice=(act,label,on)=>btn(act,label,'','',`aria-pressed="${on}"`);
  const day=(id,label,value)=>`<label>${label}<input type="date" id="${id}" value="${value}" min="2000-01-01" max="2099-12-31"></label>`;
  const ready=reportReady();
  return `<div class="row toolbar"><div class="lang" role="group" aria-label="${t('Есеп кезеңі','Период отчёта','Report period')}">
    ${choice('monthly',t('Бір ай','Месяц','Month'),!ranged)}${choice('ranged',t('Тоқсан / кезең','Четверть / период','Quarter / period'),ranged)}</div>
  ${ranged?`<div class="row dates">${day('from',t('Басталуы','Начало','From'),from)}${day('to',t('Аяқталуы','Окончание','To'),to)}</div>`:''}
  <div class="row exports">${btn('word',t('Word файлы','Файл Word','Word file'),'btn','report',ready?'':'disabled')}${btn('copy',t('Мәтінді көшіру','Копировать текст','Copy report'),'btn','',ready?'':'disabled')}${btn('csv','CSV','btn','report',reportRows().length?'':'disabled')}</div></div>
  <div id="report">${reportBody()}</div>`;
}
function dataPage(){
  const box=(h,p,b)=>`<section class="box pad"><h2>${h}</h2><p>${p}</p><div class="row">${b}</div></section>`;
  return box(t('Жеке журнал','Личный журнал','My journal')+' · '+mine.length,
  t('Жазбалар тек осы браузерде сақталады. Браузер деректерін тазаламас бұрын барлық айдың көшірмесін сақтаңыз. Үлгі жазбалар көшірмеге кірмейді.','Записи хранятся только в этом браузере. Перед его очисткой сохраните копию за все месяцы. Примеры в копию не входят.','Entries stay in this browser. Before clearing browser data, back up all months. The backup excludes sample entries.'),
  btn('backup',t('JSON көшірмесін сақтау','Скачать копию JSON','Download JSON backup'),'btn green','',mine.length||damaged?'':'disabled')+btn('restore',t('Көшірмеден қалпына келтіру','Восстановить из копии','Restore from backup'),'btn','',damaged?'disabled':''))+
  box(t('Үлгі журнал','Пример журнала','Sample journal'),t('18 ойдан құрастырылған жазбаны жеке деректеріңізді өзгертпей қарап көріңіз.','Посмотрите 18 вымышленных записей без изменения своих данных.','Explore 18 fictional entries without changing your own data.'),
    btn('examples',t('Үлгіні қарау','Посмотреть пример','View sample'))+btn('personal',t('Өз журналымды ашу','Открыть мой журнал','Open my journal')))+
  box(t('Деректерді қорғау','Защита данных','Privacy'),t('Оқушылардың аты-жөні сұралмайды. Жазбалар серверге жіберілмейді. Осы браузерге кірген адам журналды да көре алады.','Имена учеников не запрашиваются. Записи не отправляются на сервер. Другие пользователи этого браузера могут видеть журнал.','The journal does not ask for student names or send entries to a server. Anyone using this browser profile can see your journal.'),
    btn('clear',t('Жеке журналды тазалау','Очистить личный журнал','Clear my journal'),'btn red','',mine.length?'':'disabled'));
}
function render(){
  document.documentElement.lang=C.languages[lang];
  $('meta[name="description"]').content=t('Әлеуметтік педагогтің жұмыс журналы мен айлық есебі.','Журнал работы и ежемесячный отчёт социального педагога.','Activity journal and monthly reports for school social pedagogues.');
  document.title=names()[page]+' · Social Pedagogue Assistant';
  $('#layout').innerHTML=sidebar()+'<main><div class="body">'+top()+[overview,journal,report,dataPage][page]()+'</div></main>';
}
function navigate(n){
  page=n; area=''; target=''; render(); window.scrollTo(0,0);
}
function show(h,html){
  modal.innerHTML=`<div class="split"><h2 id="heading">${h}</h2>${ib('close',t('Жабу','Закрыть','Close'))}</div>${html}<p role="alert" id="error"></p>`;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
const cancel=()=>btn('close',t('Бас тарту','Отмена','Cancel'));
function confirmAction(title,desc,task,label){
  show(title,`<p>${desc}</p><div class="actions row">${cancel()}${btn(task,label,'btn red')}</div>`);
}
function calendar(){
  const mm=months().map((m,i)=>option(C.pad(i+1),m,month.slice(-2))).join('');
  const yy=Array.from({length:100},(_,i)=>option(2000+i,2000+i,month.slice(0,4))).join('');
  show(t('Есепті ай','Отчётный месяц','Reporting month'),`<form id="period"><label>${t('Ай','Месяц','Month')}<select name="m">${mm}</select></label>
  <label>${t('Жыл','Год','Year')}<select name="y">${yy}</select></label><div class="actions row">${btn('now',t('Осы ай','Текущий месяц','This month'),'link')}
  <button class="btn green">${t('Таңдау','Выбрать','Select')}</button></div></form>`);
}
function editor(r){
  const group=r?.area??Number(area);
  const day=r?.date||(demo||month===today().slice(0,7)?today():month+'-01');
  const text=demo?t('Жаңа жазба жеке журналға сақталады.','Запись сохранится в личном журнале.','This entry will be saved in your personal journal.'):t('Тек жиынтық санды енгізіңіз.','Укажите только общие числа.','Enter the total number of people who attended.');
  show(r?t('Жазбаны өңдеу','Изменить запись','Edit entry'):t('Жаңа жазба','Новая запись','New entry'),`<p>${text}</p>
    <form id="record" novalidate data-id="${r?.id||''}">
    <label>${t('Күні','Дата','Date')}<input name="date" type="date" value="${day}" required min="2000-01-01" max="2099-12-31"></label>
    <label>${t('Жұмыс бағыты','Направление','Category')}<select name="area">${options(C.groups,group)}</select></label>
    <label>${t('Жұмыс түрі','Вид работы','Activity')}<select name="type">${options(C.types[group],r?.type)}</select></label>
    <div class="pair"><label>${t('Қатысушылар тобы','Группа','Participant group')}<select name="audience">${options(C.audiences,r?.audience??Number(target))}</select></label>
    <label>${t('Қатысушы саны','Участников','Number of participants')}<input type="number" name="count" required min="1" max="99999" step="1" inputmode="numeric" value="${r?.count??''}" placeholder="1–99 999"></label></div>
    <div class="row actions">${r?btn('remove',t('Жою','Удалить','Delete'),'link red','','data-id="'+r.id+'"'):''}${cancel()}
    <button class="btn green">${t('Сақтау','Сохранить','Save')}</button></div></form>`);
}
function help(){
  const text=[
    [t('Алғашқы жазба','Первая запись','Your first entry'),t('«Жазба қосу» батырмасын басыңыз. Күні мен жұмыс түрін таңдап, топтағы қатысушылар санын енгізіңіз. Әр кездесуді бір рет тіркеңіз.','Нажмите «Добавить». Выберите дату и вид работы. Укажите группу и число участников. Каждую встречу вносите один раз.','Select “Add entry”. Choose the date and activity, then enter the group and the number of participants. Record each activity once.')],
    [t('Қатысу саны','Число участий','Attendance'),t('Бір оқушы екі кездесуге келсе, бұл екі қатысу болып есептеледі. Журнал бірегей оқушылар санын анықтамайды.','Ученик, пришедший на две встречи, учитывается два раза. Система не подсчитывает уникальных учеников.','A student who attends two sessions counts twice. The journal does not track individual students.')],
    [t('Есеп алу','Отчёт','Reports'),t('«Есеп» бөлімінде бір айды немесе екі күннің арасын таңдаңыз. Тоқсанның басталу және аяқталу күндерін мектептің оқу жылы кестесінен алыңыз. «Word файлы» түймесі дайын құжатты жүктейді. Журналдан сүзгіге сәйкес жолдарды CSV файлына жүктеуге болады.','В разделе «Отчёт» выберите месяц или период между двумя датами. Даты четверти возьмите из школьного календаря. Кнопка «Файл Word» скачает готовый документ. В журнале можно сохранить отфильтрованные строки в CSV.','In the Report tab, choose a month or any two dates. Take the quarter dates from your school calendar. “Word file” downloads a finished document. To export only the entries that match your filters, choose CSV in the Journal tab.')],
    [t('Сақтық көшірме','Резервное копирование','Backups'),t('Басқа құрылғыға көшіру үшін «Деректер» бөлімінде JSON көшірмесін сақтап, оны жаңа құрылғыда қалпына келтіріңіз.','В разделе «Данные» сохраните копию JSON и восстановите её на другом устройстве.','To move your journal to another device, download a JSON backup from the Data tab and restore it on the new device.')]
  ];
  show(t('Нұсқаулық','Справка','Help'),text.map(([h,p])=>`<h3>${h}</h3><p>${p}</p>`).join('')+btn('close',t('Түсінікті','Понятно','Got it'),'btn green'));
}
function download(name,content,type){
  const a=document.createElement('a');
  const url=URL.createObjectURL(new Blob([content],{type}));
  a.href=url; a.download=name; document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function copyReport(){
  const article=$('article');
  const manual=()=>{
    const range=document.createRange(), selection=getSelection();
    range.selectNodeContents(article);selection.removeAllRanges();selection.addRange(range);
    message(t('Мәтін белгіленді. «Көшіру» пәрменін таңдаңыз.','Текст выделен. Выберите «Копировать».','Report selected. Choose Copy.'));
  };
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(article.innerText).then(()=>message(t('Есеп көшірілді','Отчёт скопирован','Report copied')),manual);
  else manual();
}
function replaceAll(list){
  if(list&&save(list)){
    demo=false;month=lastMonth();modal.close();navigate(0);message(t('Журнал жаңартылды','Журнал обновлён','Journal updated'));
  }
}
$('#file').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
    if(file.size>6000000)throw Error('File too large');
    pending=C.unpack(await file.text());
    confirmAction(t('Журналды қалпына келтіру','Восстановить журнал','Restore journal'),
      t(`Көшірмедегі жазба саны — ${pending.length}. Ол қазіргі ${mine.length} жазбаның барлығын алмастырады.`,
      `В копии записей — ${pending.length}. Она заменит все текущие записи (${mine.length}).`,
      `This backup contains ${pending.length} ${pending.length===1?'entry':'entries'}. Restoring it will replace your entire journal (${mine.length} ${mine.length===1?'entry':'entries'}).`),'replace',t('Алмастыру','Заменить','Replace'));
  }catch{pending=null;message(t('Көшірме жарамсыз. Журнал өзгерген жоқ.','Файл не принят. Журнал не изменён.','Invalid backup. Your journal is unchanged.'));}
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.name==='area')$('select[name="type"]').innerHTML=options(C.types[Number(el.value)],0);
  if(el.id==='from'||el.id==='to'){
    if(el.id==='from')from=el.value;else to=el.value;
    $('#report').innerHTML=reportBody();
    for(const act of ['word','copy','print'])$('.top [data-act='+act+'],.toolbar [data-act='+act+']').disabled=!reportReady();
    $('.toolbar [data-act=csv]').disabled=!reportRows().length;
  }
  if(el.id==='area'||el.id==='target'){
    if(el.id==='area')area=el.value;else target=el.value;
    render();$('#'+el.id).focus();
  }
});
modal.addEventListener('submit',e=>{
  e.preventDefault();
  const form=e.target, data=new FormData(form);
  if(form.id==='period'){
    month=data.get('y')+'-'+data.get('m');modal.close();render();return;
  }
  if(!form.checkValidity()){
    const dateInvalid=!form.elements.date.validity.valid;
    message(dateInvalid?t('2000–2099 жылдар аралығындағы күнді таңдаңыз.','Укажите дату с 2000 по 2099 год.','Choose a valid date between 2000 and 2099.'):
      t('Қатысушы санын 1–99 999 аралығындағы бүтін санмен енгізіңіз.','Введите целое число участников от 1 до 99 999.','Enter a whole number of participants between 1 and 99,999.'));
    form.querySelector(':invalid').focus();
    return;
  }
  const id=form.dataset.id||Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');
  const record={id,date:data.get('date')};
  for(const k of ['area','type','audience','count'])record[k]=Number(data.get(k));
  if(!C.valid(record)){message(t('Мәндерді тексеріңіз.','Проверьте данные.','Check the values and try again.'));return;}
  if(!save(C.upsert(mine,record)))return;
  demo=false;month=record.date.slice(0,7);modal.close();navigate(page);
  message(memory?t('Жазба осы бет жабылғанша сақталады','Запись доступна до закрытия страницы','This entry is available until you close the page.'):t('Жазба сақталды','Запись сохранена','Entry saved'));
});
modal.addEventListener('close',()=>pending=null);
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');
  if(!el)return;
  const {act,id}=el.dataset;
  switch(act){
    case 'p0':case 'p1':case 'p2':case 'p3':navigate(Number(act[1]));break;
    case 'kk':case 'ru':case 'en':
      lang=C.languageIndex(act);
      try{localStorage.setItem(storeKey+'.lang',act);}catch{}
      flash.hidden=true;
      render();
      document.querySelectorAll('[data-act="'+act+'"]').forEach(b=>{if(b.offsetWidth)b.focus({preventScroll:true});});
      break;
    case 'personal':case 'examples':demo=act==='examples';month=demo?exampleMonth:lastMonth();navigate(0);break;
    case 'prev':case 'next':month=C.shift(month,act==='prev'?-1:1);render();break;
    case 'month':calendar();break;
    case 'now':month=today().slice(0,7);modal.close();render();break;
    case 'add':editor();break;
    case 'edit':editor(mine.find(r=>r.id===id));break;
    case 'remove':
      confirmAction(t('Жазбаны жою','Удалить запись','Delete entry'),t('Жазба журналдан және айлық есептен алынады.','Запись будет удалена из журнала и отчёта.','This will remove the entry from the journal and the monthly report.'),'delete',t('Жою','Удалить','Delete'));
      $('[data-act=delete]').dataset.id=id;break;
    case 'delete':if(save(mine.filter(r=>r.id!==id))){modal.close();render();message(t('Жазба жойылды','Запись удалена','Entry deleted'));}break;
    case 'close':modal.close();break;
    case 'help':help();break;
    case 'reset':navigate(1);break;
    case 'monthly':ranged=false;render();$('[data-act=monthly]').focus();break;
    case 'ranged':
      if(!from||!to){from=C.shift(month,-2)+'-01';to=C.monthEnd(month);}
      ranged=true;render();$('[data-act=ranged]').focus();break;
    case 'word':download(reportName()+'.docx',WordReport.build(reportParts()),'application/vnd.openxmlformats-officedocument.wordprocessingml.document');break;
    case 'print':window.print();break;
    case 'copy':copyReport();break;
    case 'csv':{
      const name=page===2&&ranged?from+'_'+to:month;
      download((demo?'demo-':'')+'journal-'+name+'-'+C.languages[lang]+'.csv',C.csv(page===2?reportRows():results(true),lang,demo),'text/csv;charset=utf-8');break;
    }
    case 'backup':download('journal-'+today()+'.json',damaged?stored:C.pack(mine),'application/json');break;
    case 'restore':$('#file').click();break;
    case 'replace':replaceAll(pending);break;
    case 'clear':confirmAction(t('Журналды тазалау','Очистить журнал','Clear journal'),t('Барлық айдың жазбалары жойылады. Көшірмесіз қалпына келтіру мүмкін емес.','Будут удалены записи за все месяцы. Без копии восстановить их нельзя.','This will delete entries for every month. You will need a backup to restore them.'),'empty',t('Барлығын жою','Удалить всё','Delete all'));break;
    case 'empty':replaceAll([]);break;
  }
});
render();
})();
