import request from 'supertest';
import { inspect } from 'node:util';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/db.js';
import { clientKey } from '../server/lib/limits.js';
import { seedDatabase } from '../server/seed.js';

// Monday 4 January 2027, 10:30 in Sarajevo (UTC+1): today's 09:00 and 10:00 have started.
const NOW = new Date('2027-01-04T09:30:00Z');
const HOUR = 60 * 60 * 1000;

let app;
let db;
let now;
let sent; // emails the app sent, in order
let tried; // every email the app tried to send, sent or not
let mailFails; // true, or a function that picks which messages fail
let mailDelay; // ms; lets concurrent requests interleave while an email is "sending"
beforeEach(() => {
  db = openDatabase(':memory:');
  seedDatabase(db);
  now = NOW;
  sent = [];
  tried = [];
  mailFails = false;
  mailDelay = 0;
  const mailer = {
    async send(message) {
      if (mailDelay) await new Promise((resolve) => setTimeout(resolve, mailDelay));
      tried.push(message);
      if (mailFails === true || (typeof mailFails === 'function' && mailFails(message))) {
        throw new Error(`550 mailbox unavailable: ${message.to}`);
      }
      sent.push(message);
      return { delivery: 'outbox' };
    },
  };
  app = createApp({
    db,
    clock: () => now,
    mailer,
    settings: { publicUrl: 'http://localhost:5173', coordinatorEmail: 'coordinators@example.org' },
  });
});

const valid = {
  coordinator: 'mediha-kovacevic-jovanovic',
  startsAt: '2027-01-05T09:00',
  name: 'Test Person',
  email: 'test@example.org',
  interests: ['grupa-za-porodice'],
  message: 'Prvi put.',
  lang: 'bs',
};
const book = (body) => request(app).post('/api/bookings').send(body);

describe('GET /api/bookings/coordinators', () => {
  test('lists only coordinators who take meetings', async () => {
    const { body } = await request(app).get('/api/bookings/coordinators?lang=en');
    expect(body.coordinators.map((c) => c.slug)).toEqual([
      'jasmina-buljic',
      'mediha-kovacevic-jovanovic',
      'zlatan-jovanovic',
    ]);
    expect(body.coordinators[0]).toEqual({ slug: 'jasmina-buljic', name: 'Jasmina Buljić', role: expect.any(String) });
  });
});

describe('GET /api/bookings/slots', () => {
  test('offers the coming working-day hours, without ones that have started', async () => {
    const { body } = await request(app).get('/api/bookings/slots?coordinator=jasmina-buljic');
    const today = body.slots.filter((s) => s.date === '2027-01-04').map((s) => s.hour);
    expect(today).toEqual([11, 12, 13, 14, 15, 16]);
    expect(body.slots.some((s) => s.date === '2027-01-09')).toBe(false); // Saturday
    expect(body.slots.at(-1).date).toBe('2027-01-22'); // three weeks ahead, last working day
  });

  test('leaves out slots the coordinator already has booked, and only theirs', async () => {
    expect((await book(valid)).status).toBe(201);
    const mine = await request(app).get(`/api/bookings/slots?coordinator=${valid.coordinator}`);
    const other = await request(app).get('/api/bookings/slots?coordinator=jasmina-buljic');
    expect(mine.body.slots.map((s) => s.startsAt)).not.toContain(valid.startsAt);
    expect(other.body.slots.map((s) => s.startsAt)).toContain(valid.startsAt);
  });

  test('rejects a missing, unknown or non-bookable coordinator', async () => {
    for (const query of ['', '?coordinator=nobody', '?coordinator=volonter-1']) {
      const res = await request(app).get(`/api/bookings/slots${query}`);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('invalid_coordinator');
    }
  });
});

describe('POST /api/bookings', () => {
  test('ends the hold when the meeting starts, so it cannot be confirmed once it has begun', async () => {
    // 10:30 in Sarajevo; today's 11:00 starts in half an hour, before two hours are up.
    const res = await book({ ...valid, startsAt: '2027-01-04T11:00' });
    expect(res.body.booking.holdUntil).toBe('2027-01-04T10:00:00.000Z');
    expect(sent[0].text).toContain('Termin čuvamo do 11:00.');

    const token = db.prepare('SELECT confirm_token FROM bookings').get().confirm_token;
    now = new Date('2027-01-04T10:15:00Z'); // 11:15 in Sarajevo
    const confirm = await request(app).post('/api/bookings/confirm').send({ token });
    expect(confirm.status).toBe(404);
    expect(confirm.body.error.code).toBe('invalid_token');
    expect(sent).toHaveLength(1); // no "new meeting" email to the coordinators
  });

  test('holds a free slot for two hours and emails the visitor a confirmation link', async () => {
    const res = await book(valid);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      booking: {
        reference: expect.stringMatching(/^TAV-[0-9A-F]{8}$/),
        startsAt: '2027-01-05T09:00',
        coordinator: 'Mediha Kovačević-Jovanović',
        status: 'pending',
        holdUntil: '2027-01-04T11:30:00.000Z',
      },
      email: { delivery: 'outbox' },
    });
    const row = db.prepare('SELECT name, email, interests, message, lang, status, confirm_token FROM bookings').get();
    expect(row).toMatchObject({
      name: 'Test Person',
      email: 'test@example.org',
      interests: '["grupa-za-porodice"]',
      message: 'Prvi put.',
      lang: 'bs',
      status: 'pending',
    });
    expect(row.confirm_token).toMatch(/^[A-Za-z0-9_-]{32}$/);

    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('test@example.org');
    expect(sent[0].text).toContain(`http://localhost:5173/meet/confirm/${row.confirm_token}`);
    expect(sent[0].text).toContain(res.body.booking.reference);
    expect(sent[0].text).toContain('utorak, 5. januar');
    // Anyone can type any name and any address, so the name is not repeated to that address.
    expect(sent[0].text).not.toContain('Test Person');
  });

  test('writes the confirmation email in the visitor’s language', async () => {
    await book({ ...valid, lang: 'en' });
    expect(sent[0].text).toContain('Tuesday 5 January');
  });

  test('frees the hour and says so when the confirmation email cannot be sent', async () => {
    mailFails = true;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await book(valid);
    expect(res.status).toBe(503);
    expect(res.body.error).toMatchObject({ category: 'transient', code: 'mail_failed', retryable: true });
    expect(db.prepare('SELECT COUNT(*) AS n FROM bookings').get().n).toBe(0);
    expect(log).toHaveBeenCalled();
    expect(inspect(log.mock.calls)).not.toContain('test@example.org');
    log.mockRestore();
  });

  test('counts parallel bookings from one client before any email goes out', async () => {
    mailDelay = 20;
    const statuses = await Promise.all(
      ['2027-01-05T09:00', '2027-01-05T10:00', '2027-01-05T11:00'].map((startsAt, i) =>
        book({ ...valid, startsAt, email: `p${i}@example.org` }).then((res) => res.status),
      ),
    );
    expect(statuses.sort()).toEqual([201, 201, 429]);
  });

  test('refuses a slot that is already taken with a business error', async () => {
    await book(valid);
    const res = await book({ ...valid, email: 'other@example.org' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ category: 'business', code: 'slot_taken', retryable: false });
  });

  test('needs only coordinator, slot, name and email', async () => {
    const { coordinator, startsAt, name, email } = valid;
    expect((await book({ coordinator, startsAt, name, email })).status).toBe(201);
  });

  test.each([
    ['a slot that has started', { startsAt: '2027-01-04T10:00' }, 'invalid_slot'],
    ['a weekend slot', { startsAt: '2027-01-09T10:00' }, 'invalid_slot'],
    ['a slot after closing', { startsAt: '2027-01-05T17:00' }, 'invalid_slot'],
    ['a slot beyond three weeks', { startsAt: '2027-01-25T09:00' }, 'invalid_slot'],
    ['a non-bookable coordinator', { coordinator: 'volonter-1' }, 'invalid_coordinator'],
    ['an empty name', { name: '   ' }, 'invalid_name'],
    ['a name with a line break', { name: 'Ana\nEmail: other@example.org' }, 'invalid_name'],
    ['an email with a list separator', { email: 'x,test@example.org' }, 'invalid_email'],
    ['an email in angle brackets', { email: '<test@example.org>' }, 'invalid_email'],
    ['an email written as a group', { email: 'g:test@example.org;' }, 'invalid_email'],
    ['a very long name', { name: 'x'.repeat(101) }, 'invalid_name'],
    ['a malformed email', { email: 'not-an-email' }, 'invalid_email'],
    ['an unknown group', { interests: ['nope'] }, 'invalid_interests'],
    ['interests that are not a list', { interests: 'grupa-za-porodice' }, 'invalid_interests'],
    ['a very long message', { message: 'x'.repeat(1001) }, 'invalid_message'],
    ['an unknown language', { lang: 'de' }, 'invalid_language'],
  ])('rejects %s', async (_case, change, code) => {
    const res = await book({ ...valid, ...change });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ category: 'validation', code });
    expect(db.prepare('SELECT COUNT(*) AS n FROM bookings').get().n).toBe(0);
  });
});

describe('POST /api/bookings/confirm', () => {
  const tokenOf = () => db.prepare('SELECT confirm_token FROM bookings').get().confirm_token;
  const confirm = (token) => request(app).post('/api/bookings/confirm').send({ token });
  const statusOf = () => db.prepare('SELECT status FROM bookings').get()?.status;

  test('confirms the booking and emails the coordinators the details', async () => {
    const { body } = await book(valid);
    sent = [];
    const res = await confirm(tokenOf());
    expect(res.status).toBe(200);
    expect(res.body.booking).toEqual({
      reference: body.booking.reference,
      startsAt: '2027-01-05T09:00',
      coordinator: 'Mediha Kovačević-Jovanović',
      status: 'confirmed',
    });
    expect(db.prepare('SELECT status, confirm_token, hold_until FROM bookings').get()).toEqual({
      status: 'confirmed',
      confirm_token: null,
      hold_until: null,
    });
    const group = db.prepare("SELECT name_bs FROM support_groups WHERE slug = 'grupa-za-porodice'").get().name_bs;
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('coordinators@example.org');
    for (const detail of ['Test Person', 'test@example.org', group, 'Prvi put.', body.booking.reference, 'Mediha Kovačević-Jovanović']) {
      expect(sent[0].text).toContain(detail);
    }
  });

  test('a link works once', async () => {
    await book(valid);
    const token = tokenOf();
    expect((await confirm(token)).status).toBe(200);
    const again = await confirm(token);
    expect(again.status).toBe(404);
    expect(again.body.error).toMatchObject({ category: 'business', code: 'invalid_token' });
  });

  test('rejects an unknown or missing token', async () => {
    for (const token of ['nope', undefined, 42]) {
      const res = await confirm(token);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('invalid_token');
    }
  });

  test('an expired hold cannot be confirmed and frees the hour', async () => {
    await book(valid);
    const token = tokenOf();
    now = new Date(NOW.getTime() + 2 * HOUR + 1000);
    expect((await confirm(token)).status).toBe(404);
    const slots = await request(app).get(`/api/bookings/slots?coordinator=${valid.coordinator}`);
    expect(slots.body.slots.map((s) => s.startsAt)).toContain(valid.startsAt);
    expect((await book({ ...valid, email: 'other@example.org' })).status).toBe(201);
  });

  test('stays pending, and can be retried, when the coordinators cannot be emailed', async () => {
    await book(valid);
    const token = tokenOf();
    mailFails = true;
    const res = await confirm(token);
    expect(res.status).toBe(503);
    expect(res.body.error).toMatchObject({ code: 'mail_failed', retryable: true });
    expect(statusOf()).toBe('pending');
    mailFails = false;
    expect((await confirm(token)).status).toBe(200);
  });

  test('a booking whose confirmation is still being emailed takes no report, so a failed email leaves nothing behind', async () => {
    const { body } = await book(valid);
    const token = tokenOf();
    mailDelay = 20;
    mailFails = (message) => message.subject.startsWith('Novi razgovor');
    const confirming = confirm(token).then((res) => res); // .then sends the request now
    await new Promise((resolve) => setTimeout(resolve, 5));
    const gad7 = { id: 'gad7', answers: [1, 1, 1, 1, 1, 1, 1] };
    const shared = await request(app).post('/api/reports').send({ reference: body.booking.reference, results: [gad7] });
    expect((await confirming).status).toBe(503);
    expect(shared.status).toBe(404);

    // The hold then runs out; releasing it must still work for everyone.
    now = new Date(NOW.getTime() + 3 * HOUR);
    mailFails = false;
    expect((await request(app).get(`/api/bookings/slots?coordinator=${valid.coordinator}`)).status).toBe(200);
  });

  test('two clicks on one link confirm once and email the coordinators once', async () => {
    await book(valid);
    const token = tokenOf();
    sent = [];
    mailDelay = 20;
    const statuses = (await Promise.all([confirm(token), confirm(token)])).map((res) => res.status);
    expect(statuses.sort()).toEqual([200, 404]);
    expect(sent).toHaveLength(1);
  });

  test('two links for one email confirmed at the same time give one meeting', async () => {
    await book(valid);
    await book({ ...valid, startsAt: '2027-01-06T09:00' });
    const tokens = db.prepare('SELECT confirm_token FROM bookings').all().map((row) => row.confirm_token);
    mailDelay = 20;
    const statuses = (await Promise.all(tokens.map(confirm))).map((res) => res.status);
    expect(statuses.sort()).toEqual([200, 409]);
    expect(db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'confirmed'").get().n).toBe(1);
  });

  test('allows one upcoming confirmed meeting per email, told only to whoever holds the link', async () => {
    await book(valid);
    await confirm(tokenOf());
    await book({ ...valid, startsAt: '2027-01-06T09:00', email: 'TEST@example.org' });
    const second = db.prepare("SELECT confirm_token FROM bookings WHERE status = 'pending'").get().confirm_token;
    const res = await confirm(second);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ category: 'business', code: 'already_booked' });
    // The refused hold is released at once.
    expect(db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'pending'").get().n).toBe(0);
  });
});

describe('limits against filling the calendar', () => {
  test('does not reveal whether an email already has a booking', async () => {
    // Refusing a second booking for the same email would tell anyone that this person
    // booked a meeting with Tavan. The per-email rule waits for email confirmation (#3).
    const first = await book(valid);
    const again = await book({ ...valid, startsAt: '2027-01-06T09:00', email: 'TEST@example.org' });
    expect(again.status).toBe(first.status);
    expect(Object.keys(again.body)).toEqual(Object.keys(first.body));
    expect(again.body.booking.status).toBe('pending');
  });

  test('limits booking attempts from one connection to ten an hour', async () => {
    for (let attempt = 0; attempt < 10; attempt++) {
      expect((await book({ ...valid, email: 'bad' })).status).toBe(400);
    }
    const res = await book(valid);
    expect(res.status).toBe(429);
    expect(res.body.error).toMatchObject({ category: 'transient', code: 'rate_limited', retryable: true });
  });

  test('lets one client make at most two bookings in 24 hours', async () => {
    // Otherwise one client could use up the site-wide daily limit and lock everyone out.
    expect((await book(valid)).status).toBe(201);
    expect((await book({ ...valid, startsAt: '2027-01-05T10:00' })).status).toBe(201);
    const res = await book({ ...valid, startsAt: '2027-01-05T11:00' });
    expect(res.status).toBe(429);
    expect(res.body.error).toMatchObject({ category: 'transient', code: 'rate_limited', retryable: true });
  });

  /** The same app on the same database, as after a server restart. */
  function restart() {
    app = createApp({
      db,
      clock: () => now,
      mailer: { send: async () => ({ delivery: 'outbox' }) },
      settings: { publicUrl: 'http://localhost:5173', coordinatorEmail: 'coordinators@example.org' },
    });
  }

  test('keeps counting attempts after a restart', async () => {
    for (let attempt = 0; attempt < 10; attempt++) await book({ ...valid, email: 'bad' });
    restart();
    expect((await book(valid)).status).toBe(429);
  });

  test('keeps counting a client’s bookings after a restart', async () => {
    expect((await book(valid)).status).toBe(201);
    expect((await book({ ...valid, startsAt: '2027-01-05T10:00' })).status).toBe(201);
    restart();
    expect((await book({ ...valid, startsAt: '2027-01-05T11:00' })).status).toBe(429);
  });

  test('keeps a client’s address at most 24 hours', async () => {
    expect((await book(valid)).status).toBe(201);
    expect(db.prepare('SELECT COUNT(*) AS n FROM rate_events').get().n).toBe(2); // the attempt and the booking
    now = new Date(NOW.getTime() + 24 * HOUR + 1);
    await book({ ...valid, email: 'bad' });
    expect(db.prepare('SELECT at FROM rate_events').all()).toEqual([{ at: now.getTime() }]);
  });

  test('pauses booking after twenty new bookings in 24 hours, whatever the address', async () => {
    const coordinatorId = db.prepare("SELECT id FROM team_members WHERE slug = 'jasmina-buljic'").get().id;
    const insert = db.prepare(
      `INSERT INTO bookings (reference, coordinator_id, starts_at, name, email, lang, created_at)
       VALUES (?, ?, ?, 'N', 'n@example.org', 'bs', ?)`,
    );
    // One booking made 25 hours ago no longer counts; nineteen recent ones do.
    insert.run('TAV-OLD', coordinatorId, '2027-01-04T16:00', new Date(NOW - 25 * HOUR).toISOString());
    for (let i = 0; i < 19; i++) {
      insert.run(`TAV-${i}`, coordinatorId, `2027-01-${String(11 + Math.floor(i / 8)).padStart(2, '0')}T${String(9 + (i % 8)).padStart(2, '0')}:00`, new Date(NOW - HOUR).toISOString());
    }
    expect((await book(valid)).status).toBe(201); // the 20th within 24 hours
    const res = await book({ ...valid, startsAt: '2027-01-05T10:00' });
    expect(res.status).toBe(503);
    expect(res.body.error).toMatchObject({ category: 'transient', code: 'bookings_paused', retryable: true });
  });

  // Twenty confirmed bookings made an hour ago: the site-wide limit is reached.
  const fillTheDay = () => {
    const coordinatorId = db.prepare("SELECT id FROM team_members WHERE slug = 'jasmina-buljic'").get().id;
    const insert = db.prepare(
      `INSERT INTO bookings (reference, coordinator_id, starts_at, name, email, lang, created_at)
       VALUES (?, ?, ?, 'N', 'n@example.org', 'bs', ?)`,
    );
    for (let i = 0; i < 20; i++) {
      insert.run(`TAV-${i}`, coordinatorId, `2027-01-${String(11 + Math.floor(i / 8)).padStart(2, '0')}T${String(9 + (i % 8)).padStart(2, '0')}:00`, new Date(NOW - HOUR).toISOString());
    }
  };

  test('tells the coordinators once a day that online booking has paused', async () => {
    fillTheDay();
    expect((await book(valid)).status).toBe(503);
    expect((await book({ ...valid, startsAt: '2027-01-05T10:00' })).status).toBe(503);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('coordinators@example.org');
    expect(sent[0].text).not.toContain('test@example.org'); // nothing about who tried

    // A day later the limit is reached again: one more notice.
    now = new Date(NOW.getTime() + 24 * HOUR + 1000);
    db.prepare('UPDATE bookings SET created_at = ?').run(new Date(now.getTime() - HOUR).toISOString());
    expect((await book({ ...valid, startsAt: '2027-01-06T10:00' })).status).toBe(503);
    expect(sent).toHaveLength(2);
  });

  test('still answers bookings_paused when the notice to the coordinators cannot be sent', async () => {
    fillTheDay();
    mailFails = true;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await book(valid);
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('bookings_paused');
    expect(tried.map((message) => message.to)).toEqual(['coordinators@example.org']);
    expect(log).toHaveBeenCalled();
    expect(inspect(log.mock.calls)).not.toContain('coordinators@example.org');
    log.mockRestore();
  });
});

describe('clientKey', () => {
  test('counts a whole IPv6 /64 network as one client', () => {
    expect(clientKey('2001:db8:1:2:aaaa::1')).toBe(clientKey('2001:db8:1:2:bbbb::9'));
    expect(clientKey('2001:db8:1:2::1')).not.toBe(clientKey('2001:db8:1:3::1'));
  });

  test('treats an IPv4-mapped address as the IPv4 address', () => {
    expect(clientKey('::ffff:203.0.113.7')).toBe('203.0.113.7');
    expect(clientKey('203.0.113.7')).toBe('203.0.113.7');
  });

  test('expands shortened IPv6 forms before taking the prefix', () => {
    expect(clientKey('2001:db8::1')).toBe(clientKey('2001:0db8:0000:0000:ffff::2'));
  });
});
