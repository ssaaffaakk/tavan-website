import { useEffect, useState } from 'react';

/** An error from the API, carrying the server's category and retryable flag. */
export class ApiError extends Error {
  constructor({ category, code, message, retryable }) {
    super(message);
    this.category = category;
    this.code = code;
    this.retryable = retryable;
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
 * Loads JSON from `path` and reloads when it changes. While a new path loads,
 * the previous data stays on screen so the page does not jump.
 */
export function useApi(path) {
  const [state, setState] = useState({ path: null, data: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    requestJson(path, { signal: controller.signal }).then(
      (data) => setState({ path, data, error: null }),
      (error) => {
        if (!controller.signal.aborted) setState({ path, data: null, error });
      },
    );
    return () => controller.abort();
  }, [path]);

  return { data: state.data, error: state.path === path ? state.error : null, loading: state.path !== path };
}
