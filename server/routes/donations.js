import express from 'express';
import { AppError, validationError } from '../../shared/errors.js';
import { HOUR_MS, clientKey, recentEvents } from '../lib/limits.js';

// Card donations through Stripe Checkout, in convertible marks (BAM, two decimals: 10 KM = 1000).
const AMOUNTS = [10, 20, 50];
const MIN = 5;
const MAX = 5000;
const SESSIONS_PER_HOUR = 10; // per client
const LOOKUPS_PER_HOUR = 30; // per client; each one is a request to Stripe

// Stripe events that mean a Checkout Session's money has arrived (when payment_status is 'paid').
const PAID_EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'];

const PRODUCT_NAME = { bs: 'Donacija Udruženju Tavan', en: 'Donation to Udruženje Tavan' };

export function donationRoutes(db, clock, { stripe, settings }) {
  const router = express.Router();
  const sessions = recentEvents(HOUR_MS);
  const lookups = recentEvents(HOUR_MS);

  const tooMany = () =>
    new AppError('transient', 'Too many attempts. Please try again later.', { status: 429, code: 'rate_limited' });

  const unavailable = () =>
    new AppError('business', 'Card donations are not set up on this site.', { status: 503, code: 'donations_unavailable' });

  const webhookUnavailable = () =>
    new AppError('business', 'The Stripe webhook is not set up on this site.', { status: 503, code: 'webhook_unavailable' });

  const providerFailed = (error) => {
    // Stripe's messages can quote the key; log only the error code.
    console.error('Stripe request failed:', { code: error.code, type: error.type });
    return new AppError('transient', 'The payment page could not be opened. Please try again.', {
      code: 'payment_provider_failed',
    });
  };

  router.get('/donations/options', (_req, res) => {
    res.json({ available: Boolean(stripe), currency: 'BAM', amounts: AMOUNTS, min: MIN, max: MAX });
  });

  router.post('/donations', async (req, res) => {
    if (!stripe) throw unavailable();
    const amount = req.body?.amount;
    if (!Number.isInteger(amount) || amount < MIN || amount > MAX) {
      throw validationError(`Choose a whole amount from ${MIN} to ${MAX} KM`, 'invalid_amount');
    }
    const now = clock().getTime();
    const client = clientKey(req.ip);
    if (sessions.count(client, now) >= SESSIONS_PER_HOUR) throw tooMany();
    sessions.add(client, now);

    const lang = req.body?.lang === 'en' ? 'en' : 'bs';
    let session;
    try {
      session = await stripe.checkout.sessions.create({
        mode: 'payment',
        submit_type: 'donate',
        line_items: [
          { quantity: 1, price_data: { currency: 'bam', unit_amount: amount * 100, product_data: { name: PRODUCT_NAME[lang] } } },
        ],
        // Stripe puts the session id in place of {CHECKOUT_SESSION_ID} when it sends the donor back.
        success_url: `${settings.publicUrl}/donate/thanks?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${settings.publicUrl}/donate?cancelled=1`,
      });
    } catch (error) {
      throw providerFailed(error);
    }

    db.prepare(
      "INSERT INTO donations (stripe_session_id, amount_cents, currency, status, created_at) VALUES (?, ?, 'bam', 'pending', ?)",
    ).run(session.id, amount * 100, new Date(now).toISOString());
    res.status(201).json({ url: session.url });
  });

  // The thank-you page asks here. Stripe decides whether it is paid; only sessions this site
  // created are looked up, so the endpoint cannot be used to query other Stripe sessions.
  router.get('/donations/:sessionId', async (req, res) => {
    const donation = db
      .prepare('SELECT id, amount_cents, status FROM donations WHERE stripe_session_id = ?')
      .get(req.params.sessionId);
    if (!donation) throw new AppError('business', 'No such donation.', { status: 404, code: 'unknown_donation' });

    let status = donation.status;
    if (status !== 'paid') {
      if (!stripe) throw unavailable();
      const now = clock().getTime();
      const client = clientKey(req.ip);
      if (lookups.count(client, now) >= LOOKUPS_PER_HOUR) throw tooMany();
      lookups.add(client, now);
      let session;
      try {
        session = await stripe.checkout.sessions.retrieve(req.params.sessionId);
      } catch (error) {
        throw providerFailed(error);
      }
      if (session.payment_status === 'paid') {
        db.prepare("UPDATE donations SET status = 'paid' WHERE id = ?").run(donation.id);
        status = 'paid';
      }
    }
    res.json({ donation: { amount: donation.amount_cents / 100, currency: 'BAM', status } });
  });

  // Stripe calls this when a Checkout Session finishes, so a donation is recorded as paid
  // even when the donor closes the tab before coming back to /donate/thanks.
  router.post('/donations/webhook', (req, res) => {
    if (!stripe || !settings?.stripeWebhookSecret) throw webhookUnavailable();
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, req.get('stripe-signature') ?? '', settings.stripeWebhookSecret);
    } catch (error) {
      if (error.type !== 'StripeSignatureVerificationError') throw error;
      throw validationError('The Stripe signature is missing or does not match.', 'invalid_signature');
    }
    const session = event.data.object;
    if (PAID_EVENTS.includes(event.type) && session.payment_status === 'paid') {
      db.prepare("UPDATE donations SET status = 'paid' WHERE stripe_session_id = ?").run(session.id);
    }
    res.json({ received: true });
  });

  return router;
}
