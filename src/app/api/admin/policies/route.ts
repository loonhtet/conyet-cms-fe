import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { policyWriteBody, type PolicyRecord } from "@/lib/policies";

export async function GET() {
  const result = await adminRouteRequest<PolicyRecord[]>("policies");
  return result.error ?? routeSuccess(result.data);
}

export async function POST(request: NextRequest) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const body = policyWriteBody(input);
  if (!body.title || !body.content) {
    return routeFailure("A title and content are required.", 400);
  }

  const result = await adminRouteRequest<PolicyRecord>("policies", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return result.error ?? routeSuccess(result.data, "Policy created.");
}
