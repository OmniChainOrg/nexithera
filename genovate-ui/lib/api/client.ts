/**
 * Type-safe API client for the Genovate FastAPI backend.
 *
 * All resource modules under `lib/api/*` call into `request()` so we can
 * centralize base URL, headers, error handling, and request logging.
 */

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';
export const GENOVATE_API_FALLBACK_URL = process.env.NEXT_PUBLIC_GENOVATE_API_URL;

export class ApiError extends Error {
  public readonly status: number;
  public readonly body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** JSON body — will be stringified and sent with `Content-Type: application/json`. */
  json?: unknown;
  /** Overrides API_BASE_URL for routes served outside `/api/v1` (e.g. the KC-Settle gateway). */
  baseUrl?: string;
  /** Query parameters appended to the URL. Values are stringified; `null`/`undefined` are skipped. */
  query?: Record<string, unknown>;
  /** Forward an AbortSignal from TanStack Query for cancellation. */
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: RequestOptions['query'], baseUrl = API_BASE_URL): string {
  // Resource modules may use the fully registered FastAPI path. Avoid
  // duplicating /api/v1 when NEXT_PUBLIC_API_URL already includes that prefix.
  const normalizedPath =
    path.startsWith('/api/v1/') && baseUrl.replace(/\/$/, '').endsWith('/api/v1')
      ? path.slice('/api/v1'.length)
      : path;
  const url = new URL(
    normalizedPath.startsWith('http')
      ? normalizedPath
      : `${baseUrl.replace(/\/$/, '')}/${normalizedPath.replace(/^\//, '')}`,
  );
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

function dashboardAuthorization(): string | undefined {
  const sessionToken =
    typeof window === 'undefined' ? null : window.sessionStorage.getItem('therapeutic-os-auth-token');
  // The dashboard currently has no login screen. Deployments can provide the
  // existing dashboard bearer token through this public runtime setting; a
  // session token still takes precedence when one is present.
  const token = sessionToken ?? process.env.NEXT_PUBLIC_DASHBOARD_AUTH_TOKEN;
  return token ? `Bearer ${token}` : undefined;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { json, query, headers, signal, baseUrl, ...rest } = options;
  const authorization = dashboardAuthorization();

  const init: RequestInit = {
    ...rest,
    signal,
    headers: {
      Accept: 'application/json',
      ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(authorization ? { Authorization: authorization } : {}),
      ...headers,
    },
  };

  if (json !== undefined) {
    init.body = JSON.stringify(json);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query, baseUrl), init);
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'network request failed';
    throw new ApiError(`Unable to reach Genovate API at ${API_BASE_URL}: ${detail}`, 0, null);
  }

  // If a deployment accidentally points the UI at its own origin, the UI
  // returns a 404 for FastAPI routes. Retry only the dashboard API against the
  // dedicated Genovate service; all other errors remain untouched.
  const isPartnershipsRoute = path.startsWith('/api/v1/dashboard/program/partnerships');
  if (
    response.status === 404 &&
    isPartnershipsRoute &&
    GENOVATE_API_FALLBACK_URL &&
    API_BASE_URL.replace(/\/$/, '') !== GENOVATE_API_FALLBACK_URL.replace(/\/$/, '')
  ) {
    try {
      response = await fetch(buildUrl(path, query, GENOVATE_API_FALLBACK_URL), init);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'network request failed';
      throw new ApiError(`Unable to reach Genovate API at ${GENOVATE_API_FALLBACK_URL}: ${detail}`, 0, null);
    }
  }

  if (!response.ok) {
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      // not JSON — ignore
    }
    throw new ApiError(
      `Genovate API ${response.status} ${response.statusText} for ${path}`,
      response.status,
      body,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, json?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'POST', json }),
  put: <T>(path: string, json?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PUT', json }),
  patch: <T>(path: string, json?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PATCH', json }),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'DELETE' }),
};
