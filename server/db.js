import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

/** Opens (and creates if needed) the SQLite database. Use ':memory:' in tests. */
export function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  db.exec(schema);
  migrate(db);
  return db;
}

// Columns added after the first release; each is added only if the table lacks it.
const ADDED_COLUMNS = {
  bookings: {
    status: "TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed'))",
    confirm_token: 'TEXT',
    hold_until: 'TEXT',
  },
  support_groups: {
    image_url: 'TEXT',
  },
};

function migrate(db) {
  for (const [table, columns] of Object.entries(ADDED_COLUMNS)) {
    const existing = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((column) => column.name));
    for (const [name, definition] of Object.entries(columns)) {
      if (!existing.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);
    }
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS bookings_confirm_token ON bookings (confirm_token)');
}

/** Runs `fn` inside a transaction and rolls back if it throws. */
export function transaction(db, fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
