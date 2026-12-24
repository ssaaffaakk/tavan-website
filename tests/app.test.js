import { describe, expect, test } from 'vitest';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/db.js';

const app = createApp({ db: openDatabase(':memory:') });

describe('API shell', () => {
  test('refuses request bodies over 100 kB outside the admin API', async () => {
    const res = await request(app).post('/api/newsletter').send({ email: 'x'.repeat(150 * 1024) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('too_large');
  });

  test('reports health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('answers unknown API routes with a not_found error', async () => {
    const res = await request(app).get('/api/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { category: 'business', code: 'not_found', message: 'Not found', retryable: false },
    });
  });

  test('answers malformed JSON with a validation error', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ category: 'validation', code: 'invalid_json', retryable: false });
  });
});

describe('security headers', () => {
  const pages = createApp({
    db: openDatabase(':memory:'),
    frontend: (_req, res) => res.type('html').send('<!doctype html><title>Tavan</title>'),
  });

  test.each([
    ['an API answer', app, '/api/health'],
    ['an error', app, '/api/nothing-here'],
    ['a page', pages, '/admin'],
  ])('are sent with %s', async (_what, server, path) => {
    const res = await request(server).get(path);
    expect(res.headers).toMatchObject({
      'x-frame-options': 'SAMEORIGIN',
      'content-security-policy': "frame-ancestors 'self'",
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'same-origin',
    });
  });
});
