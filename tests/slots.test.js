import { describe, expect, test } from 'vitest';
import { listSlots, isBookableSlot, OPENING_HOUR, CLOSING_HOUR } from '../server/lib/slots.js';

// 2026-12-23 is a Wednesday.
const wednesdayMorning = { today: '2026-12-23', nowHour: 8, days: 7 };

describe('listSlots', () => {
  test('offers one-hour slots starting 09:00 through 16:00 on a working day', () => {
    const hours = listSlots(wednesdayMorning)
      .filter((s) => s.date === '2026-12-23')
      .map((s) => s.hour);
    expect(hours).toEqual([9, 10, 11, 12, 13, 14, 15, 16]);
    expect(OPENING_HOUR).toBe(9);
    expect(CLOSING_HOUR).toBe(17);
  });

  test('skips Saturday and Sunday', () => {
    const dates = new Set(listSlots(wednesdayMorning).map((s) => s.date));
    expect(dates.has('2026-12-26')).toBe(false);
    expect(dates.has('2026-12-27')).toBe(false);
    expect([...dates]).toEqual(['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-28', '2026-12-29']);
  });

  test('drops slots today that have already started', () => {
    const hours = listSlots({ ...wednesdayMorning, nowHour: 13 })
      .filter((s) => s.date === '2026-12-23')
      .map((s) => s.hour);
    expect(hours).toEqual([14, 15, 16]);
  });

  test('formats startsAt as local date and hour', () => {
    expect(listSlots(wednesdayMorning)[0].startsAt).toBe('2026-12-23T09:00');
  });
});

describe('isBookableSlot', () => {
  test('accepts a listed slot', () => {
    expect(isBookableSlot('2026-12-28T16:00', wednesdayMorning)).toBe(true);
  });

  test.each([
    ['weekend', '2026-12-26T10:00'],
    ['before opening', '2026-12-24T08:00'],
    ['ends after closing', '2026-12-24T17:00'],
    ['past', '2026-12-22T10:00'],
    ['beyond the window', '2027-01-15T10:00'],
    ['not on the hour', '2026-12-24T10:30'],
    ['malformed', 'tomorrow'],
  ])('rejects a %s slot', (_label, startsAt) => {
    expect(isBookableSlot(startsAt, wednesdayMorning)).toBe(false);
  });
});
