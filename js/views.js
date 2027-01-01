/** Turns the state of the app into HTML. Every text comes from the locale files and the catalogue. Values in attributes are escaped. */
'use strict';
const Views = ((Catalogue, Calendar, Model, Reports) => {
  const paths = {
    overview: 'M4 20V10m5 10V4m6 16v-8m5 8V7',
    journal: 'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 0v18m4-13h3m-3 4h3',
    report: 'M6 3h8l5 5v13H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm8 0v5h5M9 13h6m-6 4h4',
    plan: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8.500 15.500l2 2 4.500-4.500',
    data: 'M4 6c0-1.700 3.600-3 8-3s8 1.300 8 3-3.600 3-8 3-8-1.300-8-3Zm0 0v12c0 1.700 3.600 3 8 3s8-1.300 8-3V6M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3',
    help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-2.500-11.500a2.500 2.500 0 1 1 3.600 2.200c-.8.4-1.100.9-1.100 1.800m0 3h.01',
    lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
    add: 'M12 5v14M5 12h14',
    edit: 'm15 5 4 4M4 20l1-4L16 5l3 3L8 19l-4 1Z',
    close: 'm6 6 12 12M18 6 6 18',
    previous: 'm14 6-6 6 6 6',
    next: 'm10 6 6 6-6 6',
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;

  const escape = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);

  // data-key lets the app return the keyboard focus to the same control after the page is redrawn.
  function button(act, text, {style = 'button', glyph = '', value = '', label = '', pressed, disabled = false, extra = ''} = {}) {
    const attributes = [
      `type="button" class="${style}" data-act="${act}" data-key="${act}:${escape(value)}"`,
      value !== '' ? `data-value="${escape(value)}"` : '',
      label ? `aria-label="${label}" title="${label}"` : '',
      pressed === undefined ? '' : `aria-pressed="${pressed}"`,
      disabled ? 'disabled' : '',
      extra,
    ];
    return `<button ${attributes.filter(Boolean).join(' ')}>${glyph ? icon(glyph) : ''}${text}</button>`;
  }
  const iconButton = (act, glyph, label, options = {}) => button(act, '', {style: 'icon-button', glyph, label, ...options});
  const option = (value, text, selected) => `<option value="${escape(value)}"${value === selected ? ' selected' : ''}>${text}</option>`;
  const dot = category => `<i class="dot ${category}" aria-hidden="true"></i>`;
  // Extra words for screen readers. They follow the visible text, so voice control users can say what they see.
  const spoken = text => `<span class="spoken">${text}</span>`;
  const meter = (value, label) =>
    `<span class="meter" role="img" aria-label="${label}"><i style="width:${Math.min(100, value)}%"></i></span>`;

  const views = language => {
    const {t, number, date, range, code} = language;
    const name = (kind, id) => Catalogue.find(kind, id).label[code];

    // ---- Frame around every page ----

    const pages = ['overview', 'journal', 'report', 'plan', 'data'];

    function masthead(app) {
      const links = pages.map(
        page => `<a href="#${page}" data-key="nav:${page}"${page === app.page ? ' aria-current="page"' : ''}>${icon(page)}<span>${t(`nav.${page}`)}</span></a>`
      );
      const languages = app.languages.map(({code: id, short, full}) =>
        button('language', short + spoken(` ${full}`), {style: '', value: id, pressed: id === code, extra: `lang="${id}"`})
      );
      return `<a class="brand" href="#overview"><img src="assets/icon.svg" alt="" width="40" height="40"><span>Social Pedagogue <b>Assistant</b></span></a>
        <nav aria-label="${t('ui.menu')}">${links.join('')}</nav>
        <div class="tools"><div class="segments" role="group" aria-label="${t('ui.language')}">${languages.join('')}</div>${iconButton('help', 'help', t('ui.help'))}</div>
        <p class="private">${icon('lock')}<span>${t('ui.private')}</span></p>`;
    }

    function head(title, action = '') {
      return `<div class="page-head"><h1 tabindex="-1">${title}</h1>${action}</div>`;
    }

    const banner = (text, action = '', style = '') => `<div class="banner ${style}"><p>${text}</p>${action}</div>`;

    function banners(app) {
      const list = [];
      if (app.update) list.push(banner(t('message.update'), button('update', t('message.updateNow'), {style: 'link'})));
      if (app.storage === 'memory') list.push(banner(t('message.memory')));
      if (app.storage === 'damaged') list.push(banner(t('message.damaged'), button('rescue', t('message.rescue'), {style: 'link'})));
      if (app.reminder && !app.sample) {
        const entries = t('count.entries', {n: app.reminder});
        list.push(banner(t('data.reminder', {entries}), button('backup', t('data.backup'), {style: 'link'})));
      }
      if (app.sample && app.page !== 'overview' && app.page !== 'data')
        list.push(banner(`<b>${t('sample.badge')}.</b> ${t('sample.text')}`, button('own', ownLabel(app), {style: 'link'})));
      return list.join('');
    }

    const ownLabel = app => t(app.ownEntries ? 'sample.back' : 'sample.start');

    // ---- The school-year strip: a chart of the year that also chooses the period ----

    function strip(app) {
      const {period, quarters, journal} = app;
      const months = Calendar.yearMonths(period.year);
      const [first, last] = Calendar.yearRange(period.year);
      const counts = new Map();
      for (const record of journal.records)
        if (record.date >= first && record.date <= last) counts.set(record.date.slice(0, 7), (counts.get(record.date.slice(0, 7)) || 0) + 1);
      const highest = Math.max(1, ...counts.values());
      const [from, to] = Reports.span(period, quarters);
      const thisMonth = app.today.slice(0, 7);

      const columns = months.map(({year, month}, i) => {
        const key = `${year}-${Calendar.pad(month)}`;
        const n = counts.get(key) || 0;
        // A month is highlighted when its middle falls inside the period, so quarters that start mid-month look right.
        const inside = period.kind === 'month' ? period.month === month : from <= `${key}-15` && to >= `${key}-15`;
        const words = `, ${language.month(year, month)}: ${t('count.activities', {n})}`;
        return button(
          'month',
          `<span class="name">${t('monthsShort')[month - 1]}</span>${spoken(words)}<span class="value" aria-hidden="true">${n || ''}</span><span class="column"><i style="height:${n ? Math.max(6, (100 * n) / highest) : 0}%"></i></span>`,
          {style: `month${inside ? ' inside' : ''}${key === thisMonth ? ' today' : ''}`, value: month, pressed: period.kind === 'month' && inside, extra: `style="grid-column:${i + 1}"`}
        );
      });

      // Each month belongs to the quarter that holds its middle.
      const spans = quarters.map(([start, end]) => {
        const held = months.map(({year, month}, i) => [`${year}-${Calendar.pad(month)}-15`, i]).filter(([day]) => day >= start && day <= end);
        return held.length ? [held[0][1] + 1, held[held.length - 1][1] + 2] : null;
      });
      const tabs = spans.map((place, i) => {
        if (!place) return '';
        const on = period.kind === 'quarter' && period.quarter === i;
        const text = `<span class="long">${t('period.quarter', {n: i + 1})}</span><span class="short">${t('period.quarterShort', {n: i + 1})}</span>`;
        return button('quarter', text + spoken(`, ${range(quarters[i])}`), {
          style: 'quarter',
          value: i,
          pressed: on,
          extra: `style="grid-column:${place[0]}/${place[1]}"`,
        });
      });

      const custom =
        period.kind === 'custom'
          ? `<div class="custom"><label>${t('period.from')}<input type="date" id="from" data-key="from" value="${escape(period.from)}" min="2000-01-01" max="2099-12-31"></label>
             <label>${t('period.to')}<input type="date" id="to" data-key="to" value="${escape(period.to)}" min="2000-01-01" max="2099-12-31"></label></div>`
          : '';
      return `<section class="strip" aria-label="${t('period.choose')}">
        <div class="strip-head">${iconButton('year-step', 'previous', t('period.previousYear'), {value: -1, disabled: period.year <= 2000})}
          ${button('year', language.year(period.year), {style: 'year', pressed: period.kind === 'year'})}
          ${iconButton('year-step', 'next', t('period.nextYear'), {value: 1, disabled: period.year >= 2098})}
          ${button('custom', t('period.custom'), {style: 'year other', pressed: period.kind === 'custom'})}</div>
        <div class="months">${columns.join('')}</div><div class="quarters">${tabs.join('')}</div>${custom}</section>`;
    }

    function periodNotes(app) {
      const {period} = app;
      const notes = [];
      if (app.breakEntries) {
        const entries = t('count.entries', {n: app.breakEntries});
        notes.push(banner(t('period.break', {entries}), button('include-break', t('period.includeBreak'), {style: 'link'}), 'plain'));
      }
      if (app.estimated && (period.kind === 'quarter' || app.page === 'plan'))
        notes.push(banner(t('period.estimate'), button('dates', t('period.dates'), {style: 'link'}), 'plain'));
      return notes.join('');
    }

    const invalid = () => `<div class="empty"><h2>${t('period.invalidTitle')}</h2><p>${t('period.invalidText')}</p></div>`;

    // ---- Lists of entries ----

    function emptyList(app) {
      const first = !app.sample && !app.ownEntries;
      const filtered = app.page === 'journal' && (app.category || app.group);
      return `<div class="empty"><h2>${t(first ? 'overview.firstTitle' : 'overview.emptyTitle')}</h2>
        <p>${t(first ? 'overview.firstText' : filtered ? 'overview.filteredText' : 'overview.emptyText')}</p>${first ? button('add', t('ui.add'), {style: 'button primary', glyph: 'add'}) : ''}</div>`;
    }

    function entries(app, records) {
      if (!records.length) return emptyList(app);
      const rows = records.map(record => {
        const {category} = Catalogue.find('activity', record.activity);
        const desk = Catalogue.isDesk(record.activity);
        const title = name('activity', record.activity);
        const day = date(record.date);
        const edit = app.sample ? '' : `<td class="edit">${iconButton('edit', 'edit', `${t('ui.edit')}: ${day}, ${title}`, {value: record.id})}</td>`;
        return `<tr><td class="day">${day}</td><td class="activity"><b>${title}</b><span>${dot(category)}${name('category', category)}</span></td>
          <td class="group">${desk ? '' : name('group', record.group)}</td><td class="number" data-label="${t('journal.attendance')}">${desk ? '—' : number(record.count)}</td>${edit}</tr>`;
      });
      const headers = ['date', 'activity', 'group', 'attendance'].map(
        key => `<th scope="col"${key === 'attendance' ? ' class="number"' : ''}>${t(`journal.${key}`)}</th>`
      );
      return `<table class="entries"><thead><tr>${headers.join('')}${app.sample ? '' : `<td></td>`}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
    }

    // ---- Pages ----

    function overview(app) {
      const {period, journal} = app;
      const title = Reports.name(period, language, app.quarters);
      const action = button('add', t('ui.add'), {style: 'button primary', glyph: 'add', disabled: app.storage === 'damaged'});
      const top = head(app.validPeriod ? title : t('period.custom'), action) + banners(app) + strip(app);
      if (!app.validPeriod) return top + invalid();
      const records = Model.select(journal.records, app.span);
      const tally = Model.tally(records);
      const welcome = app.sample
        ? `<section class="welcome"><div><h2>${t('sample.title')}</h2><p>${t('sample.text')}</p>${button('own', ownLabel(app), {style: 'button primary'})}</div></section>`
        : '';
      if (!records.length) return top + welcome + periodNotes(app) + emptyList(app);

      const highest = Math.max(...tally.rows.map(row => row.events));
      const bars = tally.rows.map(
        row => `<li>${button(
          'open-category',
          `<span class="bar-name">${dot(row.id)}${name('category', row.id)}</span><span class="bar ${row.id}"><i style="width:${(100 * row.events) / highest}%"></i></span><span class="bar-value">${number(row.events)}</span>`,
          {style: 'bar-row', value: row.id}
        )}</li>`
      );
      const before = app.previous
        ? `<p class="before">${t({month: 'overview.previousMonth', quarter: 'overview.previousQuarter', year: 'overview.previousYear'}[period.kind], {activities: t('count.activities', {n: app.previous})})}</p>`
        : '';
      const plan = app.planState;
      const planBlock = plan?.target
        ? `<section class="plan-state"><h2>${t('overview.plan')}</h2><p class="hint">${period.kind === 'quarter' ? title : language.year(period.year)}</p>
           <p>${t('overview.planLine', {...plan, percent: Model.percent(plan)})}</p>
           ${meter(Model.percent(plan), `${Model.percent(plan)}%`)}<a class="link" href="#plan">${t('overview.openPlan')}</a></section>`
        : '';
      return `${top}${welcome}${periodNotes(app)}
        <div class="lead"><p><b>${t('count.activities', {n: tally.events})}</b>, ${t('count.attendance', {n: tally.count})}</p>${before}</div>
        <div class="pair"><section><h2>${t('overview.categories')}</h2><ul class="bars">${bars.join('')}</ul></section>${planBlock}</div>
        <section><div class="section-head"><h2>${t('overview.recent')}</h2><a class="link" href="#journal">${t('overview.all')}</a></div>${entries(app, records.slice(0, 5))}</section>`;
    }

    function journal(app) {
      const action = button('add', t('ui.add'), {style: 'button primary', glyph: 'add', disabled: app.storage === 'damaged'});
      const top = head(t('journal.title'), action) + banners(app) + strip(app);
      if (!app.validPeriod) return top + invalid();
      const records = Model.select(app.journal.records, {...app.span, category: app.category, group: app.group});
      const select = (id, all, list, selected) =>
        `<label><span>${t(`journal.${id}`)}</span><select id="${id}" data-key="${id}">${option('', t(`journal.${all}`), selected)}${list
          .map(item => option(item.id, item.label[code], selected))
          .join('')}</select></label>`;
      const more = records.length > app.shown ? `<p class="more">${button('more', t('journal.more'))}</p>` : '';
      return `${top}${periodNotes(app)}
        <div class="filters">${select('category', 'allCategories', Catalogue.categories, app.category)}${select('group', 'allGroups', Catalogue.groups, app.group)}
          ${button('csv', t('report.csv'), {disabled: !records.length})}</div>
        <div class="section-head"><p role="status"><b>${Reports.name(app.period, language, app.quarters)}</b>, ${t('count.entries', {n: records.length})}</p>
          ${app.category || app.group ? button('reset-filters', t('journal.clear'), {style: 'link'}) : ''}</div>
        ${entries(app, records.slice(0, app.shown))}${more}`;
    }

    function reportTable(report) {
      const cells = (list, tag = 'td') =>
        list.map((text, i) => (i ? `<td class="number">${text}</td>` : tag === 'th' ? `<th scope="row">${text}</th>` : `<td>${text}</td>`)).join('');
      const body = report.rows.map(
        row => `<tbody><tr class="group-row">${cells(row.cells, 'th')}</tr>${row.items.map(item => `<tr>${cells(item, 'th')}</tr>`).join('')}</tbody>`
      );
      return `<table class="figures" data-columns="${report.columns.length}"><thead><tr>${report.columns
        .map((text, i) => `<th scope="col"${i ? ' class="number"' : ''}>${text}</th>`)
        .join('')}</tr></thead>${body.join('')}<tfoot><tr>${cells(report.total, 'th')}</tr></tfoot></table>`;
    }

    function report(app) {
      const ready = app.validPeriod;
      const top = head(t('nav.report')) + banners(app) + strip(app);
      if (!ready) return top + invalid();
      const description = app.report;
      const grouping = ['category', 'section'].map(by =>
        button('group-by', t(by === 'section' ? 'report.bySection' : 'report.byCategory'), {style: '', value: by, pressed: app.by === by})
      );
      return `${top}${periodNotes(app)}
        <div class="actions-row"><div class="segments" role="group" aria-label="${t('report.groupBy')}">${grouping.join('')}</div>
          <div class="buttons">${button('word', t('report.word'), {style: 'button primary'})}${button('print', t('report.print'))}${button('copy', t('report.copy'))}${button('csv', t('report.csv'), {disabled: description.empty})}</div></div>
        <article id="report">${description.sample ? `<p class="mark">${description.sample}</p>` : ''}
          <h2>${description.title}</h2><p class="when">${description.period}</p>
          <p class="sign">${t('report.school')} <span></span></p><p>${description.summary}</p>
          ${reportTable(description)}<div class="notes">${description.notes.map(text => `<p>${text}</p>`).join('')}</div>
          <div class="signs"><p class="sign">${t('report.author')} <span></span></p><p class="sign short">${t('report.signature')} <span></span></p></div></article>
        <p class="hint">${t('report.pdfHint')}</p>`;
    }

    function plan(app) {
      const {year} = app.period;
      const targets = app.journal.plans[year];
      const {activities, quarter, year: total} = app.progress;
      const locked = app.storage === 'damaged';
      const buttons = `<div class="buttons">${button('plan-edit', t('plan.add'), {glyph: 'add', style: targets ? 'button' : 'button primary', disabled: locked})}
        ${!targets && app.lastPlan ? button('plan-copy', t('plan.copyLast')) : ''}${button('plan-word', t('plan.word'), {style: targets ? 'button primary' : 'button'})}${button('dates', t('period.dates'))}</div>`;
      const stepper = `<div class="stepper">${iconButton('year-step', 'previous', t('period.previousYear'), {value: -1, disabled: year <= 2000})}<b>${language.year(year)}</b>${iconButton('year-step', 'next', t('period.nextYear'), {value: 1, disabled: year >= 2098})}</div>`;
      const top = head(t('plan.title'), stepper) + banners(app) + periodNotes(app);
      const outside = [...activities].filter(([id]) => !targets?.[id]);

      const quarterCells = ({target, done}) =>
        target.map((n, i) => {
          const label = t('plan.cell', {quarter: t('period.quarter', {n: i + 1}), done: done[i], target: n});
          return `<td class="number${n && done[i] >= n ? ' met' : ''}" data-label="${t('period.quarterShort', {n: i + 1})}"><span aria-label="${label}" role="img">${n ? `${done[i]}/${n}` : done[i] || '·'}</span></td>`;
        });
      const line = ([id, row]) => {
        const done = Model.sum(row.done);
        const target = Model.sum(row.target);
        const title = name('activity', id);
        const first = app.sample ? title : button('plan-edit', title, {style: 'row-link', value: id, label: `${title}: ${t('plan.dialogTitle')}`});
        return `<tr><th scope="row">${first}</th>${quarterCells(row).join('')}<td class="number total">${target ? `${done}/${target}` : done}</td>
          <td class="meter-cell">${target ? meter(Model.percent({met: Math.min(done, target), target}), `${Model.percent({met: Math.min(done, target), target})}%`) : ''}</td></tr>`;
      };
      const header = `<thead><tr><th scope="col">${t('plan.activity')}</th>${[1, 2, 3, 4]
        .map(n => `<th scope="col" class="number"><abbr title="${t('period.quarter', {n})}">${t('period.quarterShort', {n})}</abbr></th>`)
        .join('')}<th scope="col" class="number">${t('plan.year')}</th><td></td></tr></thead>`;
      const part = (title, list) =>
        list.length ? `<tbody><tr class="part"><th scope="rowgroup" colspan="7">${title}</th></tr>${list.map(line).join('')}</tbody>` : '';
      const table = parts => (parts.join('') ? `<table class="plan-table">${header}${parts.join('')}</table>` : '');
      const extra = part(t('plan.outside'), outside);

      if (!targets)
        return `${top}<div class="empty"><h2>${t('plan.emptyTitle')}</h2><p>${t('plan.emptyText')}</p>${buttons}</div>${table([extra])}`;
      const sections = Catalogue.sections.map(({id, label}) =>
        part(`${id}. ${label[code]}`, [...activities].filter(([activity]) => targets[activity] && Catalogue.find('activity', activity).section === id))
      );
      const percent = Model.percent(total);
      const tiles = quarter.map(
        (item, i) => `<li><span>${t('period.quarter', {n: i + 1})}</span>${item.target ? `<b>${item.met}/${item.target}</b>${meter(Model.percent(item), `${Model.percent(item)}%`)}` : '<b>—</b>'}</li>`
      );
      return `${top}<div class="lead"><p>${t('overview.planLine', {...total, percent})}</p></div>
        <ul class="quarter-list">${tiles.join('')}</ul>${buttons}<p class="hint">${t('plan.wordHint')} ${t('report.notePlan')}</p>
        ${table([...sections, extra])}`;
    }

    function data(app) {
      const own = app.ownEntries;
      const block = (title, body) => `<section class="setting"><h2>${title}</h2><div>${body}</div></section>`;
      const saved = app.lastBackup ? t('data.lastBackup', {date: date(app.lastBackup)}) : t('data.noBackup');
      const install = app.installable
        ? button('install', t('data.install'), {style: 'button primary'})
        : `<p class="hint">${t('data.installAndroid')}<br>${t('data.installIos')}</p>`;
      return `${head(t('nav.data'))}${banners(app)}
        ${block(t('data.journalTitle'), `<p><b>${t('count.entries', {n: own})}.</b> ${t('data.journalText')}</p><p class="hint">${saved}</p>
          <div class="buttons">${button('backup', t('data.backup'), {style: 'button primary', disabled: !app.ownContent})}${button('restore', t('data.restore'))}${button('clear', t('data.clear'), {style: 'button danger', disabled: !app.ownContent && app.storage !== 'damaged'})}</div>`)}
        ${block(t('data.privacyTitle'), `<p>${t('data.privacyText')}</p>`)}
        ${block(t('data.sampleTitle'), `<p>${t('data.sampleText')}</p><div class="buttons">${app.sample ? button('own', ownLabel(app)) : button('sample', t('data.sampleOpen'))}</div>`)}
        ${app.web ? block(t('data.installTitle'), `<p>${t('data.installText')}</p>${install}<p><a class="link" href="download/social-pedagogue-assistant.html" download>${t('data.file')}</a></p>`) : ''}
        ${block(t('data.aboutTitle'), `<p>${t('data.aboutText')}</p><p class="hint">${t('data.version', {version: app.version})}, MIT. <a class="link" href="${app.repository}" rel="noopener">${t('data.source')}</a></p>`)}`;
    }

    // ---- Dialogs ----

    const dialog = (title, body) =>
      `<div class="dialog-head"><h2 id="dialog-title">${title}</h2>${iconButton('close', 'close', t('ui.close'))}</div>${body}`;
    const error = '<p class="error" id="error" role="alert"></p>';

    function activityOptions(selected, recent = []) {
      const list = items => items.map(({id, label}) => option(id, label[code], selected)).join('');
      const used = recent.length
        ? `<optgroup label="${t('editor.recent')}">${recent.map(id => `<option value="${id}">${name('activity', id)}</option>`).join('')}</optgroup>`
        : '';
      return (
        used +
        Catalogue.categories
          .map(({id, label}) => `<optgroup label="${label[code]}">${list(Catalogue.activities.filter(activity => activity.category === id))}</optgroup>`)
          .join('')
      );
    }

    function editor({record, draft, recent, sample}) {
      const {date: day, activity, group, count} = record || draft;
      const desk = Catalogue.isDesk(activity);
      return dialog(
        t(record ? 'editor.editTitle' : 'editor.newTitle'),
        `${sample ? `<p>${t('editor.sampleNote')}</p>` : ''}<form id="entry" novalidate data-id="${escape(record?.id || '')}">
          <label>${t('journal.date')}<input name="date" type="date" value="${escape(day)}" required min="2000-01-01" max="2099-12-31"></label>
          <label>${t('journal.activity')}<select name="activity" aria-describedby="rule" autofocus>${activityOptions(activity, record ? [] : recent)}</select></label>
          <p class="rule" id="rule">${rule(activity)}</p>
          <div class="two" id="people"${desk ? ' hidden' : ''}><label>${t('editor.participants')}<select name="group">${Catalogue.groups.map(item => option(item.id, item.label[code], group)).join('')}</select></label>
            <label>${t('editor.count')}<input name="count" type="number" inputmode="numeric" min="1" max="99999" step="1" value="${count || ''}" aria-describedby="error"></label></div>
          ${error}<div class="dialog-actions">${record ? button('ask-remove', t('ui.remove'), {style: 'link danger', value: record.id}) : button('save-more', t('editor.saveMore'), {style: 'link'})}
            ${button('close', t('ui.cancel'))}<button class="button primary">${t('ui.save')}</button></div></form>`
      );
    }
    const rule = activity => Catalogue.rules[Catalogue.find('activity', activity).rule].count[code];

    function planEditor({activity, targets, fixed}) {
      const inputs = [0, 1, 2, 3].map(
        i => `<label>${t('period.quarter', {n: i + 1})}<input name="q${i}" type="number" inputmode="numeric" min="0" max="999" step="1" value="${targets?.[i] || ''}" placeholder="0"></label>`
      );
      return dialog(
        fixed ? name('activity', activity) : t('plan.add'),
        `<form id="targets" novalidate>${fixed ? `<input type="hidden" name="activity" value="${escape(activity)}">` : `<label>${t('journal.activity')}<select name="activity">${activityOptions(activity)}</select></label>`}
          <p>${t('plan.dialogText')}</p><div class="four">${inputs.join('')}</div>${error}
          <div class="dialog-actions">${fixed && targets ? button('plan-remove', t('plan.removeTargets'), {style: 'link danger', value: activity}) : ''}${button('close', t('ui.cancel'))}<button class="button primary">${t('ui.save')}</button></div></form>`
      );
    }

    function dates({year, quarters, changed, official}) {
      const rows = quarters.map(
        ([from, to], i) => `<fieldset><legend>${t('period.quarter', {n: i + 1})}</legend><label>${t('period.from')}<input type="date" name="from${i}" value="${escape(from)}"></label><label>${t('period.to')}<input type="date" name="to${i}" value="${escape(to)}"></label></fieldset>`
      );
      return dialog(
        `${t('period.dates')}, ${year}–${year + 1}`,
        `<p>${t(official ? 'period.datesSource' : 'period.estimate')}</p><form id="calendar" novalidate>${rows.join('')}${error}
          <div class="dialog-actions">${changed ? button('dates-reset', t('period.datesReset'), {style: 'link'}) : ''}${button('close', t('ui.cancel'))}<button class="button primary">${t('ui.save')}</button></div></form>`
      );
    }

    const confirm = (title, text, actions) =>
      dialog(title, `${text.map(line => `<p>${line}</p>`).join('')}<div class="dialog-actions">${button('close', t('ui.cancel'))}${actions}</div>`);

    const help = () =>
      dialog(t('ui.help'), t('helpTopics').map(([title, text]) => `<h3>${title}</h3><p>${text}</p>`).join(''));

    return {masthead, pages: {overview, journal, report, plan, data}, editor, rule, planEditor, dates, confirm, help, button};
  };

  return {views};
})(Catalogue, Calendar, Model, Reports);
