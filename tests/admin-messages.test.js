import { describe, expect, test } from 'vitest';
import { adminErrorMessage } from '../src/components/admin/errorMessage.js';
import { dictionary } from '../src/i18n/dictionary.js';

const tFor = (lang) => (key) => dictionary[lang][key] ?? key;
const invalid = (details) => ({ code: 'invalid_field', message: 'English text from the API', details });

describe('admin error messages', () => {
  test('say which field broke which rule, in Bosnian', () => {
    const t = tFor('bs');
    expect(adminErrorMessage(invalid({ field: 'title_en', rule: 'required', max: 200 }), t)).toBe(
      'Naslov (EN): obavezno polje, najviše 200 znakova.',
    );
    expect(adminErrorMessage(invalid({ field: 'author', rule: 'max_length', max: 120 }), t)).toBe(
      'Autor/ica: najviše 120 znakova.',
    );
    expect(adminErrorMessage(invalid({ field: 'published_at', rule: 'date' }), t)).toBe(
      'Datum objave: datum u obliku GGGG-MM-DD.',
    );
    expect(adminErrorMessage({ code: 'slug_taken', message: 'This slug is already used.' }, t)).toBe(
      'Ova adresa (slug) je već zauzeta.',
    );
  });

  test('say the same in English', () => {
    const t = tFor('en');
    expect(adminErrorMessage(invalid({ field: 'title_en', rule: 'required', max: 200 }), t)).toBe(
      'Title (EN): required, at most 200 characters.',
    );
    expect(adminErrorMessage(invalid({ field: 'sort_order', rule: 'whole_number' }), t)).toBe(
      'Order: a whole number from 0 to 9999.',
    );
  });

  test('fall back to the general error for anything else', () => {
    const t = tFor('bs');
    expect(adminErrorMessage({ code: 'transient', message: 'Database busy' }, t)).toBe(dictionary.bs['meet.error']);
  });
});
