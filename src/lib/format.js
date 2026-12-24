export { formatDate, formatDay, formatDayParts } from '../../shared/dates.js';

/** Where a post lives: texts and news have separate sections. */
export const postPath = (post) => `/${post.kind === 'text' ? 'texts' : 'news'}/${post.slug}`;

/** A post body as paragraphs: split on blank lines; single line breaks (poem lines) stay inside. */
export const paragraphs = (body) =>
  body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
