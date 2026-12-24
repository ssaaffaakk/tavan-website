import { beforeAll, describe, expect, test } from 'vitest';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/db.js';
import { existsSync } from 'node:fs';
import { seedDatabase } from '../server/seed.js';
import { posts, projects, supportGroups } from '../server/seed-data.js';

const TEAM_ORDER = ['coordinator', 'volunteer', 'member'];

let app;
beforeAll(() => {
  const db = openDatabase(':memory:');
  seedDatabase(db);
  // A completed project that sorts before everything, to prove ongoing ones still come first.
  db.prepare(
    `INSERT INTO projects (slug, status, title_bs, title_en, summary_bs, summary_en, body_bs, body_en, sort_order)
     VALUES ('early', 'completed', 'R', 'R', 'S', 'S', 'B', 'B', -1)`,
  ).run();
  db.prepare(
    `INSERT INTO team_members (slug, name, team, role_bs, role_en, bio_bs, bio_en, sort_order)
     VALUES ('early-volunteer', 'V', 'volunteer', 'R', 'R', 'B', 'B', -1)`,
  ).run();
  app = createApp({ db });
});

describe('GET /api/home', () => {
  test('returns every home-page block in the requested language', async () => {
    const res = await request(app).get('/api/home?lang=en');
    expect(res.status).toBe(200);
    expect(Object.keys(res.body).sort()).toEqual(['featured', 'groups', 'news', 'projects', 'texts']);
    expect(res.body.texts[0]).toEqual({
      slug: 'stepenice-na-tavan',
      kind: 'text',
      category: 'poetry',
      author: 'A. H.',
      imageUrl: '/images/demo/mad-balkans-collage.jpg',
      title: 'The stairs to the attic',
      excerpt: 'A poem from the literary group. Example text.',
      publishedAt: '2026-12-10',
    });
  });

  test('defaults to Bosnian', async () => {
    const res = await request(app).get('/api/home');
    expect(res.body.texts[0].title).toBe('Stepenice na tavan');
  });

  test('lists featured posts and each kind newest first', async () => {
    const { body } = await request(app).get('/api/home?lang=bs');
    expect(body.featured).toHaveLength(5);
    expect(body.texts.every((p) => p.kind === 'text')).toBe(true);
    expect(body.news.every((p) => p.kind === 'news')).toBe(true);
    const dates = body.news.map((p) => p.publishedAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  test('puts ongoing projects before completed ones', async () => {
    const { body } = await request(app).get('/api/home?lang=en');
    expect(body.projects[0]).toMatchObject({ slug: 'balkan-recovery-college', status: 'ongoing' });
    expect(body.projects.slice(1).every((p) => p.status === 'completed')).toBe(true);
    expect(body.projects[0]).toHaveProperty('summary');
  });

  test('returns support groups with their open flag', async () => {
    const { body } = await request(app).get('/api/home?lang=en');
    expect(body.groups[0]).toEqual({
      slug: 'grupe-samopodrske',
      open: false,
      name: 'Self-help groups',
      description: expect.any(String),
      imageUrl: '/images/demo/instagram-pomazuci-drugima.jpg',
    });
  });

  test('rejects an unknown language', async () => {
    const res = await request(app).get('/api/home?lang=de');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ category: 'validation', code: 'invalid_language' });
  });
});

describe('GET /api/posts', () => {
  test('lists one section newest first, without bodies', async () => {
    const res = await request(app).get('/api/posts?kind=text&lang=en');
    expect(res.status).toBe(200);
    expect(res.body.posts.length).toBeGreaterThan(0);
    expect(res.body.posts.every((p) => p.kind === 'text')).toBe(true);
    expect(res.body.posts[0]).not.toHaveProperty('body');
    const dates = res.body.posts.map((p) => p.publishedAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  test('lists news separately from texts', async () => {
    const { body } = await request(app).get('/api/posts?kind=news');
    expect(body.posts.length).toBeGreaterThan(0);
    expect(body.posts.every((p) => p.kind === 'news')).toBe(true);
  });

  test('rejects a missing or unknown kind', async () => {
    for (const query of ['', '?kind=essay']) {
      const res = await request(app).get(`/api/posts${query}`);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatchObject({ category: 'validation', code: 'invalid_kind' });
    }
  });
});

describe('GET /api/posts/:slug', () => {
  test('returns the whole post in the requested language', async () => {
    const res = await request(app).get('/api/posts/stepenice-na-tavan?lang=en');
    expect(res.status).toBe(200);
    expect(res.body.post).toMatchObject({
      slug: 'stepenice-na-tavan',
      kind: 'text',
      category: 'poetry',
      title: 'The stairs to the attic',
    });
    expect(res.body.post.body).toContain('\n');
  });

  test('answers an unknown slug with a not-found error', async () => {
    const res = await request(app).get('/api/posts/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatchObject({ category: 'business', code: 'not_found', retryable: false });
  });
});

describe('GET /api/projects', () => {
  test('lists projects with ongoing ones first, without bodies', async () => {
    const { body } = await request(app).get('/api/projects?lang=en');
    expect(body.projects[0]).toMatchObject({ slug: 'balkan-recovery-college', status: 'ongoing' });
    expect(body.projects.slice(1).every((p) => p.status === 'completed')).toBe(true);
    expect(body.projects[0]).not.toHaveProperty('body');
  });

  test('shows the workshop photo on the Mad Balkans project', async () => {
    const res = await request(app).get('/api/projects/mad-balkans?lang=en');
    expect(res.body.project.imageUrl).toBe('/images/demo/mad-balkans-figures.jpg');
  });

  test('gives every featured post on the home page a picture', async () => {
    const { featured } = (await request(app).get('/api/home?lang=en')).body;
    expect(featured.filter((post) => !post.imageUrl).map((post) => post.slug)).toEqual([]);
  });

  test('gives every ongoing project a picture', async () => {
    const { projects: list } = (await request(app).get('/api/projects?lang=en')).body;
    const ongoing = list.filter((project) => project.status === 'ongoing');
    expect(ongoing.length).toBeGreaterThan(0);
    expect(ongoing.filter((project) => !project.imageUrl).map((project) => project.slug)).toEqual([]);
  });

  test('gives every starting post and project a picture', () => {
    expect([...posts, ...projects].filter((item) => !item.image_url).map((item) => item.slug)).toEqual([]);
  });

  test('gives every starting support group a picture', () => {
    expect(supportGroups.filter((group) => !group.image_url).map((group) => group.slug)).toEqual([]);
  });

  test('points every starting image at a file in public/', () => {
    const images = [...posts, ...projects, ...supportGroups].map((item) => item.image_url).filter(Boolean);
    expect(images.length).toBeGreaterThan(0);
    for (const url of images) expect(existsSync(`public${url}`), url).toBe(true);
  });

  test('returns one project with its body', async () => {
    const res = await request(app).get('/api/projects/mad-balkans?lang=en');
    expect(res.status).toBe(200);
    expect(res.body.project).toMatchObject({ slug: 'mad-balkans', status: 'completed', body: expect.any(String) });
  });

  test('answers an unknown project with a not-found error', async () => {
    const res = await request(app).get('/api/projects/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatchObject({ category: 'business', code: 'not_found' });
  });
});

describe('GET /api/team', () => {
  test('lists coordinators first, then volunteers, in the requested language', async () => {
    const { body } = await request(app).get('/api/team?lang=en');
    expect(body.team[0]).toEqual({
      slug: 'jasmina-buljic',
      name: 'Jasmina Buljić',
      team: 'coordinator',
      role: expect.any(String),
      bio: expect.any(String),
    });
    const teams = body.team.map((m) => m.team);
    expect(teams).toEqual([...teams].sort((a, b) => TEAM_ORDER.indexOf(a) - TEAM_ORDER.indexOf(b)));
    expect(teams).toContain('volunteer');
  });
});

describe('GET /api/groups', () => {
  test('lists the support groups with their open flag', async () => {
    const { body } = await request(app).get('/api/groups?lang=bs');
    expect(body.groups).toHaveLength(5);
    expect(body.groups[0]).toMatchObject({ slug: 'grupe-samopodrske', open: false });
  });
  test('returns the picture of each group, or null when it has none', async () => {
    const { body } = await request(app).get('/api/groups?lang=en');
    expect(body.groups.every((group) => 'imageUrl' in group)).toBe(true);
  });
});
