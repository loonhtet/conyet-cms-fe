import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { customerRecordSchema } from "@/lib/customer-validation";

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/admin/customers/[id]/unarchive">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `customers/${encodeURIComponent(id)}/unarchive`,
    { method: "POST" },
  );
  if (result.error) return result.error;
  const parsed = customerRecordSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to restore customer.", 502);
  return routeSuccess(parsed.data, "Customer unarchived.");
}
