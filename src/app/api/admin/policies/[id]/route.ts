import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { policyWriteBody, type PolicyRecord } from "@/lib/policies";

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/policies/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const body = policyWriteBody(input);
  if (Object.keys(body).length === 0) {
    return routeFailure("Nothing to update.", 400);
  }
  if ("title" in body && !body.title) {
    return routeFailure("A title is required.", 400);
  }
  if ("content" in body && !body.content) {
    return routeFailure("Content is required.", 400);
  }

  const result = await adminRouteRequest<PolicyRecord>(`policies/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return result.error ?? routeSuccess(result.data, "Policy updated.");
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/admin/policies/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(`policies/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return result.error ?? routeSuccess(null, "Policy deleted.");
}
