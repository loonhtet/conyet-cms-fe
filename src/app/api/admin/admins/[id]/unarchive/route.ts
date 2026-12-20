import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { adminRecordSchema } from "@/lib/admin-validation";

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/admin/admins/[id]/unarchive">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `admins/${encodeURIComponent(id)}/unarchive`,
    { method: "POST" },
  );
  if (result.error) return result.error;
  const parsed = adminRecordSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to restore admin.", 502);
  return routeSuccess(parsed.data, "Admin unarchived.");
}
