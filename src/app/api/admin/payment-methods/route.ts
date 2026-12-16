import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import type { PaymentMethodRecord } from "@/lib/payment-methods";
import { createPaymentMethodSchema } from "@/lib/payment-method-validation";

export async function GET() {
  const result = await adminRouteRequest<PaymentMethodRecord[]>("payment-methods");
  return result.error ?? routeSuccess(result.data);
}

export async function POST(request: NextRequest) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const parsed = createPaymentMethodSchema.safeParse(input);
  if (!parsed.success) {
    return routeFailure(
      parsed.error.issues[0]?.message ?? "Invalid payment method.",
      400,
    );
  }

  const result = await adminRouteRequest<PaymentMethodRecord>("payment-methods", {
    method: "POST",
    body: JSON.stringify(parsed.data),
  });
  return result.error ?? routeSuccess(result.data, "Payment method created.");
}
