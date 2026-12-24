import { existsSync } from 'node:fs';

/**
 * Loads `.env` into process.env when the file exists. Done in code rather than with
 * `node --env-file-if-exists`, because that flag together with `--watch-path` keeps
 * restarting the dev server when `.env` is missing (observed on Node 24.18).
 */
export function loadEnv(path = '.env') {
  if (existsSync(path)) process.loadEnvFile(path);
}
