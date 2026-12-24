// Meeting slots: one hour, Monday to Friday, first start 09:00, last end 17:00.
// All dates are local Sarajevo calendar dates ("YYYY-MM-DD"); hours are 0-23.

export const OPENING_HOUR = 9;
export const CLOSING_HOUR = 17;
export const TIME_ZONE = 'Europe/Sarajevo';

const SLOT_PATTERN = /^(\d{4}-\d{2}-\d{2})T(\d{2}):00$/;

function addDays(date, count) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + count);
  return d.toISOString().slice(0, 10);
}

function isWeekday(date) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day !== 0 && day !== 6;
}

const pad = (n) => String(n).padStart(2, '0');

/** Current calendar date and hour in Sarajevo. */
export function sarajevoNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { today: `${parts.year}-${parts.month}-${parts.day}`, nowHour: Number(parts.hour) };
}

/** The moment a slot ("YYYY-MM-DDTHH:00", Sarajevo time) starts. */
export function slotStart(startsAt) {
  const asIfUtc = new Date(`${startsAt}:00Z`);
  const { today, nowHour } = sarajevoNow(asIfUtc);
  const offset = Date.parse(`${today}T${pad(nowHour)}:00:00Z`) - asIfUtc.getTime(); // Sarajevo ahead of UTC
  return new Date(asIfUtc.getTime() - offset);
}

/** Slots from `today` for `days` calendar days, without the ones that already started. */
export function listSlots({ today, nowHour, days }) {
  const slots = [];
  for (let offset = 0; offset < days; offset++) {
    const date = addDays(today, offset);
    if (!isWeekday(date)) continue;
    for (let hour = OPENING_HOUR; hour < CLOSING_HOUR; hour++) {
      if (offset === 0 && hour <= nowHour) continue;
      slots.push({ date, hour, startsAt: `${date}T${pad(hour)}:00` });
    }
  }
  return slots;
}

export function isBookableSlot(startsAt, window) {
  if (typeof startsAt !== 'string' || !SLOT_PATTERN.test(startsAt)) return false;
  return listSlots(window).some((slot) => slot.startsAt === startsAt);
}
