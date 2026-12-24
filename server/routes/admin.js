import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import express from 'express';
import { AppError, validationError } from '../../shared/errors.js';
import { HOUR_MS, clientKey, recentEvents } from '../lib/limits.js';
import { sarajevoNow } from '../lib/slots.js';
import { languageOf } from './content.js';
import { notifySubscribers } from './newsletter.js';

const COOKIE = 'tavan_admin';
const SESSION_MS = 8 * HOUR_MS;
const FAILED_LOGINS_PER_HOUR = 10; // per client
const MIN_PASSWORD_LENGTH = 12;
const EXAMPLE_PASSWORD = 'change-me-to-a-long-password'; // the placeholder in .env.example
/** Characters per language in a post or project text. */
export const BODY_MAX = 40000;

/** The admin password from the environment, or null with the reason the admin page is off. */
export function adminPasswordFrom(value) {
  if (!value) return { password: null, reason: 'ADMIN_PASSWORD is not set: the admin page is off.' };
  if (value === EXAMPLE_PASSWORD) {
    return { password: null, reason: 'ADMIN_PASSWORD is still the example from .env.example: the admin page is off.' };
  }
  if (value.length < MIN_PASSWORD_LENGTH) {
    return { password: null, reason: `ADMIN_PASSWORD is shorter than ${MIN_PASSWORD_LENGTH} characters: the admin page is off.` };
  }
  return { password: value, reason: null };
}

/** Compares in constant time; hashing first gives both sides the same length. */
const sha256 = (text) => createHash('sha256').update(text).digest();
const samePassword = (given, expected) => timingSafeEqual(sha256(given), sha256(expected));

const notSignedIn = () => new AppError('permission', 'Please sign in.', { status: 401, code: 'not_signed_in' });
const notFound = () => new AppError('business', 'Not found', { status: 404, code: 'not_found' });

function sessionToken(req) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === COOKIE) return value.join('=');
  }
  return null;
}

// ---- Validation of what the admin form sends -------------------------------------------------

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CATEGORIES = { text: ['prose', 'poetry', 'essay'], news: ['news', 'event'] };
// `rule` and `extra` let the admin page word the error in either language; `text` is the English fallback.
const invalid = (field, rule, text, extra = {}) =>
  validationError(`${field}: ${text}`, 'invalid_field', { field, rule, ...extra });

function requiredText(body, field, max) {
  const value = typeof body[field] === 'string' ? body[field].trim() : '';
  if (!value || value.length > max) throw invalid(field, 'required', `required, at most ${max} characters`, { max });
  return value;
}

function optionalText(body, field, max) {
  if (body[field] === null || body[field] === undefined || body[field] === '') return null;
  if (typeof body[field] !== 'string' || body[field].trim().length > max) throw invalid(field, 'max_length', `at most ${max} characters`, { max });
  return body[field].trim() || null;
}

/** An image is a path on this site or an https address; nothing else ends up in an src. */
function optionalImage(body) {
  const value = optionalText(body, 'image_url', 500);
  if (value && !/^\/(?!\/)\S*$/.test(value) && !/^https:\/\/\S+$/.test(value)) {
    throw invalid('image_url', 'image', 'a path starting with / or an https:// address');
  }
  return value;
}

function oneOf(body, field, allowed) {
  if (!allowed.includes(body[field])) throw invalid(field, 'one_of', `one of ${allowed.join(', ')}`, { allowed });
  return body[field];
}

function slugOf(body) {
  const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
  if (!SLUG.test(slug) || slug.length > 100) throw invalid('slug', 'slug', 'lowercase letters, digits and single hyphens');
  return slug;
}

function dateOf(body, field) {
  const value = body[field];
  const parsed = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00:00Z`);
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw invalid(field, 'date', 'a date as YYYY-MM-DD');
  }
  return value;
}

function readPost(body = {}) {
  const kind = oneOf(body, 'kind', Object.keys(CATEGORIES));
  return {
    kind,
    category: oneOf(body, 'category', CATEGORIES[kind]),
    slug: slugOf(body),
    author: optionalText(body, 'author', 120),
    image_url: optionalImage(body),
    title_bs: requiredText(body, 'title_bs', 200),
    title_en: requiredText(body, 'title_en', 200),
    excerpt_bs: requiredText(body, 'excerpt_bs', 500),
    excerpt_en: requiredText(body, 'excerpt_en', 500),
    body_bs: requiredText(body, 'body_bs', BODY_MAX),
    body_en: requiredText(body, 'body_en', BODY_MAX),
    featured: body.featured === true ? 1 : 0,
    published_at: dateOf(body, 'published_at'),
  };
}

function readProject(body = {}) {
  const order = body.sort_order ?? 0;
  if (!Number.isInteger(order) || order < 0 || order > 9999) throw invalid('sort_order', 'whole_number', 'a whole number from 0 to 9999');
  return {
    slug: slugOf(body),
    status: oneOf(body, 'status', ['ongoing', 'completed']),
    funder: optionalText(body, 'funder', 200),
    years: optionalText(body, 'years', 40),
    image_url: optionalImage(body),
    title_bs: requiredText(body, 'title_bs', 200),
    title_en: requiredText(body, 'title_en', 200),
    summary_bs: requiredText(body, 'summary_bs', 500),
    summary_en: requiredText(body, 'summary_en', 500),
    body_bs: requiredText(body, 'body_bs', BODY_MAX),
    body_en: requiredText(body, 'body_en', BODY_MAX),
    sort_order: order,
  };
}

// ---- Routes ----------------------------------------------------------------------------------

export function adminRoutes(db, clock, { mailer, settings }) {
  const router = express.Router();
  const sessions = new Map(); // token -> expiry time; a restart signs everyone out
  const failedLogins = recentEvents(HOUR_MS);
  const sending = new Set(); // post ids being sent to subscribers right now
  // Secure on https, so the browser never sends the cookie over plain http.
  const cookie = (value, maxAge) =>
    `${COOKIE}=${value}; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=${maxAge}` +
    (settings?.publicUrl?.startsWith('https://') ? '; Secure' : '');

  router.post('/admin/login', (req, res) => {
    if (!settings?.adminPassword) {
      throw new AppError('business', 'The admin page is not set up on this site.', { status: 503, code: 'admin_unavailable' });
    }
    const now = clock().getTime();
    const client = clientKey(req.ip);
    if (failedLogins.count(client, now) >= FAILED_LOGINS_PER_HOUR) {
      throw new AppError('transient', 'Too many attempts. Please try again later.', { status: 429, code: 'rate_limited' });
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!samePassword(password, settings.adminPassword)) {
      failedLogins.add(client, now);
      throw new AppError('permission', 'Wrong password.', { status: 401, code: 'wrong_password' });
    }
    const token = randomBytes(32).toString('base64url');
    sessions.set(token, now + SESSION_MS);
    res.setHeader('Set-Cookie', cookie(token, SESSION_MS / 1000));
    res.json({ signedIn: true });
  });

  router.post('/admin/logout', (req, res) => {
    sessions.delete(sessionToken(req));
    res.setHeader('Set-Cookie', cookie('', 0));
    res.status(204).end();
  });

  // Everything below needs a session, including paths that do not exist.
  router.use('/admin', (req, _res, next) => {
    const token = sessionToken(req);
    const expires = token && sessions.get(token);
    if (!expires || expires <= clock().getTime()) {
      if (token) sessions.delete(token);
      throw notSignedIn();
    }
    next();
  });

  router.get('/admin/session', (_req, res) => res.json({ signedIn: true }));

  /** List, create, edit and delete for one table; `read` validates the form and names the columns. */
  function crud(table, read, name) {
    const slugTaken = (error) => error?.errcode === 2067 && error.message.includes(`${table}.slug`);
    const save = (run) => {
      try {
        return run();
      } catch (error) {
        if (slugTaken(error)) throw new AppError('business', 'This slug is already used.', { code: 'slug_taken' });
        throw error;
      }
    };
    // SQLite stores featured as 1 or 0; send it as the true/false that `read` accepts back.
    const shown = (row) => ('featured' in row ? { ...row, featured: row.featured === 1 } : row);
    const one = (id) => shown(db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id));

    router.get(`/admin/${table}`, (_req, res) => {
      res.json({ [table]: db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all().map(shown) });
    });

    router.post(`/admin/${table}`, (req, res) => {
      const row = read(req.body);
      const columns = Object.keys(row);
      const { lastInsertRowid } = save(() =>
        db
          .prepare(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
          .run(...columns.map((column) => row[column])),
      );
      res.status(201).json({ [name]: one(lastInsertRowid) });
    });

    router.put(`/admin/${table}/:id`, (req, res) => {
      const row = read(req.body);
      const columns = Object.keys(row);
      const { changes } = save(() =>
        db
          .prepare(`UPDATE ${table} SET ${columns.map((column) => `${column} = ?`).join(', ')} WHERE id = ?`)
          .run(...columns.map((column) => row[column]), req.params.id),
      );
      if (!changes) throw notFound();
      res.json({ [name]: one(req.params.id) });
    });

    router.delete(`/admin/${table}/:id`, (req, res) => {
      if (!db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id).changes) throw notFound();
      res.status(204).end();
    });
  }

  crud('posts', readPost, 'post');
  crud('projects', readProject, 'project');

  router.post('/admin/posts/:id/notify', async (req, res) => {
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
    if (!post) throw notFound();
    if (sending.has(post.id)) {
      throw new AppError('business', 'This post is being sent right now.', { code: 'already_sending' });
    }
    sending.add(post.id);
    try {
      res.json(await notifySubscribers({ db, mailer, settings, post }));
    } finally {
      sending.delete(post.id);
    }
  });

  router.get('/admin/bookings', (req, res) => {
    const groupName = db.prepare(`SELECT name_${languageOf(req)} AS name FROM support_groups WHERE slug = ?`);
    const bookings = db
      .prepare(
        `SELECT b.reference, b.starts_at AS startsAt, t.name AS coordinator, b.name, b.email, b.lang,
                b.interests, b.message
         FROM bookings b JOIN team_members t ON t.id = b.coordinator_id
         WHERE b.status = 'confirmed' AND b.hold_until IS NULL AND b.starts_at >= ?
         ORDER BY b.starts_at`,
      )
      .all(sarajevoNow(clock()).today)
      .map(({ interests, ...booking }) => ({
        ...booking,
        groups: JSON.parse(interests).map((slug) => groupName.get(slug)?.name ?? slug),
      }));
    res.json({ bookings });
  });

  // Like the email the coordinators got: the meeting time links a report to a meeting, nothing more.
  router.get('/admin/reports', (_req, res) => {
    const reports = db
      .prepare(
        `SELECT r.id, r.created_at AS sharedAt, b.starts_at AS startsAt, t.name AS coordinator, r.results
         FROM shared_reports r JOIN bookings b ON b.id = r.booking_id JOIN team_members t ON t.id = b.coordinator_id
         ORDER BY b.starts_at DESC`,
      )
      .all()
      .map((report) => ({ ...report, results: JSON.parse(report.results) }));
    res.json({ reports });
  });

  // Unknown admin paths, after the session check: a signed-in admin gets a plain 404.
  router.use('/admin', () => {
    throw notFound();
  });

  return router;
}
