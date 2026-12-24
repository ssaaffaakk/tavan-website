import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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

  test('does nothing when the admin has deleted every post', () => {
    seedDatabase(db);
    const team = count(db, 'SELECT COUNT(*) n FROM team_members');
    db.exec('DELETE FROM posts');

    expect(seedDatabase(db)).toEqual({ seeded: false });
    expect(count(db, 'SELECT COUNT(*) n FROM posts')).toBe(0);
    expect(count(db, 'SELECT COUNT(*) n FROM team_members')).toBe(team);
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

describe('openDatabase on a database from before email confirmation', () => {
  const oldDatabase = () => {
    const path = join(mkdtempSync(join(tmpdir(), 'tavan-db-')), 'old.db');
    const old = new DatabaseSync(path);
    old.exec(`CREATE TABLE bookings (
      id INTEGER PRIMARY KEY, reference TEXT NOT NULL UNIQUE, coordinator_id INTEGER NOT NULL,
      starts_at TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL,
      lang TEXT NOT NULL CHECK (lang IN ('bs', 'en')), interests TEXT NOT NULL DEFAULT '[]',
      message TEXT, created_at TEXT NOT NULL, UNIQUE (coordinator_id, starts_at))`);
    old.exec(`INSERT INTO bookings (reference, coordinator_id, starts_at, name, email, lang, created_at)
              VALUES ('TAV-OLD', 1, '2027-01-05T09:00', 'N', 'n@example.org', 'bs', '2027-01-01T10:00:00Z')`);
    old.close();
    return path;
  };

  test('adds the confirmation columns and keeps existing bookings as confirmed', () => {
    const migrated = openDatabase(oldDatabase());
    const columns = migrated.prepare('PRAGMA table_info(bookings)').all().map((c) => c.name);
    expect(columns).toEqual(expect.arrayContaining(['status', 'confirm_token', 'hold_until']));
    expect(migrated.prepare('SELECT reference, status, confirm_token, hold_until FROM bookings').get()).toEqual({
      reference: 'TAV-OLD',
      status: 'confirmed',
      confirm_token: null,
      hold_until: null,
    });
  });

  test('can be opened again without changing anything', () => {
    const path = oldDatabase();
    openDatabase(path).close();
    const again = openDatabase(path);
    expect(again.prepare('SELECT COUNT(*) AS n FROM bookings').get().n).toBe(1);
  });
});

describe('openDatabase on a database from before group pictures', () => {
  test('adds image_url to support_groups and keeps existing groups', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'tavan-db-')), 'old.db');
    const old = new DatabaseSync(path);
    old.exec(`CREATE TABLE support_groups (
      id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, open INTEGER NOT NULL CHECK (open IN (0, 1)),
      name_bs TEXT NOT NULL, name_en TEXT NOT NULL, description_bs TEXT NOT NULL, description_en TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0)`);
    old.exec(`INSERT INTO support_groups (slug, open, name_bs, name_en, description_bs, description_en)
              VALUES ('tai-chi', 1, 'Tai chi', 'Tai chi', 'Opis.', 'Description.')`);
    old.close();

    const migrated = openDatabase(path);
    expect(migrated.prepare('SELECT slug, image_url FROM support_groups').get()).toEqual({ slug: 'tai-chi', image_url: null });
  });
});
