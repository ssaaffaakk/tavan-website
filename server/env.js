import { existsSync } from 'node:fs';
import { isIP } from 'node:net';

/**
 * Loads `.env` into process.env when the file exists. Done in code rather than with
 * `node --env-file-if-exists`, because that flag together with `--watch-path` keeps
 * restarting the dev server when `.env` is missing (observed on Node 24.18).
 */
export function loadEnv(path = '.env') {
  if (existsSync(path)) process.loadEnvFile(path);
}

/**
 * TRUST_PROXY: the address(es) of the reverse proxy in front of the server, as IPs, subnets
 * or Express's keywords (loopback, linklocal, uniquelocal). Then req.ip is the visitor, not
 * the proxy, and the per-visitor limits work. Only addresses are accepted: with `true` or a
 * hop count, Express would believe an X-Forwarded-For header from anyone who reaches the
 * port directly, and every visitor could pick a new address for each request.
 */
export function trustProxyFrom(value) {
  const text = value?.trim();
  if (!text) return { trustProxy: null, reason: null };
  const entries = text.split(',').map((entry) => entry.trim());
  if (!entries.every(isProxyAddress)) {
    return {
      trustProxy: null,
      reason: 'TRUST_PROXY is ignored: give the proxy addresses or subnets (e.g. 10.0.0.1 or loopback), not true or a count.',
    };
  }
  return { trustProxy: text, reason: null };
}

const PROXY_KEYWORDS = ['loopback', 'linklocal', 'uniquelocal'];

function isProxyAddress(entry) {
  if (PROXY_KEYWORDS.includes(entry)) return true;
  const [address, prefix, ...rest] = entry.split('/');
  const version = isIP(address);
  if (!version || rest.length) return false;
  if (prefix === undefined) return true;
  return /^\d+$/.test(prefix) && Number(prefix) <= (version === 4 ? 32 : 128);
}
