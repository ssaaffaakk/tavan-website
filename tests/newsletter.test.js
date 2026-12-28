import { inspect } from 'node:util';
import request from 'supertest';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/db.js';
import { notifySubscribers } from '../server/routes/newsletter.js';

const settings = { publicUrl: 'http://localhost:5173', coordinatorEmail: 'coordinators@example.org' };

let db;
let app;
let now;
let sent; // emails the app sent, in order
let mailFails; // true, or a function that picks which messages fail
const mailer = {
  async send(message) {
    if (mailFails === true || (typeof mailFails === 'function' && mailFails(message))) {
      throw Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNECTION' });
    }
    sent.push(message);
    return { delivery: 'outbox' };
  },
};

beforeEach(() => {
  db = openDatabase(':memory:');
  now = new Date('2027-01-04T09:30:00Z');
  sent = [];
  mailFails = false;
  app = createApp({ db, clock: () => now, mailer, settings });
});

const signUp = (email, lang = 'bs') => request(app).post('/api/newsletter').send({ email, lang });
const confirm = (token) => request(app).post('/api/newsletter/confirm').send({ token });
const unsubscribe = (token) => request(app).post('/api/newsletter/unsubscribe').send({ token });
const linkToken = (message, path) => message.text.match(new RegExp(`${settings.publicUrl}/newsletter/${path}/(\\S+)`))?.[1];
const subscribers = () => db.prepare('SELECT email, lang FROM subscribers ORDER BY id').all();

describe('signing up', () => {
  test('emails a confirmation link and subscribes nobody yet', async () => {
    const res = await signUp('amra@example.org', 'en');
    expect(res.status).toBe(202);
    expect(res.body).toEqual({ delivery: 'outbox' });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: 'amra@example.org', subject: expect.stringMatching(/confirm/i) });
    expect(linkToken(sent[0], 'confirm')).toBeTruthy();
    expect(subscribers()).toEqual([]);
  });

  test('subscribes the address once the link is used, in the language chosen', async () => {
    await signUp('amra@example.org', 'en');
    const res = await confirm(linkToken(sent[0], 'confirm'));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ subscribed: true });
    expect(subscribers()).toEqual([{ email: 'amra@example.org', lang: 'en' }]);
    expect((await confirm(linkToken(sent[0], 'confirm'))).body.error.code).toBe('invalid_token');
  });

  test('refuses a confirmation link after two days', async () => {
    await signUp('amra@example.org');
    now = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const res = await confirm(linkToken(sent[0], 'confirm'));
    expect(res.status).toBe(404);
    expect(subscribers()).toEqual([]);
  });

  test('a second signup sends a fresh link and retires the old one', async () => {
    await signUp('amra@example.org');
    await signUp('amra@example.org');
    expect((await confirm(linkToken(sent[0], 'confirm'))).status).toBe(404);
    expect((await confirm(linkToken(sent[1], 'confirm'))).status).toBe(200);
  });

  test('answers the same for an address that is already subscribed, and tells only its owner', async () => {
    await signUp('amra@example.org');
    await confirm(linkToken(sent[0], 'confirm'));
    const fresh = await signUp('someone.new@example.org');
    const again = await signUp('AMRA@example.org');
    expect(again.status).toBe(fresh.status);
    expect(again.body).toEqual(fresh.body);
    const notice = sent.at(-1);
    expect(notice.to).toBe('AMRA@example.org');
    expect(notice.text).toMatch(/već ste prijavljeni/i);
    expect(linkToken(notice, 'unsubscribe')).toBeTruthy();
    expect(subscribers()).toHaveLength(1);
  });

  test.each([['not-an-email'], ['a@b'], ['x@example.org, y@example.org'], [''], [undefined]])(
    'rejects %j as an email address',
    async (email) => {
      const res = await signUp(email);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatchObject({ category: 'validation', code: 'invalid_email' });
      expect(sent).toHaveLength(0);
    },
  );

  test('says so when the email cannot be sent, and keeps nothing', async () => {
    mailFails = true;
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await signUp('amra@example.org');
    expect(res.status).toBe(503);
    expect(res.body.error).toMatchObject({ code: 'mail_failed', retryable: true });
    expect(db.prepare('SELECT COUNT(*) AS n FROM newsletter_signups').get().n).toBe(0);
    expect(inspect(log.mock.calls)).not.toContain('amra@example.org');
    log.mockRestore();
  });

  test('sends one address at most three emails a day', async () => {
    for (let i = 0; i < 3; i++) expect((await signUp('amra@example.org')).status).toBe(202);
    expect((await signUp('Amra@example.org')).status).toBe(429);
    expect(sent).toHaveLength(3);
  });

  test('keeps the three-a-day count in the database, so a restart does not reset it', async () => {
    for (let i = 0; i < 3; i++) expect((await signUp('amra@example.org')).status).toBe(202);
    app = createApp({ db, clock: () => now, mailer, settings });
    expect((await signUp('amra@example.org')).status).toBe(429);
    now = new Date(now.getTime() + 24 * 60 * 60 * 1000 + 1);
    expect((await signUp('amra@example.org')).status).toBe(202);
  });

  test('limits signups from one client to ten an hour', async () => {
    for (let i = 0; i < 10; i++) expect((await signUp(`person${i}@example.org`)).status).toBe(202);
    const res = await signUp('person10@example.org');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('rate_limited');
  });
});

describe('unsubscribing', () => {
  test('removes the subscriber with the link from their email; the link then stops working', async () => {
    await signUp('amra@example.org');
    await confirm(linkToken(sent[0], 'confirm'));
    await signUp('amra@example.org'); // the "already subscribed" notice carries the link
    const token = linkToken(sent.at(-1), 'unsubscribe');
    expect((await unsubscribe(token)).body).toEqual({ unsubscribed: true });
    expect(subscribers()).toEqual([]);
    expect((await unsubscribe(token)).status).toBe(404);
  });
});

describe('notifySubscribers', () => {
  const post = {
    kind: 'text',
    slug: 'tavan-na-tavanu',
    title_bs: 'Tavan na tavanu',
    title_en: 'Tavan in the attic',
    excerpt_bs: 'Kratak opis.',
    excerpt_en: 'A short description.',
  };

  // Deliveries are recorded per post, so the post must be a saved row with an id.
  beforeEach(() => {
    post.id = db
      .prepare(
        `INSERT INTO posts (kind, slug, category, title_bs, title_en, excerpt_bs, excerpt_en, body_bs, body_en, published_at)
         VALUES (?, ?, 'essay', ?, ?, ?, ?, '', '', '2027-01-03')`,
      )
      .run(post.kind, post.slug, post.title_bs, post.title_en, post.excerpt_bs, post.excerpt_en).lastInsertRowid;
  });

  async function subscribe(email, lang) {
    await signUp(email, lang);
    await confirm(linkToken(sent.at(-1), 'confirm'));
  }

  test('emails every subscriber in their language, with the post and their own unsubscribe link', async () => {
    await subscribe('amra@example.org', 'bs');
    await subscribe('ben@example.org', 'en');
    sent = [];
    const result = await notifySubscribers({ db, mailer, settings, post });
    expect(result).toEqual({ sent: 2, failed: 0 });
    const [bs, en] = sent;
    expect(bs).toMatchObject({ to: 'amra@example.org', subject: 'Tavan na tavanu' });
    expect(bs.text).toContain('Kratak opis.');
    expect(bs.text).toContain(`${settings.publicUrl}/texts/tavan-na-tavanu`);
    expect(en).toMatchObject({ to: 'ben@example.org', subject: 'Tavan in the attic' });
    expect(linkToken(bs, 'unsubscribe')).not.toBe(linkToken(en, 'unsubscribe'));
    expect((await unsubscribe(linkToken(en, 'unsubscribe'))).status).toBe(200);
    expect(subscribers()).toEqual([{ email: 'amra@example.org', lang: 'bs' }]);
  });

  test('gives every newsletter one-click unsubscribe headers for mail programs', async () => {
    await subscribe('amra@example.org', 'bs');
    sent = [];
    await notifySubscribers({ db, mailer, settings, post });
    const token = linkToken(sent[0], 'unsubscribe');
    expect(sent[0].headers).toEqual({
      'List-Unsubscribe': `<${settings.publicUrl}/api/newsletter/one-click/${token}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    });
  });

  test('unsubscribes with the one POST a mail program sends; the address then stops working', async () => {
    await subscribe('amra@example.org', 'bs');
    sent = [];
    await notifySubscribers({ db, mailer, settings, post });
    const path = `/api/newsletter/one-click/${linkToken(sent[0], 'unsubscribe')}`;
    const res = await request(app).post(path).type('form').send('List-Unsubscribe=One-Click');
    expect(res.status).toBe(200);
    expect(subscribers()).toEqual([]);
    expect((await request(app).post(path).type('form').send('List-Unsubscribe=One-Click')).status).toBe(404);
  });

  test('does not unsubscribe when the address is only opened, as link scanners do', async () => {
    await subscribe('amra@example.org', 'bs');
    sent = [];
    await notifySubscribers({ db, mailer, settings, post });
    await request(app).get(`/api/newsletter/one-click/${linkToken(sent[0], 'unsubscribe')}`);
    expect(subscribers()).toEqual([{ email: 'amra@example.org', lang: 'bs' }]);
  });

  test('keeps going when one email fails, and logs no address', async () => {
    await subscribe('amra@example.org', 'bs');
    await subscribe('ben@example.org', 'en');
    mailFails = (message) => message.to === 'amra@example.org';
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = await notifySubscribers({ db, mailer, settings, post: { ...post, kind: 'news' } });
    expect(result).toEqual({ sent: 1, failed: 1 });
    expect(sent.at(-1).text).toContain(`${settings.publicUrl}/news/tavan-na-tavanu`);
    expect(inspect(log.mock.calls)).not.toContain('amra@example.org');
    log.mockRestore();
  });

  test('sent again, reaches only those it missed: failed emails and new subscribers', async () => {
    await subscribe('amra@example.org', 'bs');
    await subscribe('ben@example.org', 'en');
    mailFails = (message) => message.to === 'amra@example.org';
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await notifySubscribers({ db, mailer, settings, post });
    log.mockRestore();
    mailFails = false;
    await subscribe('cara@example.org', 'en');
    sent = [];
    expect(await notifySubscribers({ db, mailer, settings, post })).toEqual({ sent: 2, failed: 0 });
    expect(sent.map((message) => message.to)).toEqual(['amra@example.org', 'cara@example.org']);
  });

  test('skips, without failing, someone who unsubscribes while the post is being sent', async () => {
    await subscribe('amra@example.org', 'bs');
    await subscribe('ben@example.org', 'en');
    await subscribe('cara@example.org', 'en');
    sent = [];
    // While Amra's email goes out, Ben unsubscribes.
    mailFails = (message) => {
      if (message.to === 'amra@example.org') db.prepare("DELETE FROM subscribers WHERE email = 'ben@example.org'").run();
      return false;
    };
    expect(await notifySubscribers({ db, mailer, settings, post })).toEqual({ sent: 2, failed: 0 });
    expect(sent.map((message) => message.to)).toEqual(['amra@example.org', 'cara@example.org']);
  });
});
