import { beforeEach, describe, expect, test } from 'vitest';
import { openDatabase } from '../server/db.js';
import { deleteOldData } from '../server/lib/retention.js';
import { seedDatabase } from '../server/seed.js';

// Monday 4 January 2027, 10:30 in Sarajevo.
const NOW = new Date('2027-01-04T09:30:00Z');
const clock = () => NOW;

let db;
beforeEach(() => {
  db = openDatabase(':memory:');
  seedDatabase(db);
});

let references = 0;
function addMeeting(startsAt, { report = false } = {}) {
  const coordinatorId = db.prepare("SELECT id FROM team_members WHERE slug = 'jasmina-buljic'").get().id;
  const reference = `TAV-${String(++references).padStart(8, '0')}`;
  const { lastInsertRowid: id } = db
    .prepare(
      `INSERT INTO bookings (reference, coordinator_id, starts_at, name, email, lang, created_at, status)
       VALUES (?, ?, ?, 'Ana Anić', 'ana@example.org', 'bs', '2026-11-01T08:00:00Z', 'confirmed')`,
    )
    .run(reference, coordinatorId, startsAt);
  if (report) {
    db.prepare(
      "INSERT INTO shared_reports (booking_id, results, delivery, created_at) VALUES (?, '[]', 'outbox', '2026-11-01T09:00:00Z')",
    ).run(id);
  }
  return reference;
}

const meetings = () => db.prepare('SELECT reference FROM bookings ORDER BY reference').all().map((row) => row.reference);
const reports = () => db.prepare('SELECT COUNT(*) AS n FROM shared_reports').get().n;

describe('deleteOldData', () => {
  test('deletes a meeting more than 30 days past, with its shared scores', () => {
    addMeeting('2026-12-04T10:00', { report: true }); // 31 days before 4 January
    expect(deleteOldData(db, clock)).toEqual({ meetings: 1, reports: 1 });
    expect(meetings()).toEqual([]);
    expect(reports()).toBe(0);
  });

  test('keeps meetings from the last 30 days and upcoming ones', () => {
    const thirtyDaysAgo = addMeeting('2026-12-05T16:00', { report: true });
    const upcoming = addMeeting('2027-01-05T14:00', { report: true });
    expect(deleteOldData(db, clock)).toEqual({ meetings: 0, reports: 0 });
    expect(meetings()).toEqual([thirtyDaysAgo, upcoming]);
    expect(reports()).toBe(2);
  });

  test('never touches payment data', () => {
    addMeeting('2026-01-04T10:00');
    db.prepare(
      `INSERT INTO donations (stripe_session_id, amount_cents, currency, status, created_at)
       VALUES ('cs_test_old_paid', 2000, 'bam', 'paid', '2026-01-01T10:00:00Z'),
              ('cs_test_old_pending', 1000, 'bam', 'pending', '2026-01-01T10:00:00Z')`,
    ).run();
    deleteOldData(db, clock);
    expect(db.prepare('SELECT COUNT(*) AS n FROM donations').get().n).toBe(2);
  });
});
