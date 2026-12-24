import { inspect } from 'node:util';
import Stripe from 'stripe';
import request from 'supertest';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/db.js';
import { stripeFromKey } from '../server/payments.js';

const NOW = new Date('2027-01-04T09:30:00Z');
const settings = { publicUrl: 'http://localhost:5173', coordinatorEmail: 'coordinators@example.org' };

let db;
let created; // parameters of every Checkout Session the app created
let paymentStatus;
let stripeFails;
const fakeStripe = () => ({
  checkout: {
    sessions: {
      async create(params) {
        if (stripeFails) throw Object.assign(new Error('Invalid API Key provided: sk_test_***'), { code: 'api_key_invalid' });
        created.push(params);
        const id = `cs_test_${created.length}`;
        return { id, url: `https://checkout.stripe.com/c/pay/${id}` };
      },
      async retrieve(id) {
        return { id, payment_status: paymentStatus };
      },
    },
  },
});

const appWith = (stripe) => createApp({ db, clock: () => NOW, stripe, settings });
let app;
beforeEach(() => {
  db = openDatabase(':memory:');
  created = [];
  paymentStatus = 'unpaid';
  stripeFails = false;
  app = appWith(fakeStripe());
});

const donate = (body) => request(app).post('/api/donations').send(body);

describe('GET /api/donations/options', () => {
  test('offers 10, 20 and 50 KM, or any whole amount from 5 to 5000', async () => {
    const { body } = await request(app).get('/api/donations/options');
    expect(body).toEqual({ available: true, currency: 'BAM', amounts: [10, 20, 50], min: 5, max: 5000 });
  });

  test('says card donations are off when Stripe is not set up', async () => {
    const { body } = await request(appWith(null)).get('/api/donations/options');
    expect(body.available).toBe(false);
  });
});

describe('POST /api/donations', () => {
  test('creates a Stripe Checkout Session in KM and remembers it as pending', async () => {
    const res = await donate({ amount: 20, lang: 'bs' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ url: 'https://checkout.stripe.com/c/pay/cs_test_1' });

    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      mode: 'payment',
      submit_type: 'donate',
      success_url: 'http://localhost:5173/donate/thanks?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: 'http://localhost:5173/donate?cancelled=1',
      line_items: [{ quantity: 1, price_data: { currency: 'bam', unit_amount: 2000 } }],
    });
    expect(created[0].line_items[0].price_data.product_data.name).toMatch(/Tavan/);
    expect(db.prepare('SELECT stripe_session_id, amount_cents, currency, status FROM donations').get()).toEqual({
      stripe_session_id: 'cs_test_1',
      amount_cents: 2000,
      currency: 'bam',
      status: 'pending',
    });
  });

  test.each([
    ['below the minimum', 4],
    ['above the maximum', 5001],
    ['not a whole number', 12.5],
    ['not a number', '20'],
    ['missing', undefined],
  ])('rejects an amount %s', async (_case, amount) => {
    const res = await donate({ amount });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ category: 'validation', code: 'invalid_amount' });
    expect(created).toHaveLength(0);
  });

  test('says so, instead of pretending, when Stripe is not set up', async () => {
    const res = await request(appWith(null)).post('/api/donations').send({ amount: 20 });
    expect(res.status).toBe(503);
    expect(res.body.error).toMatchObject({ category: 'business', code: 'donations_unavailable', retryable: false });
  });

  test('reports a Stripe failure as retryable and stores nothing', async () => {
    stripeFails = true;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await donate({ amount: 20 });
    expect(res.status).toBe(503);
    expect(res.body.error).toMatchObject({ category: 'transient', code: 'payment_provider_failed', retryable: true });
    expect(db.prepare('SELECT COUNT(*) AS n FROM donations').get().n).toBe(0);
    expect(inspect(log.mock.calls)).not.toContain('sk_test');
    log.mockRestore();
  });

  test('limits how many payment pages one client can open', async () => {
    for (let i = 0; i < 10; i++) expect((await donate({ amount: 10 })).status).toBe(201);
    const res = await donate({ amount: 10 });
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('rate_limited');
  });
});

describe('GET /api/donations/:sessionId', () => {
  test('marks the donation paid once Stripe says it is paid', async () => {
    await donate({ amount: 50 });
    paymentStatus = 'paid';
    const res = await request(app).get('/api/donations/cs_test_1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ donation: { amount: 50, currency: 'BAM', status: 'paid' } });
    expect(db.prepare('SELECT status FROM donations').get().status).toBe('paid');
  });

  test('keeps it pending while Stripe says unpaid', async () => {
    await donate({ amount: 50 });
    const res = await request(app).get('/api/donations/cs_test_1');
    expect(res.body.donation.status).toBe('pending');
    expect(db.prepare('SELECT status FROM donations').get().status).toBe('pending');
  });

  test('does not ask Stripe about sessions this site did not create', async () => {
    const retrieve = vi.fn();
    const stripe = fakeStripe();
    stripe.checkout.sessions.retrieve = retrieve;
    const res = await request(appWith(stripe)).get('/api/donations/cs_test_someone_else');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatchObject({ category: 'business', code: 'unknown_donation' });
    expect(retrieve).not.toHaveBeenCalled();
  });
  test('still shows a paid donation when Stripe has since been switched off', async () => {
    await donate({ amount: 50 });
    paymentStatus = 'paid';
    await request(app).get('/api/donations/cs_test_1');
    const res = await request(appWith(null)).get('/api/donations/cs_test_1');
    expect(res.status).toBe(200);
    expect(res.body.donation.status).toBe('paid');
  });

  test('limits how often one client can make the server ask Stripe', async () => {
    await donate({ amount: 10 });
    for (let i = 0; i < 30; i++) expect((await request(app).get('/api/donations/cs_test_1')).status).toBe(200);
    const res = await request(app).get('/api/donations/cs_test_1');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('rate_limited');
  });
});

describe('stripeFromKey', () => {
  test('uses a test key', () => {
    expect(stripeFromKey('sk_test_123').stripe).toBeTruthy();
  });

  test('turns card donations off without a key, and refuses a live key', () => {
    expect(stripeFromKey(undefined)).toEqual({ stripe: null, reason: expect.stringMatching(/not set/) });
    expect(stripeFromKey('sk_live_123')).toEqual({ stripe: null, reason: expect.stringMatching(/test/) });
  });
});

describe('Stripe webhook', () => {
  const SECRET = 'whsec_test_placeholder';
  // The real signing code from the stripe package; it makes no network requests.
  const { webhooks } = new Stripe('sk_test_placeholder');
  const hookApp = (secret = SECRET) =>
    createApp({ db, clock: () => NOW, stripe: { ...fakeStripe(), webhooks }, settings: { ...settings, stripeWebhookSecret: secret } });

  const status = () => db.prepare("SELECT status FROM donations WHERE stripe_session_id = 'cs_test_1'").get().status;
  const event = (type, paymentStatus = 'paid') =>
    JSON.stringify({ id: 'evt_test_1', type, data: { object: { id: 'cs_test_1', payment_status: paymentStatus } } });
  const deliver = (target, payload, signature = webhooks.generateTestHeaderString({ payload, secret: SECRET })) =>
    request(target).post('/api/donations/webhook').set('Content-Type', 'application/json').set('Stripe-Signature', signature).send(payload);

  let hooked;
  beforeEach(async () => {
    hooked = hookApp();
    await request(hooked).post('/api/donations').send({ amount: 20, lang: 'bs' });
  });

  test.each(['checkout.session.completed', 'checkout.session.async_payment_succeeded'])(
    'records the donation as paid on %s, even if the donor never comes back',
    async (type) => {
      const res = await deliver(hooked, event(type));
      expect(res.status).toBe(200);
      expect(status()).toBe('paid');
    },
  );

  test('leaves a finished checkout pending while the payment is still on its way', async () => {
    await deliver(hooked, event('checkout.session.completed', 'unpaid'));
    expect(status()).toBe('pending');
  });

  test('answers other events without changing anything', async () => {
    expect((await deliver(hooked, event('payment_intent.created'))).status).toBe(200);
    expect(status()).toBe('pending');
  });

  test.each([
    ['a wrong signature', webhooks.generateTestHeaderString({ payload: '{}', secret: 'whsec_someone_else' })],
    ['no signature', ''],
  ])('refuses an event with %s', async (_case, signature) => {
    const res = await deliver(hooked, event('checkout.session.completed'), signature);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ category: 'validation', code: 'invalid_signature' });
    expect(status()).toBe('pending');
  });

  test('is off without a webhook secret', async () => {
    const res = await deliver(hookApp(null), event('checkout.session.completed'));
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('webhook_unavailable');
    expect(status()).toBe('pending');
  });
});
