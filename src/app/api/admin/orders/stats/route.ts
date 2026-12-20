import { adminRouteRequest, routeFailure, routeSuccess } from "@/lib/admin-route";
import { orderStatsSchema } from "@/lib/order-validation";

export async function GET() {
  const result = await adminRouteRequest<unknown>("admin/orders/stats");
  if (result.error) return result.error;
  const parsed = orderStatsSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to load revenue stats.", 502);
  return routeSuccess(parsed.data);
}
