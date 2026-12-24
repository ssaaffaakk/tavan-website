import { pathToFileURL } from 'node:url';
import { openDatabase, transaction } from './db.js';
import { loadEnv } from './env.js';
import { posts, projects, supportGroups, teamMembers } from './seed-data.js';

function insertAll(db, table, rows, extra = {}) {
  rows.forEach((row, index) => {
    const record = { ...row, ...extra(index) };
    const columns = Object.keys(record);
    db.prepare(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map((c) => `:${c}`).join(', ')})`,
    ).run(record);
  });
}

const sortOrder = (index) => ({ sort_order: index });
const none = () => ({});

/**
 * Fills an empty database, once. Team members tell whether it ran: the admin page can
 * delete every post, but not the team, so an empty post list is not an empty database.
 */
export function seedDatabase(db) {
  if (db.prepare('SELECT COUNT(*) AS n FROM team_members').get().n > 0) return { seeded: false };
  transaction(db, () => {
    insertAll(db, 'team_members', teamMembers, sortOrder);
    insertAll(db, 'support_groups', supportGroups, sortOrder);
    insertAll(db, 'projects', projects, sortOrder);
    insertAll(db, 'posts', posts, none);
  });
  return { seeded: true };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  loadEnv();
  const path = process.env.DATABASE_PATH ?? 'data/tavan.db';
  const { seeded } = seedDatabase(openDatabase(path));
  console.log(seeded ? `Seeded ${path}` : `${path} already has content; nothing changed`);
}
