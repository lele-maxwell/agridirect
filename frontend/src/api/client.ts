import { apiBase } from './config';

// An answer that was not 200. `status` 404 means "not there (or not public)".
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`API ${status} ${code}`);
  }
}

const TIMEOUT_MS = 15000;

// `accessToken` is sent for the routes that need a signed-in person.
export async function getJson<T>(path: string, accessToken?: string): Promise<T> {
  return request<T>('GET', path, accessToken);
}

export async function sendJson<T>(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  accessToken: string,
  body?: unknown,
): Promise<T> {
  return request<T>(method, path, accessToken, body);
}

// A public POST that needs no sign-in and sends no body (counting a view).
export async function postPublic(path: string): Promise<void> {
  await request<void>('POST', path);
}

async function request<T>(method: string, path: string, accessToken?: string, body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${apiBase}/api/v1${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? null : { 'Content-Type': 'application/json' }),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : null),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
      throw new ApiError(res.status, err?.error?.code ?? 'unknown');
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404;
