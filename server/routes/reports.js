import express from 'express';
import { AppError, validationError } from '../../shared/errors.js';
import { QUESTIONNAIRES, scoreQuestionnaire } from '../../shared/questionnaires.js';
import { reportEmail } from '../emails.js';
import { HOUR_MS, clientKey, recentEvents } from '../lib/limits.js';
import { sarajevoNow } from '../lib/slots.js';
import { mailErrorDetails, mailFailed } from '../mail.js';

// Booking references have 32 random bits; ten tries an hour per client makes guessing hopeless.
const ATTEMPTS_PER_HOUR = 10;

/** Scores every questionnaire from its raw answers; anything else the browser sent is ignored. */
function readResults(results) {
  const entries = Array.isArray(results) && results.every((result) => typeof result === 'object' && result !== null);
  const ids = entries ? results.map((result) => result.id) : [];
  if (ids.length === 0 || ids.length > Object.keys(QUESTIONNAIRES).length || new Set(ids).size !== ids.length) {
    throw validationError('Send each questionnaire at most once', 'invalid_results');
  }
  return results.map(({ id, answers }) => {
    const { total, max, band, flags } = scoreQuestionnaire(id, answers);
    return { id, total, max, band, selfHarm: flags.selfHarm };
  });
}

/** Questionnaire scores a visitor chose to send to the coordinators before their meeting. */
export function reportRoutes(db, clock, { mailer, settings }) {
  const router = express.Router();
  const attempts = recentEvents(HOUR_MS);

  router.post('/reports', async (req, res) => {
    const now = clock().getTime();
    const client = clientKey(req.ip);
    if (attempts.count(client, now) >= ATTEMPTS_PER_HOUR) {
      throw new AppError('transient', 'Too many attempts. Please try again later.', { status: 429, code: 'rate_limited' });
    }
    attempts.add(client, now);

    const results = readResults(req.body?.results);
    const reference = typeof req.body?.reference === 'string' ? req.body.reference.trim().toUpperCase() : '';
    // Unknown, unconfirmed and past meetings get the same answer, so a guess learns nothing.
    // hold_until is cleared only once the coordinators know about the meeting (see bookings.js).
    const booking = db
      .prepare(
        `SELECT b.id, b.starts_at, t.name AS coordinator
         FROM bookings b JOIN team_members t ON t.id = b.coordinator_id
         WHERE b.reference = ? AND b.status = 'confirmed' AND b.hold_until IS NULL AND b.starts_at >= ?`,
      )
      .get(reference, sarajevoNow(clock()).today);
    if (!booking) {
      throw new AppError('business', 'No upcoming confirmed meeting has this reference.', {
        status: 404,
        code: 'unknown_booking',
      });
    }

    // Claimed before the await below; the unique index on booking_id makes it one per meeting.
    let reportId;
    try {
      reportId = db
        .prepare("INSERT INTO shared_reports (booking_id, results, delivery, created_at) VALUES (?, ?, 'outbox', ?)")
        .run(booking.id, JSON.stringify(results), new Date(now).toISOString()).lastInsertRowid;
    } catch (error) {
      if (error?.errcode === 2067) {
        throw new AppError('business', 'Results for this meeting have already been shared.', { code: 'already_shared' });
      }
      throw error;
    }

    let delivery;
    try {
      ({ delivery } = await mailer.send({
        to: settings.coordinatorEmail,
        ...reportEmail({
          startsAt: booking.starts_at,
          coordinator: booking.coordinator,
          results: results.map((result) => ({ ...result, name: QUESTIONNAIRES[result.id].name })),
        }),
      }));
    } catch (error) {
      db.prepare('DELETE FROM shared_reports WHERE id = ?').run(reportId);
      console.error('Questionnaire report email failed:', mailErrorDetails(null, error));
      throw mailFailed();
    }
    db.prepare('UPDATE shared_reports SET delivery = ? WHERE id = ?').run(delivery, reportId);
    res.status(201).json({ report: { delivery } });
  });

  return router;
}
