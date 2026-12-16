import { NextRequest, NextResponse } from "next/server";
import { AdminApiError, adminRequest, cookieOptions, RESET_COOKIE, SESSION_COOKIE } from "@/lib/admin-api";

type AuthData = { token?: string; resetToken?: string } | null;

const fields = {
  login: ["email", "password"],
  register: ["inviteToken", "fullName", "password"],
  "forgot-password": ["email"],
  "verify-otp": ["email", "otp"],
  "reset-password": ["newPassword"],
} as const;

function failure(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function POST(request: NextRequest, context: RouteContext<"/api/admin/auth/[operation]">) {
  const origin = request.headers.get("origin");
  if (origin && URL.parse(origin)?.host !== request.headers.get("host")) {
    return failure("Invalid origin.", 403);
  }
  const { operation } = await context.params;
  if (operation === "sign-out") {
    const response = new NextResponse(null, { status: 303, headers: { Location: "/login" } });
    response.cookies.delete(SESSION_COOKIE);
    response.cookies.delete(RESET_COOKIE);
    return response;
  }
  if (!Object.hasOwn(fields, operation)) return failure("Unknown operation.", 404);
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return failure("Expected a JSON request.", 415);
  }
  const input = await request.json().catch(() => null);
  if (!input || typeof input !== "object") return failure("Invalid request.", 400);
  const body = Object.fromEntries(fields[operation as keyof typeof fields].map(key => [key, input[key]]));
  if (operation === "reset-password") {
    body.resetToken = request.cookies.get(RESET_COOKIE)?.value;
    if (!body.resetToken) return failure("Request a new verification code.", 400);
  }
  try {
    const data = await adminRequest<AuthData>(`admin/auth/${operation}`, { method: "POST", body: JSON.stringify(body) });
    const response = NextResponse.json({ success: true, data: null });
    if (operation === "login" || operation === "register") {
      if (!data?.token) return failure("The admin service did not return a session.", 502);
      response.cookies.set(SESSION_COOKIE, data.token, {
        ...cookieOptions, maxAge: input.remember === true ? 7 * 86400 : undefined,
      });
    } else if (operation === "verify-otp") {
      if (!data?.resetToken) return failure("Unable to verify the code.", 502);
      response.cookies.set(RESET_COOKIE, data.resetToken, { ...cookieOptions, maxAge: 600 });
    } else if (operation === "reset-password" || operation === "forgot-password") {
      response.cookies.delete(RESET_COOKIE);
      if (operation === "reset-password") response.cookies.delete(SESSION_COOKIE);
    }
    return response;
  } catch (error) {
    return error instanceof AdminApiError ? failure(error.message, error.status)
      : failure("Unable to reach the admin service. Please try again.", 502);
  }
}
