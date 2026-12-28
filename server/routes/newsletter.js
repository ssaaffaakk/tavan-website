import { randomBytes } from 'node:crypto';
import express from 'express';
import { AppError, validationError } from '../../shared/errors.js';
import { newsletterAlreadyEmail, newsletterConfirmEmail, newsletterPostEmail } from '../emails.js';
import { HOUR_MS, clientKey, recentEvents } from '../lib/limits.js';
import { mailErrorDetails, mailFailed } from '../mail.js';
import { EMAIL_PATTERN } from './bookings.js';

/** How long the emailed confirmation link works. */
const SIGNUP_MS = 48 * HOUR_MS;
const SIGNUPS_PER_HOUR = 10; // per client
const EMAILS_PER_ADDRESS_PER_DAY = 3; // so the form cannot be used to flood someone's inbox

const newToken = () => randomBytes(24).toString('base64url');
const link = (settings, path, token) => `${settings.publicUrl}/newsletter/${path}/${token}`;

const invalidToken = () =>
  new AppError('business', 'This link has expired or has already been used.', { status: 404, code: 'invalid_token' });

export function newsletterRoutes(db, clock, { mailer, settings }) {
  const router = express.Router();
  const clients = recentEvents(HOUR_MS);

  // Whether or not the address is subscribed, the visitor gets the same answer and the
  // address gets one email: a confirmation link, or a note that it is already subscribed.
  router.post('/newsletter', async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      throw validationError('Enter a valid email address', 'invalid_email');
    }
    const lang = req.body?.lang === 'en' ? 'en' : 'bs';
    const time = clock().getTime();
    const client = clientKey(req.ip);
    const now = new Date(time).toISOString();
    // Per address in the database, so a restart or a flood of other addresses cannot reset it.
    db.prepare('DELETE FROM newsletter_emails WHERE sent_at <= ?').run(new Date(time - 24 * HOUR_MS).toISOString());
    const emailsToday = db.prepare('SELECT COUNT(*) AS n FROM newsletter_emails WHERE email = ?').get(email).n; // the column ignores case
    if (clients.count(client, time) >= SIGNUPS_PER_HOUR || emailsToday >= EMAILS_PER_ADDRESS_PER_DAY) {
      throw new AppError('transient', 'Too many attempts. Please try again later.', { status: 429, code: 'rate_limited' });
    }
    clients.add(client, time);
    db.prepare('INSERT INTO newsletter_emails (email, sent_at) VALUES (?, ?)').run(email, now);

    db.prepare('DELETE FROM newsletter_signups WHERE expires_at <= ?').run(now);
    const subscriber = db.prepare('SELECT token FROM subscribers WHERE email = ?').get(email); // the column ignores case

    let message;
    let signupToken = null;
    if (subscriber) {
      message = newsletterAlreadyEmail({ lang, unsubscribeLink: link(settings, 'unsubscribe', subscriber.token) });
    } else {
      // A repeated signup replaces the earlier token, so only the newest link works.
      signupToken = newToken();
      db.prepare(
        `INSERT INTO newsletter_signups (email, lang, token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (email) DO UPDATE SET lang = excluded.lang, token = excluded.token,
           expires_at = excluded.expires_at, created_at = excluded.created_at`,
      ).run(email, lang, signupToken, new Date(time + SIGNUP_MS).toISOString(), now);
      message = newsletterConfirmEmail({ lang, link: link(settings, 'confirm', signupToken) });
    }

    let delivery;
    try {
      ({ delivery } = await mailer.send({ to: email, ...message }));
    } catch (error) {
      if (signupToken) db.prepare('DELETE FROM newsletter_signups WHERE token = ?').run(signupToken);
      console.error('Newsletter signup email failed:', mailErrorDetails(null, error));
      throw mailFailed();
    }
    res.status(202).json({ delivery });
  });

  router.post('/newsletter/confirm', (req, res) => {
    const token = req.body?.token;
    const signup =
      typeof token === 'string' &&
      db
        .prepare('SELECT id, email, lang FROM newsletter_signups WHERE token = ? AND expires_at > ?')
        .get(token, clock().toISOString());
    if (!signup) throw invalidToken();
    db.prepare('DELETE FROM newsletter_signups WHERE id = ?').run(signup.id);
    db.prepare(
      'INSERT INTO subscribers (email, lang, token, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (email) DO NOTHING',
    ).run(signup.email, signup.lang, newToken(), clock().toISOString());
    res.json({ subscribed: true });
  });

  router.post('/newsletter/unsubscribe', (req, res) => {
    const token = req.body?.token;
    const { changes } =
      typeof token === 'string' ? db.prepare('DELETE FROM subscribers WHERE token = ?').run(token) : { changes: 0 };
    if (!changes) throw invalidToken();
    res.json({ unsubscribed: true });
  });

  // One-click unsubscribe (RFC 8058): mail programs POST here from the List-Unsubscribe
  // header. Only POST counts, so link scanners that open the address unsubscribe nobody.
  router.post('/newsletter/one-click/:token', (req, res) => {
    const { changes } = db.prepare('DELETE FROM subscribers WHERE token = ?').run(req.params.token);
    if (!changes) throw invalidToken();
    res.json({ unsubscribed: true });
  });

  return router;
}

/**
 * Emails a post to every subscriber in their language, each with their own unsubscribe
 * link. One failed email does not stop the rest; the caller gets both counts to show.
 * Subscribers who already got this post are left out, so sending it again (a second
 * click, a retry after a timeout) reaches only failed emails and new subscribers.
 */
export async function notifySubscribers({ db, mailer, settings, post }) {
  const subscribers = db.prepare('SELECT id, email, lang, token FROM subscribers ORDER BY id').all();
  // Claims nothing when the post was deleted or the subscriber left (or their row id now
  // belongs to someone else) during an earlier await, so they are skipped, not an error.
  const claim = db.prepare(
    `INSERT INTO newsletter_deliveries (post_id, subscriber_id, sent_at)
     SELECT p.id, s.id, ? FROM posts p, subscribers s WHERE p.id = ? AND s.id = ? AND s.token = ?
     ON CONFLICT DO NOTHING`,
  );
  const release = db.prepare('DELETE FROM newsletter_deliveries WHERE post_id = ? AND subscriber_id = ?');
  const section = post.kind === 'news' ? 'news' : 'texts';
  let sent = 0;
  let failed = 0;
  for (const subscriber of subscribers) {
    const { lang } = subscriber;
    // Claimed before the await, so a second run at the same time skips this subscriber too.
    if (!claim.run(new Date().toISOString(), post.id, subscriber.id, subscriber.token).changes) continue;
    try {
      await mailer.send({
        to: subscriber.email,
        ...newsletterPostEmail({
          lang,
          title: post[`title_${lang}`],
          excerpt: post[`excerpt_${lang}`],
          link: `${settings.publicUrl}/${section}/${post.slug}`,
          unsubscribeLink: link(settings, 'unsubscribe', subscriber.token),
        }),
        headers: {
          'List-Unsubscribe': `<${settings.publicUrl}/api/newsletter/one-click/${subscriber.token}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      });
      sent += 1;
    } catch (error) {
      release.run(post.id, subscriber.id);
      failed += 1;
      console.error('Newsletter email failed:', { subscriber: subscriber.id, ...mailErrorDetails(null, error) });
    }
  }
  return { sent, failed };
}
