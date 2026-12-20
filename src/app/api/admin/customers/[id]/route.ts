import type { NextRequest } from "next/server";
import { adminRouteRequest, routeFailure, routeSuccess } from "@/lib/admin-route";
import { customerRecordSchema } from "@/lib/customer-validation";

export async function GET(
  _request: NextRequest,
  context: RouteContext<"/api/admin/customers/[id]">,
) {
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `customers/${encodeURIComponent(id)}`,
  );
  if (result.error) return result.error;
  const parsed = customerRecordSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to load customer.", 502);
  return routeSuccess(parsed.data);
}
