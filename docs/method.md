# Method

What the numbers in the journal mean and how they are calculated. The code is in [`js/model.js`](../js/model.js) and [`js/reports.js`](../js/reports.js).

## What is counted

| Term | Meaning |
| --- | --- |
| Entry | One activity on one day with one group of participants. It counts as one activity in every total. |
| Attendance | The number of participants in an entry. Totals add the entries together. |
| Desk work | Work without participants, such as updating the social profile. It counts as an activity and adds nothing to attendance. Reports show a dash. |
| Target | The number of activities planned for one quarter. |
| School year | 1 September to 31 August. Work in the summer is never left out. |

**Attendance is not reach.** Twelve students who come to two meetings give an attendance of 24. The journal has no way to recognise a person, so it cannot report how many different people took part. Reports say this in a note under the table.

Each activity has a counting rule that the form shows while you type. All rules are in [Activities and counting rules](activities.md).

## Progress against the plan

Progress counts planned work only. For each activity the journal takes the smaller of two numbers: what was done and what was planned. It adds these up and divides by the total plan.

> Planned: 2 home visits and 2 parent meetings. Done: 6 home visits and no meetings.
> Progress is 2 of 4, or 50%. Six visits do not replace two meetings.

Work outside the plan appears in reports with a dash in the plan column. It raises the number of activities but not the percentage. Progress for a year compares yearly totals, so a visit made a quarter late still counts.

Only quarters and school years are compared with the plan. A month or other dates show activities and attendance alone, because targets are set by quarter.

## Quarters and breaks

Dates for 2026–2027 come from Order No. 213-НҚ of 29 July 2026:

| Quarter | From | To |
| --- | --- | --- |
| 1 | 1 September 2026 | 25 October 2026 |
| 2 | 2 November 2026 | 27 December 2026 |
| 3 | 11 January 2027 | 21 March 2027 |
| 4 | 29 March 2027 | 25 May 2027 |

The order sets the breaks and the first and last day of the year. The dates of the quarters follow from them. For other years the journal suggests the same days and asks the user to check them.

A quarterly report covers the official dates. If there are entries in the break that follows, the page says how many and offers to include them. In the progress table, work during a break belongs to the quarter before it, and summer belongs to the fourth quarter.

## Sources

- [Order No. 130](https://adilet.zan.kz/rus/docs/V2000020317) of the Minister of Education and Science, 6 April 2020, as amended on 15 July 2026: the annual plan form and its six sections.
- [Order No. 338](https://adilet.zan.kz/rus/docs/V090005750_), 13 July 2009, as amended: duties of a social pedagogue in a school (paragraph 84).
- Order No. 213-НҚ of the Acting Minister of Education, 29 July 2026: [the school year and its breaks](https://www.gov.kz/org/uspen-bilim/press/news/details/1269082?lang=ru).

## Limits

- Placing an activity in a section of the plan is our reading of the order.
- The journal shows how much work was done. It does not show whether the work helped. That needs other evidence, such as a survey or a case review.
- Two people can still count differently. The pilot protocol includes a test of agreement between users.
