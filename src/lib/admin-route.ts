import "server-only";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { AdminApiError, adminRequest, SESSION_COOKIE } from "./admin-api";

export type AdminRouteResult<T> =
  | { data: T; error?: never }
  | { data?: never; error: NextResponse };

export function routeFailure(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

export function routeSuccess<T>(data: T, message?: string) {
  return NextResponse.json({ success: true, message, data });
}

// Browser requests from the CMS share its host; anything else is a cross-site post.
export function hasForeignOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  return Boolean(origin) && URL.parse(origin!)?.host !== request.headers.get("host");
}

export async function readJsonBody(request: NextRequest) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return null;
  const input = await request.json().catch(() => null);
  return input && typeof input === "object" && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : null;
}

/**
 * Calls the admin service with the signed-in admin's token. Unlike
 * `authenticatedAdminRequest`, failures come back as JSON so `fetch` callers in
 * the browser can read the message instead of following a redirect to /login.
 */
export async function adminRouteRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<AdminRouteResult<T>> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) {
    return { error: routeFailure("Your session has ended. Please sign in again.", 401) };
  }
  try {
    return { data: await adminRequest<T>(path, init, token) };
  } catch (error) {
    if (error instanceof AdminApiError) {
      if (error.status === 401) jar.delete(SESSION_COOKIE);
      return { error: routeFailure(error.message, error.status) };
    }
    return { error: routeFailure("Unable to reach the admin service. Please try again.", 502) };
  }
}
