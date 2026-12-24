import express from 'express';
import { AppError } from '../shared/errors.js';
import { adminRoutes } from './routes/admin.js';
import { bookingRoutes } from './routes/bookings.js';
import { contentRoutes } from './routes/content.js';
import { donationRoutes } from './routes/donations.js';
import { newsletterRoutes } from './routes/newsletter.js';
import { reportRoutes } from './routes/reports.js';

/**
 * Builds the API and, when given, mounts the frontend (Vite or the built app).
 * Dependencies are passed in so tests can use an in-memory database and fake
 * mail or payment clients.
 */
export function createApp({ db, frontend, clock = () => new Date(), mailer, stripe = null, settings }) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    // No framing by other sites (clickjacking, e.g. on /admin); no type guessing; no page addresses sent to other sites.
    res.set({
      'X-Frame-Options': 'SAMEORIGIN',
      'Content-Security-Policy': "frame-ancestors 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
    });
    next();
  });
  // Behind a reverse proxy, req.ip must be the visitor, or every visitor shares one set of limits.
  if (settings?.trustProxy != null) app.set('trust proxy', settings.trustProxy);
  // Admin texts may be long (BODY_MAX characters in each language, up to 3 bytes each);
  // the general parser below skips a body that is already parsed.
  app.use('/api/admin', express.json({ limit: '300kb' }));
  // Stripe signs the exact bytes it sends, so the webhook needs the body unparsed.
  app.use('/api/donations/webhook', express.raw({ type: '*/*', limit: '100kb' }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    res.json({ status: 'ok' });
  });

  app.use('/api', contentRoutes(db));
  app.use('/api', bookingRoutes(db, clock, { mailer, settings }));
  app.use('/api', reportRoutes(db, clock, { mailer, settings }));
  app.use('/api', donationRoutes(db, clock, { stripe, settings }));
  app.use('/api', newsletterRoutes(db, clock, { mailer, settings }));
  app.use('/api', adminRoutes(db, clock, { mailer, settings }));

  app.use('/api', () => {
    throw new AppError('business', 'Not found', { status: 404, code: 'not_found' });
  });

  // The frontend goes before the error handler, so its errors get the same safe JSON answer.
  if (frontend) app.use(frontend);
  app.use(errorHandler);
  return app;
}

function errorHandler(err, _req, res, _next) {
  const error = toAppError(err);
  if (error.status >= 500) console.error(err);
  res.status(error.status).json(error);
}

function toAppError(err) {
  if (err instanceof AppError) return err;
  if (err.type === 'entity.parse.failed') {
    return new AppError('validation', 'The request body is not valid JSON', { code: 'invalid_json' });
  }
  if (err.type === 'entity.too.large') {
    return new AppError('validation', 'The request body is too large', { status: 413, code: 'too_large' });
  }
  // Other client errors raised by Express itself, e.g. a URL that cannot be decoded.
  if (err.status >= 400 && err.status < 500) {
    return new AppError('validation', 'Bad request', { status: err.status, code: 'bad_request' });
  }
  return new AppError('transient', 'Something went wrong on our side', {
    status: 500,
    retryable: false,
    code: 'internal',
  });
}
