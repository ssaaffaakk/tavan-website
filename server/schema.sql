PRAGMA foreign_keys = ON;

-- Authored texts (prose, poetry, essays) and news share one table.
CREATE TABLE IF NOT EXISTS posts (
  id           INTEGER PRIMARY KEY,
  kind         TEXT NOT NULL CHECK (kind IN ('text', 'news')),
  slug         TEXT NOT NULL UNIQUE,
  category     TEXT NOT NULL CHECK (category IN ('prose', 'poetry', 'essay', 'news', 'event')),
  author       TEXT,
  image_url    TEXT,
  title_bs     TEXT NOT NULL,
  title_en     TEXT NOT NULL,
  excerpt_bs   TEXT NOT NULL,
  excerpt_en   TEXT NOT NULL,
  body_bs      TEXT NOT NULL,
  body_en      TEXT NOT NULL,
  featured     INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  published_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id          INTEGER PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  status      TEXT NOT NULL CHECK (status IN ('ongoing', 'completed')),
  funder      TEXT,
  years       TEXT,
  image_url   TEXT,
  title_bs    TEXT NOT NULL,
  title_en    TEXT NOT NULL,
  summary_bs  TEXT NOT NULL,
  summary_en  TEXT NOT NULL,
  body_bs     TEXT NOT NULL,
  body_en     TEXT NOT NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS team_members (
  id          INTEGER PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  team        TEXT NOT NULL CHECK (team IN ('coordinator', 'volunteer', 'member')),
  role_bs     TEXT NOT NULL,
  role_en     TEXT NOT NULL,
  bio_bs      TEXT NOT NULL,
  bio_en      TEXT NOT NULL,
  bookable    INTEGER NOT NULL DEFAULT 0 CHECK (bookable IN (0, 1)),
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS support_groups (
  id              INTEGER PRIMARY KEY,
  slug            TEXT NOT NULL UNIQUE,
  open            INTEGER NOT NULL CHECK (open IN (0, 1)),
  name_bs         TEXT NOT NULL,
  name_en         TEXT NOT NULL,
  description_bs  TEXT NOT NULL,
  description_en  TEXT NOT NULL,
  image_url       TEXT,
  sort_order      INTEGER NOT NULL DEFAULT 0
);

-- Confirmed newsletter readers only; `token` is their unsubscribe token.
CREATE TABLE IF NOT EXISTS subscribers (
  id          INTEGER PRIMARY KEY,
  email       TEXT NOT NULL UNIQUE COLLATE NOCASE,
  lang        TEXT NOT NULL CHECK (lang IN ('bs', 'en')),
  token       TEXT NOT NULL UNIQUE,
  created_at  TEXT NOT NULL
);

-- Which subscriber already got which post, so sending a post again reaches only those it
-- missed. A row is claimed before the email goes out and removed if sending fails.
CREATE TABLE IF NOT EXISTS newsletter_deliveries (
  post_id        INTEGER NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  subscriber_id  INTEGER NOT NULL REFERENCES subscribers (id) ON DELETE CASCADE,
  sent_at        TEXT NOT NULL,
  PRIMARY KEY (post_id, subscriber_id)
);

-- When the signup form emailed an address, to cap emails per address per day. Kept in the
-- database so neither a restart nor a flood of other addresses resets the count.
CREATE TABLE IF NOT EXISTS newsletter_emails (
  email    TEXT NOT NULL COLLATE NOCASE,
  sent_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS newsletter_emails_email ON newsletter_emails (email, sent_at);

-- A newsletter signup waits here until its owner uses the emailed link (`token`).
CREATE TABLE IF NOT EXISTS newsletter_signups (
  id          INTEGER PRIMARY KEY,
  email       TEXT NOT NULL UNIQUE COLLATE NOCASE,
  lang        TEXT NOT NULL CHECK (lang IN ('bs', 'en')),
  token       TEXT NOT NULL UNIQUE,
  expires_at  TEXT NOT NULL,
  created_at  TEXT NOT NULL
);

-- One coordinator can hold one meeting per slot; the UNIQUE constraint enforces it.
-- A new booking is 'pending' and holds its hour until `hold_until`; the visitor confirms
-- it through the emailed link. Older databases get the last three columns in db.js.
CREATE TABLE IF NOT EXISTS bookings (
  id              INTEGER PRIMARY KEY,
  reference       TEXT NOT NULL UNIQUE,
  coordinator_id  INTEGER NOT NULL REFERENCES team_members (id),
  starts_at       TEXT NOT NULL,
  name            TEXT NOT NULL,
  email           TEXT NOT NULL,
  lang            TEXT NOT NULL CHECK (lang IN ('bs', 'en')),
  interests       TEXT NOT NULL DEFAULT '[]',
  message         TEXT,
  created_at      TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed')),
  confirm_token   TEXT,
  hold_until      TEXT,
  UNIQUE (coordinator_id, starts_at)
);

-- Recent actions per client (an IPv4 address or an IPv6 /64) for rate limits that must
-- survive a restart. `kind` names the limit. Rows are deleted once older than 24 hours.
CREATE TABLE IF NOT EXISTS rate_events (
  id      INTEGER PRIMARY KEY,
  kind    TEXT NOT NULL,
  client  TEXT NOT NULL,
  at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_events_lookup ON rate_events (kind, client, at);

-- Questionnaire scores the visitor chose to share. No answers, no identity.
CREATE TABLE IF NOT EXISTS shared_reports (
  id          INTEGER PRIMARY KEY,
  booking_id  INTEGER NOT NULL REFERENCES bookings (id),
  results     TEXT NOT NULL,
  delivery    TEXT NOT NULL CHECK (delivery IN ('email', 'outbox')),
  created_at  TEXT NOT NULL
);
-- One report per meeting.
CREATE UNIQUE INDEX IF NOT EXISTS shared_reports_booking ON shared_reports (booking_id);

CREATE TABLE IF NOT EXISTS donations (
  id                 INTEGER PRIMARY KEY,
  stripe_session_id  TEXT NOT NULL UNIQUE,
  amount_cents       INTEGER NOT NULL CHECK (amount_cents > 0),
  currency           TEXT NOT NULL,
  status             TEXT NOT NULL CHECK (status IN ('pending', 'paid')),
  created_at         TEXT NOT NULL
);
