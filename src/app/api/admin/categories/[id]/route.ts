import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { categoryWriteBody, type CategoryRecord } from "@/lib/categories";

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/categories/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const body = categoryWriteBody(input);
  if (Object.keys(body).length === 0) {
    return routeFailure("Nothing to update.", 400);
  }
  if ("name" in body && !body.name) {
    return routeFailure("A name is required.", 400);
  }

  const result = await adminRouteRequest<CategoryRecord>(`categories/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return result.error ?? routeSuccess(result.data, "Category updated.");
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/admin/categories/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(`categories/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return result.error ?? routeSuccess(null, "Category deleted.");
}
