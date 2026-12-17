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
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${apiBase}/api/v1${path}`, {
      headers: {
        Accept: 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : null),
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
      throw new ApiError(res.status, body?.error?.code ?? 'unknown');
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404;
