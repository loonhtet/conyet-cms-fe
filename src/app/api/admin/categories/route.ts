import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { categoryWriteBody, type CategoryRecord } from "@/lib/categories";

export async function GET() {
  const result = await adminRouteRequest<CategoryRecord[]>("categories");
  return result.error ?? routeSuccess(result.data);
}

export async function POST(request: NextRequest) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const body = categoryWriteBody(input);
  if (!body.name) {
    return routeFailure("A name is required.", 400);
  }

  const result = await adminRouteRequest<CategoryRecord>("categories", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return result.error ?? routeSuccess(result.data, "Category created.");
}
