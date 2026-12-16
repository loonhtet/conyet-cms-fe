import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { faqWriteBody, type FaqRecord } from "@/lib/faqs";

export async function GET() {
  const result = await adminRouteRequest<FaqRecord[]>("faqs");
  return result.error ?? routeSuccess(result.data);
}

export async function POST(request: NextRequest) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const body = faqWriteBody(input);
  if (!body.question || !body.answer) {
    return routeFailure("A question and an answer are required.", 400);
  }

  const result = await adminRouteRequest<FaqRecord>("faqs", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return result.error ?? routeSuccess(result.data, "FAQ created.");
}
