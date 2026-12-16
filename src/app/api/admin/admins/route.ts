import { adminRouteRequest, routeFailure, routeSuccess } from "@/lib/admin-route";
import { adminListQuerySchema, adminListSchema } from "@/lib/admin-validation";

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
