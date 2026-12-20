import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, SESSION_COOKIE } from "@/lib/admin-api";
import {
  adminRouteRequest,
  hasForeignOrigin,
  routeFailure,
} from "@/lib/admin-route";

export async function POST(request: NextRequest) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return routeFailure("Expected a JSON request.", 415);
  }
  const input = await request.json().catch(() => null);
  if (!input || typeof input !== "object") {
    return routeFailure("Invalid request.", 400);
  }

  const result = await adminRouteRequest<{ token?: string }>(
    "admin/auth/change-password",
    {
      method: "POST",
      body: JSON.stringify({
        currentPassword: input.currentPassword,
        newPassword: input.newPassword,
      }),
    },
  );
  if (result.error) return result.error;

  // Refresh the session cookie so the current session stays signed in; the
  // backend bumped the password version, which signs out any other sessions.
  const response = NextResponse.json({
    success: true,
    data: null,
    message: "Password changed.",
  });
  if (result.data?.token) {
    response.cookies.set(SESSION_COOKIE, result.data.token, cookieOptions);
  }
  return response;
}
