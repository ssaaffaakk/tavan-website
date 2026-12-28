import { transaction } from '../db.js';
import { sarajevoNow } from './slots.js';

/** How long a meeting's personal data (and any shared scores, which are health data) is kept after its date. */
export const RETENTION_DAYS = 30;

/**
 * Deletes meetings dated more than RETENTION_DAYS before today in Sarajevo, with their shared
 * questionnaire scores. Payment data (donations) is never touched. Returns what was deleted.
 */
export function deleteOldData(db, clock) {
  const today = new Date(`${sarajevoNow(clock()).today}T00:00:00Z`);
  // starts_at is a Sarajevo time like 2027-01-04T10:00, so a plain date compares as earlier
  // than any time on that same day: this keeps the whole cutoff day.
  const cutoff = new Date(today.getTime() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return transaction(db, () => {
    // Scores first: they point at their meeting.
    const reports = db
      .prepare('DELETE FROM shared_reports WHERE booking_id IN (SELECT id FROM bookings WHERE starts_at < ?)')
      .run(cutoff).changes;
    const meetings = db.prepare('DELETE FROM bookings WHERE starts_at < ?').run(cutoff).changes;
    return { meetings, reports };
  });
}
