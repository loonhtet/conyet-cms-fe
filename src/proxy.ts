import { NextRequest, NextResponse } from "next/server";
import { AdminApiError, adminRequest, SESSION_COOKIE } from "@/lib/admin-api";

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      const admin = await adminRequest<{ id: string }>("admin/auth/me", {}, token);
      if (!admin?.id) throw new Error("Missing admin");
      const response = NextResponse.next();
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    } catch (error) {
      if (!(error instanceof AdminApiError && [401, 404].includes(error.status))) {
        return new NextResponse("Unable to verify your session. Please try again.", { status: 503 });
      }
    }
  }
  const response = NextResponse.redirect(new URL("/login", request.url), { headers: { "Cache-Control": "no-store" } });
  if (token) response.cookies.delete(SESSION_COOKIE);
  return response;
}

export const config = { matcher: ["/", "/products/:path*", "/categories/:path*", "/orders/:path*", "/faqs/:path*", "/payment-methods/:path*", "/social-media/:path*", "/admins/:path*"] };
