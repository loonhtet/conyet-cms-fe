import {
  adminRouteRequest,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { orderRecordSchema } from "@/lib/order-validation";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/admin/orders/[id]">,
) {
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `admin/orders/${encodeURIComponent(id)}`,
  );
  if (result.error) return result.error;
  const parsed = orderRecordSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to load order.", 502);
  return routeSuccess(parsed.data);
}
