import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/db.js';
import { BODY_MAX, adminPasswordFrom } from '../server/routes/admin.js';
import { trustProxyFrom } from '../server/env.js';
import { seedDatabase } from '../server/seed.js';

const PASSWORD = 'a-long-test-password-for-tavan';
const settings = { publicUrl: 'http://localhost:5173', coordinatorEmail: 'coordinators@example.org', adminPassword: PASSWORD };

let db;
let app;
let now;
let sent;
const mailer = {
  async send(message) {
    sent.push(message);
    return { delivery: 'outbox' };
  },
};

beforeEach(() => {
  db = openDatabase(':memory:');
  seedDatabase(db);
  now = new Date('2027-01-04T09:30:00Z');
  sent = [];
  app = createApp({ db, clock: () => now, mailer, settings });
});

/** Signs in and returns the session cookie. */
async function signIn(target = app) {
  const res = await request(target).post('/api/admin/login').send({ password: PASSWORD });
  expect(res.status).toBe(200);
  return res.headers['set-cookie'][0].split(';')[0];
}

const validPost = {
  kind: 'text',
  category: 'essay',
  slug: 'o-tavanu',
  author: 'Lejla H.',
  image_url: null,
  title_bs: 'O Tavanu',
  title_en: 'About Tavan',
  excerpt_bs: 'Kratko.',
  excerpt_en: 'Short.',
  body_bs: 'Prvi pasus.\n\nDrugi pasus.',
  body_en: 'First paragraph.\n\nSecond paragraph.',
  featured: false,
  published_at: '2027-01-03',
};

const validProject = {
  slug: 'novi-projekat',
  status: 'ongoing',
  funder: 'Fondacija',
  years: '2027',
  image_url: null,
  title_bs: 'Novi projekat',
  title_en: 'New project',
  summary_bs: 'Sažetak.',
  summary_en: 'Summary.',
  body_bs: 'Tekst.',
  body_en: 'Text.',
  sort_order: 5,
};

describe('without a session', () => {
  test.each([
    ['get', '/api/admin/posts'],
    ['post', '/api/admin/posts'],
    ['put', '/api/admin/posts/1'],
    ['delete', '/api/admin/posts/1'],
    ['post', '/api/admin/posts/1/notify'],
    ['get', '/api/admin/projects'],
    ['post', '/api/admin/projects'],
    ['put', '/api/admin/projects/1'],
    ['delete', '/api/admin/projects/1'],
    ['get', '/api/admin/bookings'],
    ['get', '/api/admin/reports'],
    ['get', '/api/admin/session'],
    ['get', '/api/admin/anything-else'],
  ])('%s %s answers 401 and changes nothing', async (method, path) => {
    const before = db.prepare('SELECT COUNT(*) AS n FROM posts').get().n;
    for (const cookie of [undefined, 'tavan_admin=made-up-token']) {
      const req = request(app)[method](path).send(validPost);
      const res = await (cookie ? req.set('Cookie', cookie) : req);
      expect(res.status).toBe(401);
      expect(res.body.error).toMatchObject({ category: 'permission', code: 'not_signed_in' });
    }
    expect(db.prepare('SELECT COUNT(*) AS n FROM posts').get().n).toBe(before);
    expect(sent).toHaveLength(0);
  });
});

describe('signing in', () => {
  test('sets an HttpOnly, SameSite=Strict cookie that only the admin API receives', async () => {
    const res = await request(app).post('/api/admin/login').send({ password: PASSWORD });
    expect(res.status).toBe(200);
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/^tavan_admin=[\w-]{32,};/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Path=\/api\/admin/);
    expect(cookie).not.toMatch(/Secure/); // http://localhost
  });

  test('marks the cookie Secure when the site runs on https', async () => {
    const https = createApp({ db, clock: () => now, mailer, settings: { ...settings, publicUrl: 'https://tavan.example' } });
    const res = await request(https).post('/api/admin/login').send({ password: PASSWORD });
    expect(res.headers['set-cookie'][0]).toMatch(/Secure/);
  });

  test('refuses a wrong password', async () => {
    const res = await request(app).post('/api/admin/login').send({ password: 'wrong' });
    expect(res.status).toBe(401);
    expect(res.body.error).toMatchObject({ category: 'permission', code: 'wrong_password' });
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  test('stops trying after ten wrong passwords in an hour, even with the right one', async () => {
    for (let i = 0; i < 10; i++) await request(app).post('/api/admin/login').send({ password: `wrong-${i}` });
    const res = await request(app).post('/api/admin/login').send({ password: PASSWORD });
    expect(res.status).toBe(429);
    now = new Date(now.getTime() + 61 * 60 * 1000);
    expect((await request(app).post('/api/admin/login').send({ password: PASSWORD })).status).toBe(200);
  });

  test('the session works until sign-out', async () => {
    const cookie = await signIn();
    expect((await request(app).get('/api/admin/session').set('Cookie', cookie)).status).toBe(200);
    expect((await request(app).post('/api/admin/logout').set('Cookie', cookie)).status).toBe(204);
    expect((await request(app).get('/api/admin/session').set('Cookie', cookie)).status).toBe(401);
  });

  test('the session ends after eight hours', async () => {
    const cookie = await signIn();
    now = new Date(now.getTime() + 8 * 60 * 60 * 1000);
    expect((await request(app).get('/api/admin/session').set('Cookie', cookie)).status).toBe(401);
  });

  test('the admin page is off when no usable password is set', async () => {
    const off = createApp({ db, clock: () => now, mailer, settings: { ...settings, adminPassword: null } });
    const res = await request(off).post('/api/admin/login').send({ password: '' });
    expect(res.status).toBe(503);
    expect(res.body.error).toMatchObject({ category: 'business', code: 'admin_unavailable' });
  });
});

describe('behind a reverse proxy', () => {
  const wrongTimes = async (target, address) => {
    for (let i = 0; i < 10; i++) {
      await request(target).post('/api/admin/login').set('X-Forwarded-For', address(i)).send({ password: `wrong-${i}` });
    }
  };

  test('with TRUST_PROXY set, wrong passwords from one visitor do not lock out another', async () => {
    // supertest connects from 127.0.0.1, so 'loopback' plays the proxy here.
    const proxied = createApp({ db, clock: () => now, mailer, settings: { ...settings, trustProxy: 'loopback' } });
    await wrongTimes(proxied, () => '203.0.113.7');
    const res = await request(proxied).post('/api/admin/login').set('X-Forwarded-For', '198.51.100.9').send({ password: PASSWORD });
    expect(res.status).toBe(200);
  });

  test('a visitor who is not the proxy cannot choose their address with the header', async () => {
    const proxied = createApp({ db, clock: () => now, mailer, settings: { ...settings, trustProxy: '10.0.0.1' } });
    await wrongTimes(proxied, (i) => `203.0.113.${i}`);
    const res = await request(proxied).post('/api/admin/login').set('X-Forwarded-For', '198.51.100.9').send({ password: PASSWORD });
    expect(res.status).toBe(429);
  });

  test('without it, a forwarded address is ignored, so it cannot be used to dodge the limit', async () => {
    await wrongTimes(app, (i) => `203.0.113.${i}`);
    const res = await request(app).post('/api/admin/login').set('X-Forwarded-For', '198.51.100.9').send({ password: PASSWORD });
    expect(res.status).toBe(429);
  });
});

describe('trustProxyFrom', () => {
  test('reads the proxy addresses, subnets or Express keywords', () => {
    expect(trustProxyFrom(undefined)).toEqual({ trustProxy: null, reason: null });
    expect(trustProxyFrom('loopback')).toEqual({ trustProxy: 'loopback', reason: null });
    expect(trustProxyFrom('10.0.0.1, 10.0.0.0/8, ::1')).toEqual({ trustProxy: '10.0.0.1, 10.0.0.0/8, ::1', reason: null });
  });

  test.each([['true'], ['1'], ['2'], ['proxy.example.org'], ['10.0.0.1/99']])(
    'refuses %j: only addresses keep a direct visitor from choosing their own',
    (value) => {
      expect(trustProxyFrom(value)).toEqual({ trustProxy: null, reason: expect.stringMatching(/TRUST_PROXY/) });
    },
  );
});

describe('adminPasswordFrom', () => {
  test('accepts a long password', () => {
    expect(adminPasswordFrom(PASSWORD)).toEqual({ password: PASSWORD, reason: null });
  });

  test.each([
    [undefined, /not set/],
    ['', /not set/],
    ['change-me-to-a-long-password', /example/],
    ['short', /12/],
  ])('turns the admin page off for %j', (value, reason) => {
    expect(adminPasswordFrom(value)).toEqual({ password: null, reason: expect.stringMatching(reason) });
  });
});

describe('posts', () => {
  test('can be created, edited and deleted, and the public site follows', async () => {
    const cookie = await signIn();
    const created = await request(app).post('/api/admin/posts').set('Cookie', cookie).send(validPost);
    expect(created.status).toBe(201);
    const { id } = created.body.post;

    const listed = await request(app).get('/api/posts?kind=text&lang=en');
    expect(listed.body.posts.map((post) => post.title)).toContain('About Tavan');

    const edited = await request(app)
      .put(`/api/admin/posts/${id}`)
      .set('Cookie', cookie)
      .send({ ...validPost, title_en: 'About Tavan, again' });
    expect(edited.status).toBe(200);
    expect((await request(app).get('/api/posts/o-tavanu?lang=en')).body.post.title).toBe('About Tavan, again');

    expect((await request(app).delete(`/api/admin/posts/${id}`).set('Cookie', cookie)).status).toBe(204);
    expect((await request(app).get('/api/posts/o-tavanu?lang=en')).status).toBe(404);
  });

  test('lists every post with both languages', async () => {
    const cookie = await signIn();
    const res = await request(app).get('/api/admin/posts').set('Cookie', cookie);
    expect(res.body.posts.length).toBe(db.prepare('SELECT COUNT(*) AS n FROM posts').get().n);
    expect(res.body.posts[0]).toHaveProperty('body_bs');
    expect(res.body.posts[0]).toHaveProperty('body_en');
  });

  test.each([
    ['a slug with spaces', { slug: 'o tavanu' }],
    ['a missing English title', { title_en: '  ' }],
    ['a news category on a text', { category: 'event' }],
    ['an unknown kind', { kind: 'poem' }],
    ['an impossible date', { published_at: '2027-02-30' }],
    ['a script as the image', { image_url: 'javascript:alert(1)' }],
    ['a title that is too long', { title_bs: 'x'.repeat(201) }],
  ])('rejects %s', async (_case, change) => {
    const cookie = await signIn();
    const res = await request(app).post('/api/admin/posts').set('Cookie', cookie).send({ ...validPost, ...change });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ category: 'validation', code: 'invalid_field' });
  });

  test.each([
    [{ title_en: '  ' }, { field: 'title_en', rule: 'required', max: 200 }],
    [{ author: 'x'.repeat(121) }, { field: 'author', rule: 'max_length', max: 120 }],
    [{ slug: 'o tavanu' }, { field: 'slug', rule: 'slug' }],
    [{ published_at: '2027-02-30' }, { field: 'published_at', rule: 'date' }],
    [{ image_url: 'javascript:alert(1)' }, { field: 'image_url', rule: 'image' }],
    [{ kind: 'poem' }, { field: 'kind', rule: 'one_of', allowed: ['text', 'news'] }],
  ])('names the field and the rule of %o, so the page can say it in either language', async (change, details) => {
    const cookie = await signIn();
    const res = await request(app).post('/api/admin/posts').set('Cookie', cookie).send({ ...validPost, ...change });
    expect(res.body.error.details).toEqual(details);
  });

  test('accepts the longest allowed text in both languages, even in 3-byte characters', async () => {
    const cookie = await signIn();
    const longest = { ...validPost, body_bs: '„'.repeat(BODY_MAX), body_en: '€'.repeat(BODY_MAX) };
    const res = await request(app).post('/api/admin/posts').set('Cookie', cookie).send(longest);
    expect(res.status).toBe(201);
  });

  test('refuses a slug that is already used', async () => {
    const cookie = await signIn();
    await request(app).post('/api/admin/posts').set('Cookie', cookie).send(validPost);
    const res = await request(app).post('/api/admin/posts').set('Cookie', cookie).send(validPost);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('slug_taken');
  });

  test('saving a post as it was loaded keeps it featured', async () => {
    const cookie = await signIn();
    const { posts } = (await request(app).get('/api/admin/posts').set('Cookie', cookie)).body;
    const { id, ...post } = posts.find((row) => row.slug === 'vise-od-150-grupnih-susreta');
    expect(post.featured).toBe(true);

    const res = await request(app).put(`/api/admin/posts/${id}`).set('Cookie', cookie).send(post);
    expect(res.status).toBe(200);
    expect(res.body.post.featured).toBe(true);
    const home = (await request(app).get('/api/home')).body;
    expect(home.featured.map((row) => row.slug)).toContain('vise-od-150-grupnih-susreta');
  });

  test('answers 404 for a post that does not exist', async () => {
    const cookie = await signIn();
    expect((await request(app).put('/api/admin/posts/9999').set('Cookie', cookie).send(validPost)).status).toBe(404);
    expect((await request(app).delete('/api/admin/posts/9999').set('Cookie', cookie)).status).toBe(404);
  });

  test('can be sent to newsletter subscribers', async () => {
    db.prepare("INSERT INTO subscribers (email, lang, token, created_at) VALUES ('ben@example.org', 'en', 'tok', '2027-01-01')").run();
    const cookie = await signIn();
    const { id } = (await request(app).post('/api/admin/posts').set('Cookie', cookie).send(validPost)).body.post;
    const res = await request(app).post(`/api/admin/posts/${id}/notify`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ sent: 1, failed: 0 });
    expect(sent.at(-1)).toMatchObject({ to: 'ben@example.org', subject: 'About Tavan' });
  });

  test('sent twice, reaches each subscriber only once', async () => {
    db.prepare("INSERT INTO subscribers (email, lang, token, created_at) VALUES ('ben@example.org', 'en', 'tok', '2027-01-01')").run();
    const cookie = await signIn();
    const { id } = (await request(app).post('/api/admin/posts').set('Cookie', cookie).send(validPost)).body.post;
    await request(app).post(`/api/admin/posts/${id}/notify`).set('Cookie', cookie);
    const again = await request(app).post(`/api/admin/posts/${id}/notify`).set('Cookie', cookie);
    expect(again.status).toBe(200);
    expect(again.body).toEqual({ sent: 0, failed: 0 });
    expect(sent.filter((message) => message.to === 'ben@example.org')).toHaveLength(1);
  });
});

describe('projects', () => {
  test('can be created, edited and deleted, and the public site follows', async () => {
    const cookie = await signIn();
    const created = await request(app).post('/api/admin/projects').set('Cookie', cookie).send(validProject);
    expect(created.status).toBe(201);
    const { id } = created.body.project;
    expect((await request(app).get('/api/projects/novi-projekat?lang=en')).body.project.title).toBe('New project');

    await request(app)
      .put(`/api/admin/projects/${id}`)
      .set('Cookie', cookie)
      .send({ ...validProject, status: 'completed' });
    expect((await request(app).get('/api/projects/novi-projekat?lang=en')).body.project.status).toBe('completed');

    expect((await request(app).delete(`/api/admin/projects/${id}`).set('Cookie', cookie)).status).toBe(204);
    expect((await request(app).get('/api/projects/novi-projekat?lang=en')).status).toBe(404);
  });

  test('rejects an unknown status', async () => {
    const cookie = await signIn();
    const res = await request(app)
      .post('/api/admin/projects')
      .set('Cookie', cookie)
      .send({ ...validProject, status: 'paused' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('invalid_field');
  });
});

describe('bookings and reports', () => {
  function addBooking(reference, startsAt, status = 'confirmed') {
    const coordinator = db.prepare('SELECT id FROM team_members ORDER BY id LIMIT 1').get().id;
    return db
      .prepare(
        `INSERT INTO bookings (reference, coordinator_id, starts_at, name, email, lang, created_at, status)
         VALUES (?, ?, ?, 'Posjetilac Test', 'posjetilac@example.org', 'bs', '2027-01-01T10:00:00Z', ?)`,
      )
      .run(reference, coordinator, startsAt, status).lastInsertRowid;
  }

  test('lists upcoming confirmed meetings only', async () => {
    addBooking('TAV-PAST', '2027-01-01T10:00');
    addBooking('TAV-NEXT', '2027-01-05T10:00');
    addBooking('TAV-PENDING', '2027-01-06T10:00', 'pending');
    const cookie = await signIn();
    const res = await request(app).get('/api/admin/bookings').set('Cookie', cookie);
    expect(res.body.bookings.map((booking) => booking.reference)).toEqual(['TAV-NEXT']);
    expect(res.body.bookings[0]).toMatchObject({ name: 'Posjetilac Test', email: 'posjetilac@example.org' });
  });

  test('names the groups a visitor is interested in, in the language asked for', async () => {
    const id = addBooking('TAV-GROUPS', '2027-01-05T10:00');
    db.prepare('UPDATE bookings SET interests = ? WHERE id = ?').run(JSON.stringify(['grupa-za-porodice', 'tai-chi']), id);
    const cookie = await signIn();
    const bs = await request(app).get('/api/admin/bookings').set('Cookie', cookie);
    const en = await request(app).get('/api/admin/bookings?lang=en').set('Cookie', cookie);
    expect(bs.body.bookings[0].groups).toEqual(['Grupa za članove porodice', 'Tai chi']);
    expect(en.body.bookings[0].groups).toEqual(['Family members group', 'Tai chi']);
  });

  test('lists shared reports with the meeting time and scores, but no name or email', async () => {
    const bookingId = addBooking('TAV-REPORT', '2027-01-05T11:00');
    const results = [{ id: 'gad7', total: 6, max: 21, band: 'mild', selfHarm: false }];
    db.prepare("INSERT INTO shared_reports (booking_id, results, delivery, created_at) VALUES (?, ?, 'outbox', '2027-01-04T08:00:00Z')").run(
      bookingId,
      JSON.stringify(results),
    );
    const cookie = await signIn();
    const res = await request(app).get('/api/admin/reports').set('Cookie', cookie);
    expect(res.body.reports).toHaveLength(1);
    expect(res.body.reports[0]).toMatchObject({ startsAt: '2027-01-05T11:00', results });
    expect(JSON.stringify(res.body)).not.toMatch(/Posjetilac|posjetilac@|TAV-REPORT/);
  });
});
