import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { faqWriteBody, type FaqRecord } from "@/lib/faqs";

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/faqs/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const body = faqWriteBody(input);
  if (Object.keys(body).length === 0) {
    return routeFailure("Nothing to update.", 400);
  }
  if ("question" in body && !body.question) {
    return routeFailure("A question is required.", 400);
  }
  if ("answer" in body && !body.answer) {
    return routeFailure("An answer is required.", 400);
  }

  const result = await adminRouteRequest<FaqRecord>(`faqs/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return result.error ?? routeSuccess(result.data, "FAQ updated.");
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/admin/faqs/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(`faqs/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return result.error ?? routeSuccess(null, "FAQ deleted.");
}
