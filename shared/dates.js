// Bosnian month names are written out here because some browsers ship without
// Bosnian locale data and Intl then prints "2026 M12 15". Names as in ICU's bs locale.
const BS_MONTHS = [
  'januar',
  'februar',
  'mart',
  'april',
  'maj',
  'juni',
  'juli',
  'august',
  'septembar',
  'oktobar',
  'novembar',
  'decembar',
];

const englishDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "15. decembar 2026." / "15 December 2026" from an ISO date ("YYYY-MM-DD"). */
export function formatDate(isoDate, lang) {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (lang === 'bs') return `${day}. ${BS_MONTHS[month - 1]} ${year}.`;
  return englishDate.format(new Date(Date.UTC(year, month - 1, day)));
}

const BS_WEEKDAYS = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];

const englishDay = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** "utorak, 5. januar" / "Tuesday 5 January" from an ISO date ("YYYY-MM-DD"). */
export function formatDay(isoDate, lang) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (lang === 'bs') return `${BS_WEEKDAYS[date.getUTCDay()]}, ${day}. ${BS_MONTHS[month - 1]}`;
  return englishDay.format(date);
}

const englishWeekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' });
const englishDayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** ["utorak", "5. januar"] / ["Tuesday", "5 January"]: formatDay as two lines, for narrow screens. */
export function formatDayParts(isoDate, lang) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (lang === 'bs') return [BS_WEEKDAYS[date.getUTCDay()], `${day}. ${BS_MONTHS[month - 1]}`];
  return [englishWeekday.format(date), englishDayMonth.format(date)];
}
