import { inspect } from 'node:util';
import request from 'supertest';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/db.js';
import { seedDatabase } from '../server/seed.js';

// Monday 4 January 2027, 10:30 in Sarajevo.
const NOW = new Date('2027-01-04T09:30:00Z');

let app;
let db;
let sent;
let mailFails;
beforeEach(() => {
  db = openDatabase(':memory:');
  seedDatabase(db);
  sent = [];
  mailFails = false;
  const mailer = {
    async send(message) {
      if (mailFails) throw new Error(`550 mailbox unavailable: ${message.to}`);
      sent.push(message);
      return { delivery: 'outbox' };
    },
  };
  app = createApp({
    db,
    clock: () => NOW,
    mailer,
    settings: { publicUrl: 'http://localhost:5173', coordinatorEmail: 'coordinators@example.org' },
  });
});

function addBooking({ reference = 'TAV-0000BEEF', startsAt = '2027-01-05T14:00', status = 'confirmed' } = {}) {
  const coordinatorId = db.prepare("SELECT id FROM team_members WHERE slug = 'jasmina-buljic'").get().id;
  db.prepare(
    `INSERT INTO bookings (reference, coordinator_id, starts_at, name, email, lang, created_at, status)
     VALUES (?, ?, ?, 'Ana Anić', 'ana@example.org', 'bs', '2027-01-04T08:00:00Z', ?)`,
  ).run(reference, coordinatorId, startsAt, status);
}

const gad7 = { id: 'gad7', answers: [2, 2, 2, 2, 1, 1, 2] }; // 12: moderate
const phq9 = { id: 'phq9', answers: [1, 1, 1, 1, 0, 0, 0, 0, 1] }; // 5: mild, item 9 above zero
const share = (body) => request(app).post('/api/reports').send(body);

describe('POST /api/reports', () => {
  test('emails the coordinators the meeting time and the scores', async () => {
    addBooking();
    const res = await share({ reference: 'TAV-0000BEEF', results: [gad7, phq9] });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ report: { delivery: 'outbox' } });

    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('coordinators@example.org');
    const { text, subject } = sent[0];
    expect(text).toContain('utorak, 5. januar, 14:00–15:00');
    expect(text).toContain('GAD-7: 12 od 21');
    expect(text).toContain('PHQ-9: 5 od 27');
    expect(text).toMatch(/pitanje 9/i);
    for (const identity of ['Ana Anić', 'ana@example.org', 'TAV-0000BEEF']) {
      expect(text).not.toContain(identity);
      expect(subject).not.toContain(identity);
    }
  });

  test('scores the answers itself and ignores totals sent by the browser', async () => {
    addBooking();
    await share({ reference: 'TAV-0000BEEF', results: [{ ...gad7, total: 0, band: 'minimal' }] });
    expect(sent[0].text).toContain('GAD-7: 12 od 21');
    const stored = JSON.parse(db.prepare('SELECT results FROM shared_reports').get().results);
    expect(stored).toEqual([{ id: 'gad7', total: 12, max: 21, band: 'moderate', selfHarm: false }]);
  });

  test('says WEMWBS has no score bands', async () => {
    addBooking();
    await share({ reference: 'TAV-0000BEEF', results: [{ id: 'wemwbs', answers: Array(14).fill(3) }] });
    expect(sent[0].text).toContain('WEMWBS: 42 od 70');
  });

  test('accepts one report per meeting', async () => {
    addBooking();
    expect((await share({ reference: 'TAV-0000BEEF', results: [gad7] })).status).toBe(201);
    const again = await share({ reference: 'TAV-0000BEEF', results: [phq9] });
    expect(again.status).toBe(409);
    expect(again.body.error).toMatchObject({ category: 'business', code: 'already_shared' });
    expect(sent).toHaveLength(1);
  });

  test('gives the same answer for an unknown, unconfirmed or past meeting', async () => {
    addBooking({ reference: 'TAV-PENDING0', status: 'pending' });
    addBooking({ reference: 'TAV-PAST0000', startsAt: '2027-01-01T10:00' });
    for (const reference of ['TAV-NOPE0000', 'TAV-PENDING0', 'TAV-PAST0000', 42]) {
      const res = await share({ reference, results: [gad7] });
      expect(res.status).toBe(404);
      expect(res.body.error).toMatchObject({ category: 'business', code: 'unknown_booking' });
    }
    expect(sent).toHaveLength(0);
  });

  test('accepts a reference typed in lower case or with spaces around it', async () => {
    addBooking();
    expect((await share({ reference: '  tav-0000beef ', results: [gad7] })).status).toBe(201);
  });

  test.each([
    ['no results', []],
    ['results that are not a list', 'gad7'],
    ['the same questionnaire twice', [gad7, gad7]],
    ['an unknown questionnaire', [{ id: 'nope', answers: [] }]],
    ['an incomplete questionnaire', [{ id: 'gad7', answers: [1, 1] }]],
    ['an answer out of range', [{ id: 'gad7', answers: [9, 0, 0, 0, 0, 0, 0] }]],
    ['an empty entry', [null]],
    ['an empty entry after a valid one', [gad7, null]],
  ])('rejects %s', async (_case, results) => {
    addBooking();
    const res = await share({ reference: 'TAV-0000BEEF', results });
    expect(res.status).toBe(400);
    expect(res.body.error.category).toBe('validation');
    expect(sent).toHaveLength(0);
  });

  test('stores nothing, and can be retried, when the email cannot be sent', async () => {
    addBooking();
    mailFails = true;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await share({ reference: 'TAV-0000BEEF', results: [gad7] });
    expect(res.status).toBe(503);
    expect(res.body.error).toMatchObject({ code: 'mail_failed', retryable: true });
    expect(db.prepare('SELECT COUNT(*) AS n FROM shared_reports').get().n).toBe(0);
    expect(inspect(log.mock.calls)).not.toContain('coordinators@example.org');
    log.mockRestore();
    mailFails = false;
    expect((await share({ reference: 'TAV-0000BEEF', results: [gad7] })).status).toBe(201);
  });

  test('limits attempts per client, so references cannot be guessed', async () => {
    for (let i = 0; i < 10; i++) expect((await share({ reference: `TAV-GUESS00${i}`, results: [gad7] })).status).toBe(404);
    const res = await share({ reference: 'TAV-GUESS010', results: [gad7] });
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('rate_limited');
  });
});
