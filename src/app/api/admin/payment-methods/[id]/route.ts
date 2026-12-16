import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import type { PaymentMethodRecord } from "@/lib/payment-methods";
import { updatePaymentMethodSchema } from "@/lib/payment-method-validation";

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/payment-methods/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const parsed = updatePaymentMethodSchema.safeParse(input);
  if (!parsed.success) {
    return routeFailure(
      parsed.error.issues[0]?.message ?? "Invalid payment method update.",
      400,
    );
  }

  const result = await adminRouteRequest<PaymentMethodRecord>(
    `payment-methods/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(parsed.data),
    },
  );
  return result.error ?? routeSuccess(result.data, "Payment method updated.");
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/admin/payment-methods/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `payment-methods/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    },
  );
  return result.error ?? routeSuccess(null, "Payment method deleted.");
}
