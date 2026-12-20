import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import {
  adminListQuerySchema,
  adminListSchema,
  inviteAdminSchema,
} from "@/lib/admin-validation";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = adminListQuerySchema.safeParse({
    page: params.getAll("page").length > 1 ? params.getAll("page") : params.get("page") ?? undefined,
    limit: params.getAll("limit").length > 1 ? params.getAll("limit") : params.get("limit") ?? undefined,
  });
  if (!query.success) return routeFailure("Invalid pagination parameters.", 400);
  const search = new URLSearchParams({ page: String(query.data.page), limit: String(query.data.limit) });
  const result = await adminRouteRequest<unknown>(`admins?${search}`);
  if (result.error) return result.error;
  const parsed = adminListSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to load admin accounts.", 502);
  return routeSuccess(parsed.data);
}

export async function POST(request: NextRequest) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const parsed = inviteAdminSchema.safeParse(input);
  if (!parsed.success) {
    return routeFailure(parsed.error.issues[0]?.message ?? "Enter a valid email.", 400);
  }

  const result = await adminRouteRequest<unknown>("admins/invite", {
    method: "POST",
    body: JSON.stringify(parsed.data),
  });
  if (result.error) return result.error;
  return routeSuccess(result.data, "Invitation sent.");
}
