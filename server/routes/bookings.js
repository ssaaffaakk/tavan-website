import { randomBytes } from 'node:crypto';
import express from 'express';
import { AppError, validationError } from '../../shared/errors.js';
import { bookingsPausedEmail, confirmationEmail, coordinatorEmail } from '../emails.js';
import { HOUR_MS, clientKey, storedEvents } from '../lib/limits.js';
import { isBookableSlot, listSlots, sarajevoNow, slotStart } from '../lib/slots.js';
import { mailErrorDetails, mailFailed } from '../mail.js';
import { languageOf } from './content.js';

/** How far ahead visitors can book, in calendar days. */
export const BOOKING_DAYS = 21;

/** How long a new booking holds its hour while the visitor confirms it by email, at most until it starts. */
const HOLD_MS = 2 * 60 * 60 * 1000;

// One plain address: no characters that address lists, groups or display names use
// (, ; : < > " ( ) [ ] \), so the address stored is the address the mail library sends to.
export const EMAIL_PATTERN = /^[^\s@,;:<>"()[\]\\]+@[^\s@,;:<>"()[\]\\]+\.[^\s@,;:<>"()[\]\\]+$/;
const CONTROL_CHARACTER = /\p{Cc}/u;

// Limits that keep a script from filling the calendar. The one-meeting-per-email rule is
// checked at confirmation, where it reveals nothing to anyone but the address's owner.
const ATTEMPTS_PER_HOUR = 10; // per client
const BOOKINGS_PER_CLIENT_PER_DAY = 2; // so one client cannot use up the site-wide limit
// Site-wide; counts the hours the calendar actually loses: bookings confirmed in the last
// 24 hours plus holds still running. An expired hold takes no hour, so it no longer counts.
const BOOKINGS_PER_DAY = 20;

const invalidToken = () =>
  new AppError('business', 'This link has expired or has already been used.', { status: 404, code: 'invalid_token' });

const tooMany = () =>
  new AppError('transient', 'Too many booking attempts. Please try again later.', { status: 429, code: 'rate_limited' });

const text = (value) => (typeof value === 'string' ? value.trim() : '');

/** A coordinator's two meetings at the same hour are prevented by the table's UNIQUE (coordinator_id, starts_at). */
const isSlotTaken = (error) =>
  error?.errcode === 2067 && error.message.includes('bookings.coordinator_id, bookings.starts_at');

export function bookingRoutes(db, clock, { mailer, settings }) {
  const router = express.Router();

  /** Unconfirmed holds whose time ran out give their hour back. */
  const releaseExpiredHolds = () =>
    db.prepare("DELETE FROM bookings WHERE status = 'pending' AND hold_until <= ?").run(clock().toISOString());

  let pauseNoticeAt = -Infinity; // when the coordinators were last told that booking paused

  /** Tells the coordinators, at most once a day, that the daily limit paused booking. */
  async function noticePause(now) {
    if (now - pauseNoticeAt < 24 * HOUR_MS) return;
    const previous = pauseNoticeAt;
    pauseNoticeAt = now; // before the await, so parallel requests send one notice
    try {
      await mailer.send({ to: settings.coordinatorEmail, ...bookingsPausedEmail({ limit: BOOKINGS_PER_DAY }) });
    } catch (error) {
      // Agreed: the visitor gets the same answer either way, so a failed notice is only
      // logged, and the next paused request tries again.
      pauseNoticeAt = previous;
      console.error('Booking paused notice failed:', mailErrorDetails(null, error));
    }
  }
  const window = () => ({ ...sarajevoNow(clock()), days: BOOKING_DAYS });
  // In the database, so a restart does not reset them.
  const attempts = storedEvents(db, 'booking_attempt', HOUR_MS);
  const bookingsByClient = storedEvents(db, 'booking', 24 * HOUR_MS);

  function findCoordinator(slug) {
    const coordinator =
      typeof slug === 'string' &&
      db.prepare('SELECT id, name FROM team_members WHERE slug = ? AND bookable = 1').get(slug);
    if (!coordinator) throw validationError('Choose one of the coordinators', 'invalid_coordinator');
    return coordinator;
  }

  function readBooking(body) {
    const coordinator = findCoordinator(body.coordinator);
    if (!isBookableSlot(body.startsAt, window())) throw validationError('Choose one of the offered times', 'invalid_slot');

    const name = text(body.name);
    if (!name || name.length > 100 || CONTROL_CHARACTER.test(name)) throw validationError('Name is required (at most 100 characters)', 'invalid_name');

    const email = text(body.email);
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) throw validationError('Enter a valid email address', 'invalid_email');

    const interests = body.interests ?? [];
    const knownGroup = db.prepare('SELECT 1 FROM support_groups WHERE slug = ?');
    if (!Array.isArray(interests) || interests.length > 10 || !interests.every((slug) => typeof slug === 'string' && knownGroup.get(slug))) {
      throw validationError('Choose groups from the list', 'invalid_interests');
    }

    const message = text(body.message);
    if (message.length > 1000) throw validationError('The note can be at most 1000 characters', 'invalid_message');

    const lang = body.lang ?? 'bs';
    if (!['bs', 'en'].includes(lang)) throw validationError('lang must be "bs" or "en"', 'invalid_language');

    return { coordinator, startsAt: body.startsAt, name, email, interests, message: message || null, lang };
  }

  router.get('/bookings/coordinators', (req, res) => {
    const lang = languageOf(req);
    const coordinators = db
      .prepare(`SELECT slug, name, role_${lang} AS role FROM team_members WHERE bookable = 1 ORDER BY sort_order`)
      .all();
    res.json({ coordinators });
  });

  router.get('/bookings/slots', (req, res) => {
    const coordinator = findCoordinator(req.query.coordinator);
    releaseExpiredHolds();
    const taken = new Set(
      db
        .prepare('SELECT starts_at FROM bookings WHERE coordinator_id = ?')
        .all(coordinator.id)
        .map((row) => row.starts_at),
    );
    res.json({ slots: listSlots(window()).filter((slot) => !taken.has(slot.startsAt)) });
  });

  router.post('/bookings', async (req, res) => {
    const now = clock().getTime();
    const client = clientKey(req.ip);
    if (attempts.count(client, now) >= ATTEMPTS_PER_HOUR) throw tooMany();
    attempts.add(client, now);

    const booking = readBooking(req.body ?? {});
    if (bookingsByClient.count(client, now) >= BOOKINGS_PER_CLIENT_PER_DAY) throw tooMany();
    releaseExpiredHolds();
    const since = new Date(now - 24 * HOUR_MS).toISOString();
    if (db.prepare('SELECT COUNT(*) AS n FROM bookings WHERE created_at > ?').get(since).n >= BOOKINGS_PER_DAY) {
      await noticePause(now);
      throw new AppError('transient', 'Online booking is paused for now. Please write to us.', {
        code: 'bookings_paused',
      });
    }

    const reference = `TAV-${randomBytes(4).toString('hex').toUpperCase()}`;
    const token = randomBytes(24).toString('base64url');
    const holdUntil = new Date(Math.min(now + HOLD_MS, slotStart(booking.startsAt).getTime())).toISOString();
    try {
      db.prepare(
        `INSERT INTO bookings (reference, coordinator_id, starts_at, name, email, lang, interests, message,
                               created_at, status, confirm_token, hold_until)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      ).run(
        reference,
        booking.coordinator.id,
        booking.startsAt,
        booking.name,
        booking.email,
        booking.lang,
        JSON.stringify(booking.interests),
        booking.message,
        new Date(now).toISOString(),
        token,
        holdUntil,
      );
    } catch (error) {
      if (isSlotTaken(error)) {
        throw new AppError('business', 'This time has just been booked. Please choose another.', { code: 'slot_taken' });
      }
      throw error;
    }

    // Counted before the await below, so parallel requests from one client see each other.
    bookingsByClient.add(client, now);

    // The hold only makes sense if the visitor gets the link; otherwise give the hour back.
    let delivery;
    try {
      ({ delivery } = await mailer.send({
        to: booking.email,
        ...confirmationEmail({
          lang: booking.lang,
          startsAt: booking.startsAt,
          coordinator: booking.coordinator.name,
          reference,
          link: `${settings.publicUrl}/meet/confirm/${token}`,
          holdUntil,
        }),
      }));
    } catch (error) {
      db.prepare('DELETE FROM bookings WHERE reference = ?').run(reference);
      bookingsByClient.remove(client, now);
      console.error('Booking confirmation email failed:', mailErrorDetails(reference, error));
      throw mailFailed();
    }

    res.status(201).json({
      booking: { reference, startsAt: booking.startsAt, coordinator: booking.coordinator.name, status: 'pending', holdUntil },
      email: { delivery },
    });
  });

  router.post('/bookings/confirm', async (req, res) => {
    const token = req.body?.token;
    releaseExpiredHolds();
    const booking =
      typeof token === 'string' &&
      db
        .prepare(
          `SELECT b.id, b.reference, b.hold_until, b.starts_at, b.name, b.email, b.lang, b.interests, b.message, t.name AS coordinator
           FROM bookings b JOIN team_members t ON t.id = b.coordinator_id
           WHERE b.confirm_token = ? AND b.status = 'pending'`,
        )
        .get(token);
    if (!booking) throw invalidToken();

    // Whoever has the link controls this address, so telling them about their other meeting reveals nothing.
    const alreadyBooked = db
      .prepare("SELECT 1 FROM bookings WHERE status = 'confirmed' AND lower(email) = lower(?) AND starts_at >= ?")
      .get(booking.email, sarajevoNow(clock()).today);
    if (alreadyBooked) {
      db.prepare('DELETE FROM bookings WHERE id = ?').run(booking.id);
      throw new AppError('business', 'There is already a confirmed meeting for this email address.', {
        code: 'already_booked',
      });
    }

    // Claim the booking before the await below, so a second click or a second link for the
    // same address finds it already confirmed. Reading, checking and claiming run without a
    // pause in between, so no other request can run in the middle. hold_until stays set
    // until the coordinators have been told: until then the booking can still fall back to
    // pending, so nothing else (such as a shared report) may attach to it.
    db.prepare("UPDATE bookings SET status = 'confirmed', confirm_token = NULL WHERE id = ?").run(booking.id);

    const groupName = db.prepare('SELECT name_bs FROM support_groups WHERE slug = ?');
    const groups = JSON.parse(booking.interests).map((slug) => groupName.get(slug)?.name_bs ?? slug);
    try {
      await mailer.send({
        to: settings.coordinatorEmail,
        ...coordinatorEmail({
          startsAt: booking.starts_at,
          coordinator: booking.coordinator,
          reference: booking.reference,
          name: booking.name,
          email: booking.email,
          lang: booking.lang,
          groups,
          message: booking.message,
        }),
      });
    } catch (error) {
      // A meeting nobody at Tavan knows about must not count as confirmed: back to pending.
      db.prepare("UPDATE bookings SET status = 'pending', confirm_token = ?, hold_until = ? WHERE id = ?").run(
        token,
        booking.hold_until,
        booking.id,
      );
      console.error('Coordinator booking email failed:', mailErrorDetails(booking.reference, error));
      throw mailFailed();
    }
    db.prepare('UPDATE bookings SET hold_until = NULL WHERE id = ?').run(booking.id);

    res.json({
      booking: { reference: booking.reference, startsAt: booking.starts_at, coordinator: booking.coordinator, status: 'confirmed' },
    });
  });

  return router;
}
