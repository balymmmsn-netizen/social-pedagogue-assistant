/** Connects the journal, the pages and the browser. */
'use strict';
(() => {
  const version = '2.0.0';
  const repository = 'https://github.com/balymmmsn-netizen/social-pedagogue-assistant';
  const $ = selector => document.querySelector(selector);
  const main = $('#main');
  const modal = $('#modal');
  const flash = $('#flash');
  const pageNames = ['overview', 'journal', 'report', 'plan', 'data'];

  Store.load();
  const sample = Model.sample(Calendar.today());
  const browserLanguage = (navigator.languages || []).map(tag => tag.slice(0, 2)).find(code => I18n.codes.includes(code));
  const state = {
    page: 'overview',
    sample: Store.state === 'new',
    period: null,
    category: '',
    group: '',
    by: 'category',
    shown: 60,
    update: null,
    installPrompt: null,
    pending: null,
  };
  let language = I18n.language(I18n.codes.includes(Store.preferences.language) ? Store.preferences.language : browserLanguage || 'kk');
  let view = Views.views(language);

  // Codes that return from the page are looked up, so the app only ever works with its own values.
  const known = (kind, id) => Catalogue.find(kind, id)?.id || '';

  // ---- Derived data ----

  const journal = () => (state.sample ? sample : Store.journal);
  const quartersOf = year => Calendar.quarters(year, journal().calendars[year]);
  const calendarYear = (year, month) => (month < 9 ? year + 1 : year);

  function startPeriod() {
    const newest = journal().records.reduce((latest, record) => (record.date > latest ? record.date : latest), '');
    const today = Calendar.today();
    const day = !newest || journal().records.some(record => record.date.startsWith(today.slice(0, 7))) ? today : newest;
    return {kind: 'month', year: Calendar.schoolYear(day), month: Number(day.slice(5, 7))};
  }

  function previousPeriod(period) {
    if (period.kind === 'month') {
      const month = period.month === 1 ? 12 : period.month - 1;
      return {...period, month, year: period.month === 9 ? period.year - 1 : period.year};
    }
    if (period.kind === 'quarter') return period.quarter ? {...period, quarter: period.quarter - 1} : {...period, quarter: 3, year: period.year - 1};
    return period.kind === 'year' ? {...period, year: period.year - 1} : null;
  }

  const countIn = (period, quarters) => {
    const [from, to] = Reports.span(period, quarters);
    return journal().records.filter(record => record.date >= from && record.date <= to).length;
  };

  function reminder() {
    const {records} = Store.journal;
    const backup = Store.preferences.backup || {date: '', records: 0};
    const added = Math.max(0, records.length - backup.records);
    const old = backup.date && backup.date < Calendar.addDays(Calendar.today(), -30);
    return Store.state !== 'damaged' && (added >= 10 || (old && added > 0)) ? added : 0;
  }

  function model() {
    const {period} = state;
    const current = journal();
    const quarters = quartersOf(period.year);
    const [from, to] = Reports.span(period, quarters);
    const validPeriod = Calendar.isRange(from, to);
    const gap = period.kind === 'quarter' ? Calendar.breakAfter(period.quarter, quarters, period.year) : null;
    const inGap = gap ? countIn({kind: 'custom', from: gap[0], to: gap[1]}) : 0;
    const before = previousPeriod(period);
    const [first, last] = Calendar.yearRange(period.year);
    const progress = Model.progress(current.plans[period.year], Model.select(current.records, {from: first, to: last}), quarters);
    const own = Store.journal;
    return {
      ...state,
      today: Calendar.today(),
      journal: current,
      quarters,
      validPeriod,
      span: {from, to},
      previous: before ? countIn(before, quartersOf(before.year)) : 0,
      breakEntries: inGap,
      estimated: !current.calendars[period.year] && !Calendar.isOfficial(period.year),
      progress,
      planState: period.kind === 'quarter' ? progress.quarter[period.quarter] : progress.year,
      lastPlan: !!current.plans[period.year - 1],
      report: state.page === 'report' && validPeriod ? Reports.describe({journal: current, period, by: state.by, language, quarters, sample: state.sample}) : null,
      storage: Store.state,
      reminder: reminder(),
      lastBackup: Store.preferences.backup?.date,
      ownEntries: own.records.length,
      ownContent: own.records.length > 0 || Object.keys(own.plans).length > 0,
      languages: I18n.codes.map(code => ({code, short: window.LOCALES[code].meta.short, full: window.LOCALES[code].meta.name})),
      web: !!$('link[rel="manifest"]') && location.protocol.startsWith('http'),
      installable: !!state.installPrompt,
      version,
      repository,
    };
  }

  // ---- Drawing ----

  function render({heading = false} = {}) {
    const key = document.activeElement?.dataset?.key;
    const app = model();
    document.documentElement.lang = language.code;
    $('meta[name="description"]').content = language.t('description');
    document.title = `${language.t(`nav.${state.page}`)} | Social Pedagogue Assistant`;
    $('#skip').textContent = language.t('ui.skip');
    $('#masthead').innerHTML = view.masthead(app);
    main.innerHTML = view.pages[state.page](app);
    if (heading) {
      window.scrollTo(0, 0);
      $('#main h1').focus({preventScroll: true});
    } else if (key) document.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({preventScroll: true});
  }

  let flashTimer;
  function say(text) {
    clearTimeout(flashTimer);
    flash.textContent = text;
    flashTimer = setTimeout(() => (flash.textContent = ''), 5000);
  }

  let opener = null;
  function open(html) {
    const wasOpen = modal.open;
    if (!wasOpen) opener = document.activeElement?.dataset?.key;
    modal.innerHTML = html;
    if (wasOpen) modal.querySelector('.dialog-actions button')?.focus();
    else modal.showModal();
    modal.scrollTop = 0;
  }
  function close() {
    if (modal.open) modal.close();
  }
  modal.addEventListener('close', () => {
    // The event comes a moment later. By then "Save and add another" has already opened the next form.
    if (modal.open) return;
    state.pending = null;
    modal.innerHTML = '';
    if (opener) document.querySelector(`[data-key="${CSS.escape(opener)}"]`)?.focus({preventScroll: true});
  });

  function fail(text, field) {
    $('#error').textContent = text;
    modal.querySelectorAll('[aria-invalid]').forEach(element => element.removeAttribute('aria-invalid'));
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
  }

  // ---- Saving ----

  function save(next, message) {
    const result = Store.save(next);
    if (result === 'conflict') {
      close();
      Store.load();
      render();
      say(language.t('message.otherTab'));
      return false;
    }
    if (result === 'failed') {
      const text = language.t('message.saveFailed');
      if (modal.open && $('#error')) fail(text);
      else say(text);
      return false;
    }
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    if (message) say(language.t(message));
    return true;
  }

  function useOwn(period) {
    state.sample = false;
    state.category = '';
    state.group = '';
    state.period = period || startPeriod();
  }

  function download(name, content, type) {
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([content], {type}));
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function fileName(kind, extension) {
    const {period} = state;
    const part = {
      month: () => `${calendarYear(period.year, period.month)}-${Calendar.pad(period.month)}`,
      quarter: () => `${period.year}-${period.year + 1}-q${period.quarter + 1}`,
      year: () => `${period.year}-${period.year + 1}`,
      custom: () => `${period.from}_${period.to}`,
    }[kind === 'plan' ? 'year' : period.kind]();
    return `${state.sample ? 'sample-' : ''}${kind}-${part}-${language.code}.${extension}`;
  }
  const wordType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  function copyReport() {
    const article = $('#report');
    const manual = () => {
      const range = document.createRange();
      range.selectNodeContents(article);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      say(language.t('report.copyManual'));
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(article.innerText).then(() => say(language.t('report.copied')), manual);
    else manual();
  }

  // ---- Entry form ----

  const usualGroup = activity => {
    const byActivity = {'teacher-consultation': 'teachers', 'public-services': 'specialists', 'juvenile-police': 'specialists', 'prevention-council': 'mixed', 'assistance-applications': 'parents'};
    return byActivity[activity] || (Catalogue.find('activity', activity).category === 'family' ? 'parents' : 'students');
  };
  const usualCount = activity => (Catalogue.find('activity', activity).rule === 'person' ? 1 : 0);
  const recent = () => [...new Set(Store.journal.records.slice(0, 40).map(record => record.activity))].slice(0, 4);

  function openEditor(record, day) {
    const {from, to} = model().span;
    const today = Calendar.today();
    const used = recent();
    const activity = state.category ? Catalogue.activities.find(item => item.category === state.category).id : used[0] || Catalogue.activities[0].id;
    const draft = {
      date: day || (state.sample || (today >= from && today <= to) || to > today ? today : to),
      activity,
      group: usualGroup(activity),
      count: usualCount(activity),
    };
    open(view.editor({record, draft, recent: used, sample: state.sample}));
  }

  function submitEntry(form, more) {
    const {date, activity, group, count} = form.elements;
    const day = Calendar.clean(date.value);
    if (!day) return fail(language.t('editor.dateInvalid'), date);
    const desk = Catalogue.isDesk(activity.value);
    const number = Number(count.value);
    if (!desk && !(Number.isInteger(number) && number >= 1 && number <= Model.limits.count))
      return fail(language.t('editor.countInvalid', {max: Model.limits.count}), count);
    const record = {
      id: Store.journal.records.find(({id}) => id === form.dataset.id)?.id || Model.newId(),
      date: day,
      activity: known('activity', activity.value),
      group: desk ? null : known('group', group.value),
      count: desk ? 0 : number,
    };
    if (!save(Model.upsert(Store.journal, record), 'message.saved')) return undefined;
    const {from, to} = model().span;
    const visible = !state.sample && record.date >= from && record.date <= to;
    if (!visible) useOwn({kind: 'month', year: Calendar.schoolYear(record.date), month: Number(record.date.slice(5, 7))});
    close();
    render();
    if (more) openEditor(null, record.date);
    return undefined;
  }

  function submitTargets(form) {
    const values = [0, 1, 2, 3].map(i => Number(form.elements[`q${i}`].value || 0));
    if (values.some(n => !Number.isInteger(n) || n < 0 || n > Model.limits.target) || !Model.sum(values)) return fail(language.t('plan.invalid'), form.elements.q0);
    if (save(Model.setTargets(Store.journal, state.period.year, known('activity', form.elements.activity.value), values), 'message.planSaved')) {
      if (state.sample) useOwn(state.period);
      close();
      render();
    }
    return undefined;
  }

  function submitCalendar(form) {
    const {year} = state.period;
    const quarters = [0, 1, 2, 3].map(i => ['from', 'to'].map(side => Calendar.clean(form.elements[side + i].value)));
    if (!Calendar.validQuarters(year, quarters)) return fail(language.t('period.datesInvalid'));
    if (save(Model.setCalendar(Store.journal, year, quarters), 'message.datesSaved')) {
      if (state.sample) useOwn(state.period);
      close();
      render();
    }
    return undefined;
  }

  // ---- Backups ----

  async function readBackup(file) {
    try {
      if (!file || file.size > Model.limits.characters) throw new Error('File too large');
      const incoming = Model.unpack(await file.text());
      const merged = Model.merge(Store.journal, incoming);
      state.pending = {incoming, merged: merged.journal};
      const {t} = language;
      const lines = [t('data.restoreText', {n: incoming.records.length, added: merged.added})];
      const current = Store.journal.records.length;
      if (current) lines.push(t('data.replaceText', {entries: t('count.entries', {n: current})}));
      const replace = view.button('restore-replace', t('data.replace'), {style: current ? 'button danger' : 'button primary'});
      open(view.confirm(t('data.restore'), lines, current ? replace + view.button('restore-merge', t('data.merge'), {style: 'button primary'}) : replace));
    } catch {
      say(language.t('message.badFile'));
    }
  }

  function restore(next) {
    if (Store.state === 'damaged') Store.setAside();
    if (!save(next, 'message.restored')) return;
    useOwn();
    close();
    location.hash = 'overview';
    render();
  }

  // ---- Actions of buttons, by data-act ----

  const actions = {
    language(value) {
      const code = I18n.codes.find(item => item === value);
      language = I18n.language(code);
      view = Views.views(language);
      Store.prefer({language: code});
      render();
    },
    help: () => open(view.help()),
    close,
    month: value => setPeriod({kind: 'month', year: state.period.year, month: Number(value)}),
    quarter: value => setPeriod({kind: 'quarter', year: state.period.year, quarter: Number(value)}),
    year: () => setPeriod({kind: 'year', year: state.period.year}),
    'year-step': value => {
      const {kind, month, quarter, year} = state.period;
      setPeriod({kind: kind === 'custom' ? 'year' : kind, month, quarter, year: year + Number(value)});
    },
    custom() {
      const {from, to} = model().span;
      setPeriod({kind: 'custom', year: state.period.year, from, to});
      $('#from').focus();
    },
    'include-break'() {
      const {period} = state;
      const quarters = quartersOf(period.year);
      setPeriod({kind: 'custom', year: period.year, from: quarters[period.quarter][0], to: Calendar.breakAfter(period.quarter, quarters, period.year)[1]});
    },
    'open-category'(value) {
      state.category = known('category', value);
      location.hash = 'journal';
    },
    'reset-filters'() {
      state.category = '';
      state.group = '';
      render();
    },
    more() {
      state.shown += 100;
      render();
    },
    add: () => openEditor(),
    edit: id => openEditor(Store.journal.records.find(record => record.id === id)),
    'save-more': () => submitEntry($('#entry'), true),
    'ask-remove'(id) {
      const {t} = language;
      open(view.confirm(t('editor.removeTitle'), [t('editor.removeText')], view.button('remove', t('ui.remove'), {style: 'button danger', value: id})));
    },
    remove(id) {
      if (!save(Model.remove(Store.journal, id), 'message.removed')) return;
      close();
      render();
    },
    'group-by'(value) {
      state.by = value === 'section' ? 'section' : 'category';
      render();
    },
    word: () => download(fileName('report', 'docx'), Docx.build(Reports.toWord(model().report, language)), wordType),
    print: () => window.print(),
    copy: copyReport,
    csv() {
      const filters = state.page === 'journal' ? {category: state.category, group: state.group} : {};
      const {t} = language;
      const strings = {
        header: ['date', 'category', 'activity', 'group', 'attendance', 'section', 'code', 'source'].map(key => t(`journal.${key}`)),
        sample: t('journal.sourceSample'),
        journal: t('journal.sourceJournal'),
      };
      const records = Model.select(journal().records, {...model().span, ...filters});
      download(fileName('journal', 'csv'), Model.csv(records, strings, language.code, state.sample), 'text/csv;charset=utf-8');
    },
    'plan-edit'(value) {
      const id = known('activity', value);
      const targets = Store.journal.plans[state.period.year]?.[id];
      open(view.planEditor({activity: id || Catalogue.activities[0].id, targets, fixed: !!id}));
    },
    'plan-remove'(id) {
      if (!save(Model.setTargets(Store.journal, state.period.year, id, null), 'message.planSaved')) return;
      close();
      render();
    },
    'plan-copy'() {
      const {year} = state.period;
      const next = {...Store.journal, plans: {...Store.journal.plans, [year]: Store.journal.plans[year - 1]}};
      if (save(next, 'message.planSaved')) render();
    },
    'plan-word'() {
      const {year} = state.period;
      const form = Reports.planForm({plan: journal().plans[year], year, language, sample: state.sample});
      download(fileName('plan', 'docx'), Docx.build(form), wordType);
    },
    dates() {
      const {year} = state.period;
      open(view.dates({year, quarters: quartersOf(year), changed: !state.sample && !!Store.journal.calendars[year], official: Calendar.isOfficial(year)}));
    },
    'dates-reset'() {
      if (!save(Model.setCalendar(Store.journal, state.period.year, null), 'message.datesSaved')) return;
      close();
      render();
    },
    own() {
      useOwn();
      render({heading: true});
    },
    sample() {
      state.sample = true;
      state.period = startPeriod();
      if (state.page === 'overview') render({heading: true});
      else location.hash = 'overview';
    },
    backup() {
      download(`journal-${Calendar.today()}.json`, Model.pack(Store.journal), 'application/json');
      Store.prefer({backup: {date: Calendar.today(), records: Store.journal.records.length}});
      render();
    },
    restore: () => $('#file').click(),
    'restore-replace': () => restore(state.pending.incoming),
    'restore-merge': () => restore(state.pending.merged),
    rescue: () => download(`journal-damaged-${Calendar.today()}.json`, Store.damaged, 'application/json'),
    clear() {
      const {t} = language;
      const entries = t('count.entries', {n: Store.journal.records.length});
      open(view.confirm(t('data.clear'), [t('data.clearText', {entries})], view.button('clear-all', t('data.clear'), {style: 'button danger'})));
    },
    'clear-all'() {
      if (Store.state === 'damaged') Store.setAside();
      if (!save(Model.empty(), 'message.cleared')) return;
      Store.prefer({backup: undefined});
      useOwn();
      close();
      render();
    },
    install() {
      state.installPrompt?.prompt();
      state.installPrompt = null;
      render();
    },
    update: () => state.update?.postMessage('activate'),
  };

  function setPeriod(period) {
    state.period = period;
    state.shown = 60;
    render();
  }

  document.addEventListener('click', event => {
    if (event.target.closest('#skip')) {
      event.preventDefault();
      main.focus();
      return;
    }
    const element = event.target.closest('[data-act]');
    if (element) actions[element.dataset.act](element.dataset.value);
  });

  document.addEventListener('change', event => {
    const {id, name, value, files} = event.target;
    if (id === 'file') {
      const [file] = files;
      event.target.value = '';
      if (file) readBackup(file);
    } else if (id === 'category' || id === 'group') {
      state[id] = known(id, value);
      render();
    } else if (id === 'from' || id === 'to') {
      const day = Calendar.clean(value);
      state.period = {...state.period, [id]: day};
      const {from, to} = state.period;
      // A half-typed year would redraw the field under the user's hands, so wait for a complete date.
      if (day) {
        if (Calendar.isRange(from, to)) state.period.year = Calendar.schoolYear(from);
        render();
      }
    } else if (name === 'activity' && event.target.form.id === 'entry') {
      const form = event.target.form;
      $('#rule').textContent = view.rule(value);
      $('#people').hidden = Catalogue.isDesk(value);
      form.elements.group.value = usualGroup(value);
      if (!form.elements.count.value || form.elements.count.value === '1') form.elements.count.value = usualCount(value) || '';
    } else if (name === 'activity' && event.target.form.id === 'targets') {
      const targets = Store.journal.plans[state.period.year]?.[value];
      for (let i = 0; i < 4; i++) event.target.form.elements[`q${i}`].value = targets?.[i] || '';
    }
  });

  document.addEventListener('submit', event => {
    event.preventDefault();
    ({entry: form => submitEntry(form, false), targets: submitTargets, calendar: submitCalendar})[event.target.id]?.(event.target);
  });

  // ---- Browser events ----

  function route() {
    const page = pageNames.find(name => `#${name}` === (location.hash || '#overview'));
    if (!page) return;
    const changed = state.page !== page;
    state.page = page;
    if (state.page === 'overview' || state.page === 'report') state.category = state.group = '';
    render({heading: changed});
  }
  window.addEventListener('hashchange', route);

  // Another tab saved the journal: show the newest version instead of overwriting it later.
  window.addEventListener('storage', event => {
    if (event.key !== Store.keys.journal || modal.open) return;
    Store.load();
    if (!state.sample) render();
  });

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    state.installPrompt = event;
    if (state.page === 'data') render();
  });

  async function startOffline() {
    if (!('serviceWorker' in navigator) || !$('link[rel="manifest"]') || !location.protocol.startsWith('http')) return;
    const hadWorker = !!navigator.serviceWorker.controller;
    const registration = await navigator.serviceWorker.register('sw.js');
    const ready = worker => {
      if (worker?.state !== 'installed' || !navigator.serviceWorker.controller) return;
      state.update = worker;
      render();
    };
    ready(registration.waiting);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => ready(worker));
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadWorker) location.reload();
    });
  }

  state.period = startPeriod();
  route();
  startOffline().catch(() => {
    // Offline use is an addition. The journal itself does not depend on it.
  });
})();
