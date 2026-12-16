import { toast } from "@/lib/toast";

export const FALLBACK_ERROR_MESSAGE = "Something went wrong. Please try again.";

export type ApiSuccess<T> = {
  success: true;
  message?: string;
  data: T;
};

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type ApiRequestOptions = Omit<RequestInit, "body"> & {
  /** JSON payload, or FormData for uploads. */
  body?: unknown;
  /** Loading/success notifications. Defaults to true for writes, false for GET/HEAD. */
  toast?: boolean;
  /** Optional stable ID for replacing a notification instead of stacking it. */
  toastId?: string;
  /**
   * Backend errors are shown as a toast by default, even when `toast` is false,
   * so a failure never passes silently. Set this to opt out (e.g. auth forms
   * that surface the error inline themselves).
   */
  silentError?: boolean;
};

type MethodOptions = Omit<ApiRequestOptions, "method" | "body">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function responseMessage(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

async function request<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiSuccess<T>> {
  const { body, toast: showToast, toastId, silentError, ...init } = options;
  const method = (init.method ?? "GET").toUpperCase();
  // Toasts belong to browser requests; server-side calls never enqueue notifications.
  const notify = typeof window !== "undefined" &&
    (showToast ?? !["GET", "HEAD"].includes(method));
  const id = notify
    ? toast.add({ id: toastId, type: "loading", title: "Loading", timeout: 0 })
    : undefined;

  try {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    const isFormData = body instanceof FormData;
    if (body !== undefined && !isFormData && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
    const url = /^https?:\/\//i.test(path)
      ? path
      : `${baseUrl}/${path.replace(/^\//, "")}`;
    const response = await fetch(url, {
      ...init,
      method,
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
    const text = await response.text();
    let payload: unknown;
    try {
      payload = text ? JSON.parse(text) : undefined;
    } catch {
      // HTML proxy errors and malformed responses use the shared fallback below.
    }
    const result = isRecord(payload) ? payload : undefined;
    const message = responseMessage(result?.message);

    if (!response.ok || result?.success === false) {
      throw new ApiError(
        message ?? FALLBACK_ERROR_MESSAGE,
        response.status,
        typeof result?.error === "string" ? result.error : undefined,
        result?.details,
      );
    }

    if (response.status !== 204 && method !== "HEAD" && result?.success !== true) {
      throw new ApiError(FALLBACK_ERROR_MESSAGE, response.status);
    }

    if (id) {
      if (message) {
        toast.update(id, { type: "success", title: message, timeout: 4000 });
      } else {
        toast.close(id);
      }
    }

    return { success: true, message, data: result?.data as T };
  } catch (error) {
    // Cancellation is intentional and should not be reported as an API failure.
    if (init.signal?.aborted || (error instanceof Error && error.name === "AbortError")) {
      if (id) toast.close(id);
      throw error;
    }
    const apiError = error instanceof ApiError
      ? error
      : new ApiError(FALLBACK_ERROR_MESSAGE, 0);
    // Always surface the backend error as a toast (browser only), unless the
    // caller opts out, so failures are never swallowed — including GET loads and
    // writes that suppressed their loading/success toast with `toast: false`.
    const errorToast = { type: "error" as const, title: apiError.message, timeout: 8000, priority: "high" as const };
    if (id) {
      if (silentError) toast.close(id);
      else toast.update(id, errorToast);
    } else if (!silentError && typeof window !== "undefined") {
      toast.add(errorToast);
    }
    throw apiError;
  }
}

export const api = {
  request,
  get: <T = unknown>(path: string, options?: MethodOptions) =>
    request<T>(path, { ...options, method: "GET" }),
  post: <T = unknown>(path: string, body?: unknown, options?: MethodOptions) =>
    request<T>(path, { ...options, method: "POST", body }),
  put: <T = unknown>(path: string, body?: unknown, options?: MethodOptions) =>
    request<T>(path, { ...options, method: "PUT", body }),
  patch: <T = unknown>(path: string, body?: unknown, options?: MethodOptions) =>
    request<T>(path, { ...options, method: "PATCH", body }),
  delete: <T = unknown>(path: string, options?: MethodOptions) =>
    request<T>(path, { ...options, method: "DELETE" }),
};
