import { beforeEach, describe, expect, test } from 'vitest';
import { openDatabase } from '../server/db.js';
import { seedDatabase } from '../server/seed.js';

const count = (db, sql) => db.prepare(sql).get().n;

let db;
beforeEach(() => {
  db = openDatabase(':memory:');
});

describe('seedDatabase', () => {
  test('fills an empty database with the organisation profile', () => {
    expect(seedDatabase(db)).toEqual({ seeded: true });

    expect(count(db, "SELECT COUNT(*) n FROM team_members WHERE team = 'coordinator' AND bookable = 1")).toBe(3);
    expect(count(db, "SELECT COUNT(*) n FROM projects WHERE status = 'ongoing'")).toBe(1);
    expect(count(db, "SELECT COUNT(*) n FROM projects WHERE status = 'completed'")).toBe(5);
    expect(count(db, "SELECT COUNT(*) n FROM posts WHERE kind = 'text'")).toBe(3);
    expect(count(db, "SELECT COUNT(*) n FROM posts WHERE kind = 'news'")).toBeGreaterThanOrEqual(4);
    expect(count(db, 'SELECT COUNT(*) n FROM support_groups')).toBeGreaterThanOrEqual(5);
  });

  test('gives every post a title, excerpt and body in both languages', () => {
    seedDatabase(db);
    const missing = count(
      db,
      `SELECT COUNT(*) n FROM posts
       WHERE trim(title_bs) = '' OR trim(title_en) = ''
          OR trim(excerpt_bs) = '' OR trim(excerpt_en) = ''
          OR trim(body_bs) = '' OR trim(body_en) = ''`,
    );
    expect(missing).toBe(0);
  });

  test('does nothing when the database already has content', () => {
    seedDatabase(db);
    const before = count(db, 'SELECT COUNT(*) n FROM posts');
    db.prepare("UPDATE posts SET title_bs = 'Edited' WHERE id = 1").run();

    expect(seedDatabase(db)).toEqual({ seeded: false });
    expect(count(db, 'SELECT COUNT(*) n FROM posts')).toBe(before);
    expect(db.prepare('SELECT title_bs FROM posts WHERE id = 1').get().title_bs).toBe('Edited');
  });
});

describe('bookings table', () => {
  test('rejects a second booking for the same coordinator and slot', () => {
    seedDatabase(db);
    const coordinatorId = db.prepare("SELECT id FROM team_members WHERE team = 'coordinator' LIMIT 1").get().id;
    const insert = db.prepare(
      `INSERT INTO bookings (reference, coordinator_id, starts_at, name, email, lang, created_at)
       VALUES (?, ?, '2026-12-28T10:00', 'A', 'a@example.org', 'bs', '2026-12-23T08:00:00Z')`,
    );
    insert.run('REF-1', coordinatorId);
    expect(() => insert.run('REF-2', coordinatorId)).toThrow(/UNIQUE/);
  });
});
