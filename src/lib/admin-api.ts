import "server-only";

export const SESSION_COOKIE = "cms_admin";
export const RESET_COOKIE = "cms_password_reset";
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export class AdminApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Callers supply a backend API path relative to /api, never an external URL.
export async function adminRequest<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const origin = process.env.ADMIN_API_URL || "http://127.0.0.1:4000";
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${origin.replace(/\/$/, "")}/api/${path}`, {
    ...init, headers, cache: "no-store", redirect: "error",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) {
    throw new AdminApiError(response.ok ? 502 : response.status,
      payload?.message || "The admin service could not complete the request.");
  }
  return payload.data;
}
