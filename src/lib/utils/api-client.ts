const API_BASE = "/api/v1";

interface ApiOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  status: number;
}

async function request<T>(
  path: string,
  options: ApiOptions = {}
): Promise<ApiResponse<T>> {
  const { method = "GET", body, headers = {} } = options;

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      // If the session has expired, redirect to login so the user
      // can re-authenticate instead of seeing cryptic errors.
      if (res.status === 401 && typeof window !== "undefined") {
        const returnTo = encodeURIComponent(window.location.pathname);
        window.location.href = `/login?redirectTo=${returnTo}`;
        return { data: null, error: "Session expired", status: 401 };
      }

      // Build a descriptive error message including validation details
      let errorMsg = json?.error || `Request failed with status ${res.status}`;
      if (json?.details) {
        const details = json.details;
        const fieldErrors = details.fieldErrors;
        if (fieldErrors && typeof fieldErrors === "object") {
          const fieldMessages = Object.entries(fieldErrors)
            .filter(([, msgs]) => Array.isArray(msgs) && msgs.length > 0)
            .map(
              ([field, msgs]) => `${field}: ${(msgs as string[]).join(", ")}`
            )
            .join("; ");
          if (fieldMessages) {
            errorMsg += ` — ${fieldMessages}`;
          }
        }
      }
      // Log to browser console for debugging
      console.error(`[API ${method}] ${path} → ${res.status}`, json);
      return {
        data: null,
        error: errorMsg,
        status: res.status,
      };
    }

    // API routes wrap responses in { data }, so unwrap if present
    const payload =
      json && typeof json === "object" && "data" in json ? json.data : json;
    return { data: payload as T, error: null, status: res.status };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : "Network error",
      status: 0,
    };
  }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PUT", body }),
  delete: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "DELETE", body }),
};
