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

/** Where a post lives: texts and news have separate sections. */
export const postPath = (post) => `/${post.kind === 'text' ? 'texts' : 'news'}/${post.slug}`;

/** A post body as paragraphs: split on blank lines; single line breaks (poem lines) stay inside. */
export const paragraphs = (body) =>
  body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
