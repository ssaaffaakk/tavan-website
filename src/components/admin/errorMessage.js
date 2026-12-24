/**
 * The admin editor's error text in the page language. The API names the field and the rule
 * (error.details); a field ending in _bs or _en is the same field in one language.
 */
export function adminErrorMessage(error, t) {
  if (error.code === 'slug_taken') return t('admin.error.slug_taken');
  if (error.code === 'not_signed_in') return t('admin.signedOut');
  if (error.code !== 'invalid_field') return t('error.general');
  if (!error.details) return error.message;

  const { field, rule, max, allowed } = error.details;
  const [, base, lang] = field.match(/^(.*?)(?:_(bs|en))?$/);
  const label = t(`admin.field.${base}`) + (lang ? ` (${lang.toUpperCase()})` : '');
  const text = t(`admin.rule.${rule}`)
    .replace('{max}', max)
    .replace('{allowed}', allowed?.join(', '));
  return `${label}: ${text}.`;
}
