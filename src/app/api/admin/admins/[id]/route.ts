import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { adminRecordSchema, adminUpdateSchema } from "@/lib/admin-validation";

export async function GET(
  _request: NextRequest,
  context: RouteContext<"/api/admin/admins/[id]">,
) {
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `admins/${encodeURIComponent(id)}`,
  );
  if (result.error) return result.error;
  const parsed = adminRecordSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to load admin account.", 502);
  return routeSuccess(parsed.data);
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/admins/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const parsed = adminUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return routeFailure(
      parsed.error.issues[0]?.message ?? "Invalid admin update.",
      400,
    );
  }

  const result = await adminRouteRequest<unknown>(
    `admins/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(parsed.data),
    },
  );
  if (result.error) return result.error;
  const resParsed = adminRecordSchema.safeParse(result.data);
  if (!resParsed.success) {
    return routeFailure("Unable to update admin account.", 502);
  }
  return routeSuccess(resParsed.data, "Admin updated.");
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/admin/admins/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `admins/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return result.error ?? routeSuccess(null, "Admin deleted.");
}
