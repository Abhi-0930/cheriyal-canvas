export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Single-flight lock so concurrent 401 responses never trigger parallel refresh-token reuse.
let activeRefreshPromise: Promise<boolean> | null = null;

async function refreshAdminSession(): Promise<boolean> {
  if (!activeRefreshPromise) {
    activeRefreshPromise = (async () => {
      try {
        const res = await fetch("/api/auth/admin/refresh", {
          method: "POST",
          credentials: "include",
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        activeRefreshPromise = null;
      }
    })();
  }
  return activeRefreshPromise;
}

export interface ApiFetchOptions extends RequestInit {
  skipAuthRefresh?: boolean;
}

/**
 * Perform a same-origin fetch using HttpOnly cookies only (never localStorage).
 * Automatically rotates expired access tokens via the HttpOnly refresh cookie once.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { skipAuthRefresh = false, headers, body, ...rest } = options;

  const requestHeaders = new Headers(headers);
  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const perform = () =>
    fetch(path, {
      ...rest,
      body,
      headers: requestHeaders,
      credentials: "include",
      cache: "no-store",
    });

  let response = await perform();

  if (response.status === 401 && !skipAuthRefresh) {
    const refreshed = await refreshAdminSession();
    if (refreshed) {
      response = await perform();
    }
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const message =
      (payload && typeof payload.error === "string" && payload.error) ||
      `Request failed (${response.status})`;
    const details =
      payload && typeof payload.details === "object" ? payload.details : undefined;
    throw new ApiError(response.status, message, details);
  }

  return payload as T;
}
