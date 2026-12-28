import { isIPv6 } from 'node:net';

export const HOUR_MS = 60 * 60 * 1000;
const TRACKED_CLIENTS = 10_000;

/**
 * Who is counted as one client: an IPv4 address (also when IPv4-mapped), or a whole
 * IPv6 /64 network, because one household or server usually gets a whole /64.
 */
export function clientKey(ip = '') {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) return mapped[1];
  if (!isIPv6(ip)) return ip;
  const [head, tail] = ip.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups = tail === undefined ? left : [...left, ...Array(8 - left.length - right.length).fill('0'), ...right];
  return `${groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(':')}::/64`;
}

/**
 * Remembers when each client did something, for the last `windowMs`, in memory;
 * enough for a single server process. At most TRACKED_CLIENTS are kept.
 */
export function recentEvents(windowMs) {
  const events = new Map();
  return {
    count(key, now) {
      return (events.get(key) ?? []).filter((time) => time > now - windowMs).length;
    },
    add(key, now) {
      const recent = (events.get(key) ?? []).filter((time) => time > now - windowMs);
      events.delete(key); // re-inserting keeps the Map ordered from least to most recently seen
      events.set(key, [...recent, now]);
      if (events.size > TRACKED_CLIENTS) events.delete(events.keys().next().value);
    },
    /** Takes back one event, for a step that was counted but did not happen. */
    remove(key, time) {
      const times = events.get(key) ?? [];
      const index = times.indexOf(time);
      if (index !== -1) times.splice(index, 1);
    },
  };
}

/** No limit window may be longer: rows older than this are deleted. */
const STORED_FOR_MS = 24 * HOUR_MS;

/**
 * Like recentEvents, but in the database's rate_events table under `kind`, so a restart
 * or a flood of other clients cannot reset a count. Keys (client addresses) are kept at
 * most 24 hours.
 */
export function storedEvents(db, kind, windowMs) {
  if (windowMs > STORED_FOR_MS) throw new Error(`A stored limit window is at most ${STORED_FOR_MS} ms`);
  const prune = db.prepare('DELETE FROM rate_events WHERE at <= ?');
  const countSince = db.prepare('SELECT COUNT(*) AS n FROM rate_events WHERE kind = ? AND client = ? AND at > ?');
  const insert = db.prepare('INSERT INTO rate_events (kind, client, at) VALUES (?, ?, ?)');
  const removeOne = db.prepare(
    'DELETE FROM rate_events WHERE id = (SELECT id FROM rate_events WHERE kind = ? AND client = ? AND at = ? LIMIT 1)',
  );
  return {
    count(key, now) {
      prune.run(now - STORED_FOR_MS);
      return countSince.get(kind, key, now - windowMs).n;
    },
    add(key, now) {
      insert.run(kind, key, now);
    },
    /** Takes back one event, for a step that was counted but did not happen. */
    remove(key, time) {
      removeOne.run(kind, key, time);
    },
  };
}
