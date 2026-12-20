import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { orderRecordSchema, rejectOrderSchema } from "@/lib/order-validation";

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/admin/orders/[id]/reject">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const body = rejectOrderSchema.safeParse((await readJsonBody(request)) ?? {});
  if (!body.success) {
    return routeFailure(
      body.error.issues[0]?.message ?? "Enter a rejection reason.",
      400,
    );
  }

  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `admin/orders/${encodeURIComponent(id)}/reject`,
    { method: "POST", body: JSON.stringify(body.data) },
  );
  if (result.error) return result.error;
  const parsed = orderRecordSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to reject order.", 502);
  return routeSuccess(parsed.data, "Order rejected.");
}
