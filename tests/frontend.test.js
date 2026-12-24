import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/db.js';
import { staticFrontend, viteFrontend } from '../server/frontend.js';

function tempSite() {
  const root = mkdtempSync(join(tmpdir(), 'tavan-frontend-'));
  writeFileSync(join(root, 'index.html'), '<!doctype html><title>Tavan</title><div id="root"></div>');
  mkdirSync(join(root, 'data'));
  writeFileSync(join(root, 'data', 'tavan.db'), 'SQLite format 3');
  mkdirSync(join(root, 'outbox'));
  writeFileSync(join(root, 'outbox', 'report.txt'), 'shared report');
  return root;
}

describe('production frontend', () => {
  const app = createApp({ db: openDatabase(':memory:'), frontend: staticFrontend(tempSite()) });

  test('serves index.html for page routes', async () => {
    const res = await request(app).get('/about');
    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>Tavan</title>');
  });

  test('answers a malformed URL with a JSON error and no stack trace', async () => {
    const res = await request(app).get('/%');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ category: 'validation', code: 'bad_request' });
    expect(res.text).not.toMatch(/URIError|node_modules|at /);
  });
});

describe('development frontend (Vite)', () => {
  const root = tempSite();
  const vitePromise = viteFrontend({ root, configFile: false });
  afterAll(async () => (await vitePromise).close());

  async function devApp() {
    const vite = await vitePromise;
    return createApp({ db: openDatabase(':memory:'), frontend: vite.middlewares });
  }

  test('serves the page', async () => {
    const res = await request(await devApp()).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>Tavan</title>');
  });

  test.each(['/data/tavan.db', '/outbox/report.txt'])('refuses to serve %s', async (path) => {
    const res = await request(await devApp()).get(path);
    expect(res.status).not.toBe(200);
    expect(res.text).not.toContain('SQLite format 3');
    expect(res.text).not.toContain('shared report');
  });
});
