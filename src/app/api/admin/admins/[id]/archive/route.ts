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
  context: RouteContext<"/api/admin/admins/[id]/archive">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `admins/${encodeURIComponent(id)}/archive`,
    { method: "POST" },
  );
  if (result.error) return result.error;
  const parsed = adminRecordSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to archive admin.", 502);
  return routeSuccess(parsed.data, "Admin archived.");
}
