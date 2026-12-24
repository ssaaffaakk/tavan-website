import { afterEach, describe, expect, test, vi } from 'vitest';
import { formatDate, formatDay, formatDayParts, paragraphs, postPath } from '../src/lib/format.js';

afterEach(() => vi.restoreAllMocks());

describe('formatDate', () => {
  test('writes Bosnian dates as "15. decembar 2026."', () => {
    expect(formatDate('2026-12-15', 'bs')).toBe('15. decembar 2026.');
    expect(formatDate('2025-03-05', 'bs')).toBe('5. mart 2025.');
  });

  test('writes English dates as "15 December 2026"', () => {
    expect(formatDate('2026-12-15', 'en')).toBe('15 December 2026');
  });

  test('does not depend on the browser having Bosnian locale data', () => {
    // Some browsers have no Bosnian data and fall back to "2026 M12 15" (seen in the app's browser).
    const RealFormat = Intl.DateTimeFormat;
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation((locale, options) =>
      String(locale).startsWith('bs') ? { format: () => '2026 M12 15' } : new RealFormat(locale, options),
    );
    expect(formatDate('2026-12-15', 'bs')).toBe('15. decembar 2026.');
  });
});

test('postPath sends texts and news to their own sections', () => {
  expect(postPath({ kind: 'text', slug: 'a' })).toBe('/texts/a');
  expect(postPath({ kind: 'news', slug: 'b' })).toBe('/news/b');
});

describe('paragraphs', () => {
  test('splits on blank lines and keeps single line breaks inside a paragraph', () => {
    expect(paragraphs('One line\nnext line\n\nSecond')).toEqual(['One line\nnext line', 'Second']);
  });

  test('ignores extra blank lines and surrounding space', () => {
    expect(paragraphs('\n A \n\n\n\n B \n')).toEqual(['A', 'B']);
  });
});

describe('formatDay', () => {
  test('names the weekday and date without the year', () => {
    expect(formatDay('2027-01-05', 'bs')).toBe('utorak, 5. januar');
    expect(formatDay('2027-01-05', 'en')).toBe('Tuesday 5 January');
  });

  test('gets the weekday right across months and years', () => {
    expect(formatDay('2026-12-31', 'bs')).toBe('četvrtak, 31. decembar');
    expect(formatDay('2027-03-01', 'en')).toBe('Monday 1 March');
  });
});

describe('formatDayParts', () => {
  test('splits the day into weekday and date, for two-line labels', () => {
    expect(formatDayParts('2027-01-05', 'bs')).toEqual(['utorak', '5. januar']);
    expect(formatDayParts('2027-01-05', 'en')).toEqual(['Tuesday', '5 January']);
    expect(formatDayParts('2026-12-31', 'bs')).toEqual(['četvrtak', '31. decembar']);
  });
});
