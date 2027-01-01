/**
 * What a social pedagogue records, in Kazakh, Russian and English.
 *
 * Every activity belongs to
 *   - a category, which a practitioner sees in the journal;
 *   - a section of the annual work plan, a form set by Order No. 130 of 6 April 2020 (Kazakhstan);
 *   - a counting rule, so that two people record the same work in the same way.
 *
 * Codes are stored in journals and backups. Never rename or reuse a code.
 */
'use strict';
const Catalogue = (() => {
  const label = (kk, ru, en) => ({kk, ru, en});

  const categories = [
    {id: 'counselling', label: label('Кеңес беру', 'Консультации', 'Counselling')},
    {id: 'prevention', label: label('Алдын алу', 'Профилактика', 'Prevention')},
    {id: 'support', label: label('Әлеуметтік көмек', 'Социальная помощь', 'Social support')},
    {id: 'family', label: label('Отбасымен жұмыс', 'Работа с семьёй', 'Family engagement')},
    {id: 'partnership', label: label('Серіктестік', 'Взаимодействие', 'Partnership')},
    {id: 'assessment', label: label('Зерттеу және талдау', 'Диагностика и анализ', 'Assessment and analysis')},
  ];

  // Kazakh and Russian section names follow the order. English names are our translation.
  const sections = [
    {
      id: 'I',
      label: label(
        'Сыныптарға, мектепке әлеуметтік паспорттауды жүргізу',
        'Проведение социальной паспортизации классов, школы',
        'Social profile of classes and the school'
      ),
    },
    {
      id: 'II',
      label: label(
        'Балалық шақтың құқығын қорғау жұмысы',
        'Работа по охране прав детства',
        'Protection of children’s rights'
      ),
    },
    {
      id: 'III',
      label: label(
        'Әртүрлі есепте тұрған оқушылармен жеке-профилактикалық жұмыс',
        'Индивидуально-профилактическая работа с учащимися, состоящими на разных формах учета',
        'Individual prevention work with students on school or police registers'
      ),
    },
    {
      id: 'IV',
      label: label(
        'Педагогикалық ұжыммен және сыртқы ұйымдармен өзара іс-қимыл жүргізу жұмысы',
        'Работа по взаимодействию с педагогическим коллективом и внешними организациями',
        'Cooperation with school staff and outside organisations'
      ),
      formal: label(
        'Педагогикалық ұжыммен және сыртқы ұйымдармен (кәмелетке толмағандардың ісі жөніндегі бөлім, кәмелетке толмағандардың ісі жөніндегі комиссия, қамқоршылық және қорғаншылық) өзара іс-қимыл жүргізу жұмысы',
        'Работа по взаимодействию с педагогическим коллективом и взаимодействию с внешними организациями (отдел по делам несовершеннолетних, Комиссия по делам несовершеннолетних, органы опеки и попечительства)',
        'Cooperation with school staff and outside organisations (juvenile affairs unit, commission on minors, guardianship authorities)'
      ),
    },
    {
      id: 'V',
      label: label(
        'Білім алушылардың ата-аналарымен (отбасыларымен) профилактикалық жұмыс',
        'Профилактическая работа с родителями (семьей) или другими законными представителями обучающихся',
        'Prevention work with parents, families and legal guardians'
      ),
    },
    {
      id: 'VI',
      label: label('Диагностикалау-талдау қызметі', 'Диагностико-аналитическая деятельность', 'Assessment and analysis'),
    },
  ];

  const groups = [
    {id: 'students', label: label('Оқушылар', 'Ученики', 'Students')},
    {id: 'parents', label: label('Ата-аналар', 'Родители', 'Parents')},
    {id: 'teachers', label: label('Педагогтер', 'Педагоги', 'Teachers')},
    {id: 'specialists', label: label('Мамандар', 'Специалисты', 'Specialists')},
    {id: 'mixed', label: label('Аралас топ', 'Смешанная группа', 'Mixed group')},
  ];

  /**
   * How to count. `evidence` is the usual proof of the work and fills the last column of the annual plan.
   * Desk work has no participants, so its attendance is not added to totals.
   */
  const rules = {
    person: {
      count: label(
        'Бір адаммен өткен бір кездесу — бір жазба. Қатысушы саны әдетте 1.',
        'Одна встреча с одним человеком — одна запись. Обычно участник один.',
        'One meeting with one person is one entry. There is usually 1 participant.'
      ),
      evidence: label('Журнал жазбасы', 'Запись в журнале', 'Journal entry'),
    },
    session: {
      count: label(
        'Бір сабақ, кездесу немесе тренинг — бір жазба. Келген адамдардың санын енгізіңіз.',
        'Одно занятие, встреча или тренинг — одна запись. Укажите, сколько человек пришло.',
        'One class, meeting or training is one entry. Enter how many people came.'
      ),
      evidence: label('Іс-шара жоспары, журнал жазбасы', 'План мероприятия, запись в журнале', 'Session plan, journal entry'),
    },
    referral: {
      count: label(
        'Бір бағыттау — бір жазба. Бағытталған адамдардың санын енгізіңіз.',
        'Одно направление — одна запись. Укажите, сколько человек направлено.',
        'One referral is one entry. Enter how many people were referred.'
      ),
      evidence: label('Жолдама', 'Направление', 'Referral letter'),
    },
    aid: {
      count: label(
        'Бір күн ішінде көрсетілген көмек — бір жазба. Көмек алған адамдардың санын енгізіңіз.',
        'Помощь за один день — одна запись. Укажите, сколько человек её получило.',
        'Help given on one day is one entry. Enter how many people received it.'
      ),
      evidence: label('Тізім', 'Список', 'Distribution list'),
    },
    application: {
      count: label(
        'Бір күнде қабылданған өтініштер — бір жазба. Өтініш берген адамдардың санын енгізіңіз.',
        'Заявления, принятые за один день, — одна запись. Укажите число заявителей.',
        'Applications received on one day are one entry. Enter how many people applied.'
      ),
      evidence: label('Өтініштер тізімі', 'Реестр заявлений', 'Application register'),
    },
    family: {
      count: label(
        'Бір отбасымен бір кездесу — бір жазба. Қатысқан отбасы мүшелерінің санын енгізіңіз.',
        'Одна встреча с одной семьёй — одна запись. Укажите, сколько членов семьи участвовало.',
        'One meeting with one family is one entry. Enter how many family members took part.'
      ),
      evidence: label('Акт, журнал жазбасы', 'Акт, запись в журнале', 'Visit record, journal entry'),
    },
    meeting: {
      count: label(
        'Бір отырыс немесе кеңесу — бір жазба. Қатысқан адамдардың санын енгізіңіз.',
        'Одно заседание или консультация — одна запись. Укажите число участников.',
        'One meeting or consultation is one entry. Enter how many people took part.'
      ),
      evidence: label('Хаттама', 'Протокол', 'Minutes'),
    },
    survey: {
      count: label(
        'Бір сауалнама — бір жазба. Жауап берген адамдардың санын енгізіңіз.',
        'Одно анкетирование — одна запись. Укажите число ответивших.',
        'One survey is one entry. Enter how many people answered.'
      ),
      evidence: label('Талдау қорытындысы', 'Аналитическая справка', 'Survey summary'),
    },
    desk: {
      count: label(
        'Аяқталған бір жұмыс — бір жазба. Мұнда қатысу саны есептелмейді.',
        'Одна завершённая работа — одна запись. Участия здесь не считаются.',
        'One finished piece of work is one entry. Attendance is not counted here.'
      ),
      evidence: label('Дайын құжат', 'Готовый документ', 'Finished document'),
    },
  };

  const activity = (id, category, section, rule, kk, ru, en) => ({id, category, section, rule, label: label(kk, ru, en)});
  const activities = [
    activity('individual-counselling', 'counselling', 'II', 'person', 'Жеке кеңес', 'Индивидуальная консультация', 'Individual counselling'),
    activity('group-counselling', 'counselling', 'II', 'session', 'Топтық кеңес', 'Групповая консультация', 'Group counselling'),
    activity('registered-student', 'counselling', 'III', 'person', 'Есепте тұрған оқушымен жұмыс', 'Работа с учеником, состоящим на учёте', 'Follow-up with a registered student'),
    activity('specialist-referral', 'counselling', 'IV', 'referral', 'Маманға бағыттау', 'Направление к специалисту', 'Specialist referral'),

    activity('bullying-prevention', 'prevention', 'II', 'session', 'Буллингтің алдын алу', 'Профилактика травли', 'Bullying prevention'),
    activity('online-safety', 'prevention', 'II', 'session', 'Қауіпсіз интернет', 'Безопасный интернет', 'Online safety'),
    activity('legal-literacy', 'prevention', 'II', 'session', 'Құқықтық сауаттылық', 'Правовая грамотность', 'Legal literacy'),
    activity('safe-environment', 'prevention', 'II', 'session', 'Қауіпсіз орта', 'Безопасная среда', 'Safe school environment'),
    activity('substance-use-prevention', 'prevention', 'II', 'session', 'Зиянды әдеттердің алдын алу', 'Профилактика вредных привычек', 'Substance use prevention'),
    activity('life-skills', 'prevention', 'II', 'session', 'Өмірлік дағдылар', 'Жизненные навыки', 'Life skills'),
    activity('attendance-support', 'prevention', 'III', 'person', 'Сабаққа қатысуды қолдау', 'Поддержка посещаемости', 'School attendance support'),

    activity('school-meals', 'support', 'II', 'aid', 'Ыстық тамақты ұйымдастыру', 'Организация горячего питания', 'School meal coordination'),
    activity('school-supplies', 'support', 'II', 'aid', 'Оқу құралдарымен қамту', 'Обеспечение учебными принадлежностями', 'School supplies'),
    activity('charity-drive', 'support', 'II', 'aid', 'Қайырымдылық акциясы', 'Благотворительная акция', 'Charity drive'),
    activity('assistance-applications', 'support', 'II', 'application', 'Көмекке өтініш қабылдау', 'Приём заявлений на помощь', 'Applications for assistance'),
    activity('guardianship-support', 'support', 'II', 'person', 'Қамқорлықтағы балаларды қолдау', 'Поддержка детей под опекой', 'Support for children in guardianship'),
    activity('special-needs-support', 'support', 'II', 'person', 'Ерекше білім беру қажеттілігі бар балаларды қолдау', 'Поддержка детей с особыми образовательными потребностями', 'Support for children with special educational needs'),

    activity('parent-meeting', 'family', 'V', 'session', 'Ата-аналар жиналысы', 'Родительское собрание', 'Parent meeting'),
    activity('parent-workshop', 'family', 'V', 'session', 'Ата-аналарға арналған семинар', 'Семинар для родителей', 'Parent workshop'),
    activity('family-meeting', 'family', 'V', 'family', 'Отбасымен кездесу', 'Встреча с семьёй', 'Family meeting'),
    activity('home-visit', 'family', 'V', 'family', 'Үйге бару', 'Посещение на дому', 'Home visit'),
    activity('living-conditions', 'family', 'I', 'family', 'Тұрмыстық жағдайды зерттеу', 'Обследование жилищно-бытовых условий', 'Living conditions assessment'),

    activity('teacher-consultation', 'partnership', 'IV', 'meeting', 'Педагогтермен кеңесу', 'Консультация для педагогов', 'Teacher consultation'),
    activity('prevention-council', 'partnership', 'IV', 'meeting', 'Құқық бұзушылықтың алдын алу кеңесі', 'Совет профилактики', 'Prevention council'),
    activity('juvenile-police', 'partnership', 'IV', 'meeting', 'Ювеналды полициямен жұмыс', 'Работа с ювенальной полицией', 'Work with juvenile police'),
    activity('public-services', 'partnership', 'IV', 'meeting', 'Мемлекеттік органдармен және ұйымдармен жұмыс', 'Работа с госорганами и организациями', 'Work with public services and NGOs'),

    activity('social-profile', 'assessment', 'I', 'desk', 'Әлеуметтік паспортты жаңарту', 'Обновление социального паспорта', 'Social profile update'),
    activity('needs-assessment', 'assessment', 'VI', 'person', 'Қажеттілікті бағалау', 'Оценка потребностей', 'Needs assessment'),
    activity('survey', 'assessment', 'VI', 'survey', 'Сауалнама', 'Анкетирование', 'Survey'),
    activity('data-analysis', 'assessment', 'VI', 'desk', 'Деректерді талдау және есеп', 'Анализ данных и отчёт', 'Data analysis and reporting'),
  ];

  // Version 1 stored positions instead of codes. This table opens old backups.
  const version1 = {
    groups: ['students', 'parents', 'teachers', 'mixed'],
    activities: [
      ['individual-counselling', 'group-counselling', 'specialist-referral'],
      ['bullying-prevention', 'online-safety', 'legal-literacy', 'attendance-support', 'safe-environment'],
      ['school-meals', 'school-supplies', 'assistance-applications', 'charity-drive'],
      ['parent-meeting', 'family-meeting', 'home-visit', 'parent-workshop'],
    ],
  };

  const byId = list => new Map(list.map(item => [item.id, item]));
  const index = {activity: byId(activities), category: byId(categories), section: byId(sections), group: byId(groups)};
  const find = (kind, id) => index[kind].get(id);
  const isDesk = id => find('activity', id)?.rule === 'desk';

  return {categories, sections, groups, rules, activities, version1, find, isDesk};
})();
if (typeof module === 'object') module.exports = Catalogue;
