import express from 'express';

/** Production: the built app from `dist`, with index.html for every page route. */
export function staticFrontend(dist) {
  const router = express.Router();
  router.use(express.static(dist, { index: false }));
  router.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: dist }));
  return router;
}

// Vite serves files from the project root in development. Keep its defaults
// (from vite/dist/node/index.d.ts) and add the database and email outbox.
export const DEV_DENIED_FILES = [
  '.env',
  '.env.*',
  '*.{crt,pem,key,p12,pfx,cer,der}',
  '.npmrc',
  '.yarnrc.yml',
  '**/.git/**',
  '**/data/**',
  '**/outbox/**',
];

/** Development: Vite in middleware mode. Close it when done. */
export async function viteFrontend({ httpServer, root = process.cwd(), configFile } = {}) {
  const { createServer } = await import('vite');
  return createServer({
    root,
    configFile,
    appType: 'spa',
    server: {
      middlewareMode: true,
      hmr: httpServer ? { server: httpServer } : false,
      fs: { deny: DEV_DENIED_FILES },
    },
  });
}
