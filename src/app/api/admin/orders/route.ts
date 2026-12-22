import type { NextRequest } from "next/server";
import { adminRouteRequest, routeFailure, routeSuccess } from "@/lib/admin-route";
import { orderListQuerySchema, orderListSchema } from "@/lib/order-validation";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = orderListQuerySchema.safeParse({
    page: params.get("page") ?? undefined,
    limit: params.get("limit") ?? undefined,
    status: params.get("status") ?? undefined,
    customerId: params.get("customerId") ?? undefined,
    productId: params.get("productId") ?? undefined,
    search: params.get("search") ?? undefined,
  });
  if (!query.success) return routeFailure("Invalid query parameters.", 400);

  const search = new URLSearchParams({
    page: String(query.data.page),
    limit: String(query.data.limit),
  });
  if (query.data.status) search.set("status", query.data.status);
  if (query.data.customerId) search.set("customerId", query.data.customerId);
  if (query.data.productId) search.set("productId", query.data.productId);
  if (query.data.search) search.set("search", query.data.search);

  const result = await adminRouteRequest<unknown>(`admin/orders?${search}`);
  if (result.error) return result.error;
  const parsed = orderListSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to load orders.", 502);
  return routeSuccess(parsed.data);
}
