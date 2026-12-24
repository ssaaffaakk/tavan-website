import { expect, test } from 'vitest';
import { dictionary } from '../src/i18n/dictionary.js';

test('Bosnian and English define the same interface strings', () => {
  expect(Object.keys(dictionary.en).sort()).toEqual(Object.keys(dictionary.bs).sort());
});

test('no interface string is empty', () => {
  for (const strings of Object.values(dictionary)) {
    for (const value of Object.values(strings)) expect(value.trim()).not.toBe('');
  }
});
