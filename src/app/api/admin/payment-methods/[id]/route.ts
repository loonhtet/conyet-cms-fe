import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import type { PaymentMethodRecord } from "@/lib/payment-methods";
import {
  paymentMethodNameSchema,
  qrImageFileSchema,
} from "@/lib/payment-method-validation";

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/payment-methods/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const formData = await request.formData().catch(() => null);
  if (!formData) return routeFailure("Expected a multipart form request.", 400);

  if (!formData.has("name") && !formData.has("qr_image")) {
    return routeFailure("Nothing to update.", 400);
  }
  if (formData.has("name")) {
    const name = paymentMethodNameSchema.safeParse(formData.get("name"));
    if (!name.success) {
      return routeFailure(name.error.issues[0]?.message ?? "Invalid name.", 400);
    }
  }
  if (formData.has("qr_image")) {
    const file = qrImageFileSchema.safeParse(formData.get("qr_image"));
    if (!file.success) {
      return routeFailure(
        file.error.issues[0]?.message ?? "Invalid QR image.",
        400,
      );
    }
  }

  const result = await adminRouteRequest<PaymentMethodRecord>(
    `payment-methods/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: formData,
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
