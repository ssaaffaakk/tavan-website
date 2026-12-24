import { describe, expect, test } from 'vitest';
import { withValidChoices } from '../src/components/admin/ContentEditor.jsx';

const fields = [
  { name: 'kind', options: ['text', 'news'] },
  { name: 'category', options: (form) => ({ text: ['prose', 'poetry'], news: ['news', 'event'] })[form.kind] },
];

describe('admin form choices', () => {
  test('a category that the new kind does not offer becomes its first category', () => {
    expect(withValidChoices(fields, { kind: 'news', category: 'poetry' })).toEqual({ kind: 'news', category: 'news' });
  });

  test('a category the kind offers stays as chosen', () => {
    expect(withValidChoices(fields, { kind: 'news', category: 'event' })).toEqual({ kind: 'news', category: 'event' });
  });
});
