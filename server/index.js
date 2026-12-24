import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openDatabase } from './db.js';
import { loadEnv } from './env.js';
import { staticFrontend, viteFrontend } from './frontend.js';
import { seedDatabase } from './seed.js';

loadEnv();

const production = process.argv.includes('--production');
const port = Number(process.env.PORT ?? 5173);
// The development server is reachable from this computer only.
const host = production ? undefined : '127.0.0.1';

const db = openDatabase(process.env.DATABASE_PATH ?? 'data/tavan.db');
if (seedDatabase(db).seeded) console.log('Empty database: starting content added.');

const server = http.createServer();
const frontend = production
  ? staticFrontend(fileURLToPath(new URL('../dist', import.meta.url)))
  : (await viteFrontend({ httpServer: server })).middlewares;

server.on('request', createApp({ db, frontend }));
server.listen(port, host, () => {
  console.log(`Tavan is running at http://localhost:${port}`);
});
