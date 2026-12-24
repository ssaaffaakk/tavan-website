import { useEffect, useState } from 'react';

/** An error from the API, carrying the server's category and retryable flag. */
export class ApiError extends Error {
  constructor({ category, code, message, retryable, details }) {
    super(message);
    this.category = category;
    this.code = code;
    this.retryable = retryable;
    this.details = details;
  }
}

export async function requestJson(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(path, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError({ category: 'transient', code: 'network', message: 'Network error', retryable: true });
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      payload?.error ?? { category: 'transient', code: 'http', message: `HTTP ${response.status}`, retryable: true },
    );
  }
  return payload;
}

/**
 * Loads JSON from `path` and reloads when it changes or `reload()` is called. While
 * new data loads, the previous data stays on screen so the page does not jump.
 * A null path loads nothing.
 */
export function useApi(path) {
  const [state, setState] = useState({ path: null, data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (path === null) return undefined;
    const controller = new AbortController();
    requestJson(path, { signal: controller.signal }).then(
      (data) => setState({ path, data, error: null }),
      (error) => {
        if (!controller.signal.aborted) setState({ path, data: null, error });
      },
    );
    return () => controller.abort();
  }, [path, version]);

  return {
    data: state.data,
    error: state.path === path ? state.error : null,
    loading: state.path !== path,
    reload: () => setVersion((v) => v + 1),
  };
}
