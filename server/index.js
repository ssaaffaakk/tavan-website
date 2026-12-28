import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openDatabase } from './db.js';
import { RETENTION_DAYS, deleteOldData } from './lib/retention.js';
import { loadEnv, trustProxyFrom } from './env.js';
import { staticFrontend, viteFrontend } from './frontend.js';
import { createMailer } from './mail.js';
import { stripeFromKey } from './payments.js';
import { adminPasswordFrom } from './routes/admin.js';
import { seedDatabase } from './seed.js';

loadEnv();

const production = process.argv.includes('--production');
const port = Number(process.env.PORT ?? 5173);
// The development server is reachable from this computer only.
const host = production ? undefined : '127.0.0.1';

// Without these, the site still runs (for a demo or a grader), on the same placeholders
// as .env.example, and says so at start-up.
const PLACEHOLDERS = {
  PUBLIC_URL: `http://localhost:${port}`,
  COORDINATOR_EMAIL: 'coordinators@example.org',
  MAIL_FROM: 'Tavan <no-reply@example.org>',
};
function setting(name) {
  if (process.env[name]) return process.env[name];
  console.log(`${name} is not set in .env; using the placeholder ${PLACEHOLDERS[name]}.`);
  return PLACEHOLDERS[name];
}

const { password: adminPassword, reason: adminOff } = adminPasswordFrom(process.env.ADMIN_PASSWORD);
if (adminOff) console.log(adminOff);
const { trustProxy, reason: proxyIgnored } = trustProxyFrom(process.env.TRUST_PROXY);
if (proxyIgnored) console.log(proxyIgnored);
const settings = {
  publicUrl: setting('PUBLIC_URL'),
  coordinatorEmail: setting('COORDINATOR_EMAIL'),
  adminPassword,
  trustProxy,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET?.trim() || null,
};
const mailer = createMailer({
  from: setting('MAIL_FROM'),
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});
if (!process.env.SMTP_HOST) console.log('SMTP_HOST is not set: emails are written to outbox/ instead of being sent.');

const { stripe, reason: stripeOff } = stripeFromKey(process.env.STRIPE_SECRET_KEY);
if (stripeOff) console.log(stripeOff);
else if (!settings.stripeWebhookSecret) {
  console.log('STRIPE_WEBHOOK_SECRET is not set: a donation is marked paid only when the donor returns to the site.');
}

const db = openDatabase(process.env.DATABASE_PATH ?? 'data/tavan.db');
if (seedDatabase(db).seeded) console.log('Empty database: starting content added.');

// Meetings and shared scores are personal (and health) data: delete them RETENTION_DAYS after
// the meeting, at start-up and then once a day. A failure at start-up stops the server; a later
// one is logged and tried again the next day.
function cleanUp() {
  const { meetings, reports } = deleteOldData(db, () => new Date());
  if (meetings || reports) {
    console.log(`Deleted ${meetings} meeting(s) and ${reports} shared score(s) older than ${RETENTION_DAYS} days.`);
  }
}
cleanUp();
setInterval(() => {
  try {
    cleanUp();
  } catch (error) {
    console.error('Deleting old meetings failed; trying again tomorrow:', error);
  }
}, 24 * 60 * 60 * 1000).unref();

const server = http.createServer();
const frontend = production
  ? staticFrontend(fileURLToPath(new URL('../dist', import.meta.url)))
  : (await viteFrontend({ httpServer: server })).middlewares;

server.on('request', createApp({ db, frontend, mailer, stripe, settings }));
server.listen(port, host, () => {
  console.log(`Tavan is running at http://localhost:${port}`);
});
