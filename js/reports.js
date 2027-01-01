/**
 * Describes reports once, so that the screen, the printed page, the copied text and the Word file always agree.
 */
'use strict';
const Reports = ((Catalogue, Calendar, Model) => {
  const dash = '—';

  /** A period is {kind: 'month' | 'quarter' | 'year' | 'custom', year, month, quarter, from, to}. */
  function span(period, quarters) {
    if (period.kind === 'month') return Calendar.monthRange(period.month < 9 ? period.year + 1 : period.year, period.month);
    if (period.kind === 'quarter') return quarters[period.quarter];
    if (period.kind === 'year') return Calendar.yearRange(period.year);
    return [period.from, period.to];
  }

  function name(period, language, quarters) {
    const {t, range, month, year} = language;
    if (period.kind === 'month') return month(period.month < 9 ? period.year + 1 : period.year, period.month);
    if (period.kind === 'year') return year(period.year);
    const dates = range(span(period, quarters));
    return period.kind === 'quarter' ? `${t('period.quarter', {n: period.quarter + 1})}, ${dates}` : dates;
  }

  function describe({journal, period, by, language, quarters, sample}) {
    const {t, number} = language;
    const [from, to] = span(period, quarters);
    const records = Model.select(journal.records, {from, to});
    const tally = Model.tally(records, by);
    // Targets are set per quarter, so a month or any other dates cannot be compared with the plan.
    const plan = period.kind === 'quarter' || period.kind === 'year' ? journal.plans[period.year] : null;
    const target = id => (!plan?.[id] ? 0 : period.kind === 'year' ? Model.sum(plan[id]) : plan[id][period.quarter]);

    const cells = (title, {events, count, desk, planned, met}) => [
      title,
      ...(plan ? [planned ? number(planned) : dash] : []),
      number(events),
      ...(plan ? [planned ? `${Model.percent({met, target: planned})}%` : dash] : []),
      desk ? dash : number(count),
    ];
    const rows = tally.rows.map(row => {
      const items = row.items
        .map(item => ({...item, planned: target(item.id), desk: Catalogue.isDesk(item.id)}))
        .map(item => ({...item, met: Math.min(item.events, item.planned)}))
        .filter(item => item.events || item.planned);
      const planned = Model.sum(items.map(item => item.planned));
      const met = Model.sum(items.map(item => item.met));
      const label = Catalogue.find(by, row.id).label[language.code];
      const desk = items.length > 0 && items.every(item => item.desk);
      return {
        planned,
        met,
        cells: cells(by === 'section' ? `${row.id}. ${label}` : label, {...row, desk, planned, met}),
        items: items.map(item => cells(Catalogue.find('activity', item.id).label[language.code], item)),
        hasDesk: items.some(item => item.desk),
      };
    });
    const planned = Model.sum(rows.map(row => row.planned));
    const met = Model.sum(rows.map(row => row.met));
    return {
      sample: sample ? t('sample.badge') : '',
      title: t({month: 'report.titleMonth', quarter: 'report.titleQuarter', year: 'report.titleYear', custom: 'report.titleCustom'}[period.kind]),
      period: name(period, language, quarters),
      summary: t('report.summary', {events: tally.events, count: tally.count}),
      columns: [
        t(by === 'section' ? 'report.columnSection' : 'report.columnCategory'),
        ...(plan ? [t('report.columnPlanned'), t('report.columnDone'), '%'] : [t('report.columnEvents')]),
        t('report.columnAttendance'),
      ],
      rows,
      total: cells(t('report.total'), {...tally, planned, met}),
      notes: [
        t('report.noteCount'),
        ...(rows.some(row => row.hasDesk) ? [t('report.noteDesk')] : []),
        ...(plan ? [t('report.notePlan')] : []),
      ],
      empty: tally.events === 0,
    };
  }

  function toWord(report, language) {
    const {t} = language;
    const widths = report.columns.length === 3 ? [5555, 1800, 2000] : [4085, 1120, 1600, 880, 1670];
    return {
      tag: language.tag,
      blocks: [
        ...(report.sample ? [{type: 'text', text: report.sample, bold: true, align: 'center'}] : []),
        {type: 'text', text: report.title, bold: true, align: 'center', after: 60, keep: true},
        {type: 'text', text: report.period, bold: true, align: 'center', after: 240, keep: true},
        {type: 'line', fields: [[t('report.school'), 9355]]},
        {type: 'text', text: report.summary, after: 200},
        {
          type: 'table',
          widths,
          rows: [
            {cells: report.columns, style: 'head'},
            ...report.rows.flatMap(row => [
              {cells: row.cells, style: row.items.length ? 'group' : 'total'},
              ...row.items.map(cells => ({cells, style: 'item'})),
            ]),
            {cells: report.total, style: 'total'},
          ],
        },
        ...report.notes.map((text, i) => ({type: 'text', text, size: 10, before: i ? 0 : 160, after: 40, keep: true})),
        {type: 'line', fields: [[t('report.author'), 6400], [t('report.signature'), 9355]], before: 280, after: 0},
      ],
    };
  }

  /** The annual plan in the layout set by Order No. 130: six sections and five columns. */
  function planForm({plan = {}, year, language, sample}) {
    const {t, number} = language;
    const code = language.code;
    let position = 0;
    const rows = Catalogue.sections.flatMap(section => {
      const activities = Catalogue.activities.filter(activity => activity.section === section.id && plan[activity.id]);
      return [
        {cells: [`${section.id}. ${(section.formal || section.label)[code]}`], style: 'section'},
        ...activities.map(activity => ({
          cells: [
            String(++position),
            activity.label[code],
            plan[activity.id]
              .map((n, i) => (n ? `${t('period.quarter', {n: i + 1})}: ${number(n)}` : ''))
              .filter(Boolean)
              .join(', '),
            t('report.author'),
            Catalogue.rules[activity.rule].evidence[code],
          ],
        })),
        // The printed form keeps an empty line in sections without planned work.
        ...(activities.length ? [] : [{cells: ['', '', '', '', '']}]),
      ];
    });
    return {
      tag: language.tag,
      landscape: true,
      blocks: [
        ...(sample ? [{type: 'text', text: t('sample.badge'), bold: true, align: 'center'}] : []),
        {type: 'text', text: t('plan.approve'), bold: true, indent: 9200, after: 60},
        {type: 'line', fields: [[t('plan.principal'), 14570]], indent: 9200, after: 360},
        {type: 'text', text: t('plan.formTitle'), bold: true, align: 'center', after: 60, keep: true},
        {type: 'text', text: language.year(year), bold: true, align: 'center', after: 200, keep: true},
        {type: 'line', fields: [[t('report.school'), 14570]]},
        {
          type: 'table',
          widths: [800, 4900, 3870, 2400, 2600],
          align: ['center', '', '', '', ''],
          rows: [
            {cells: ['formNumber', 'formActivities', 'formTerms', 'formResponsible', 'formReporting'].map(key => t(`plan.${key}`)), style: 'head'},
            ...rows,
          ],
        },
        {type: 'line', fields: [[t('report.author'), 6400], [t('report.signature'), 9355]], before: 280, after: 0},
      ],
    };
  }

  return {span, name, describe, toWord, planForm};
})(
  typeof require === 'function' ? require('./catalogue.js') : Catalogue,
  typeof require === 'function' ? require('./calendar.js') : Calendar,
  typeof require === 'function' ? require('./model.js') : Model
);
if (typeof module === 'object') module.exports = Reports;
