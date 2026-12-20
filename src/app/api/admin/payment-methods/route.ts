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

export async function GET() {
  const result = await adminRouteRequest<PaymentMethodRecord[]>("payment-methods");
  return result.error ?? routeSuccess(result.data);
}

export async function POST(request: NextRequest) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const formData = await request.formData().catch(() => null);
  if (!formData) return routeFailure("Expected a multipart form request.", 400);

  const name = paymentMethodNameSchema.safeParse(formData.get("name"));
  if (!name.success) {
    return routeFailure(name.error.issues[0]?.message ?? "Name is required.", 400);
  }
  const file = qrImageFileSchema.safeParse(formData.get("qr_image"));
  if (!file.success) {
    return routeFailure(
      file.error.issues[0]?.message ?? "A QR image is required.",
      400,
    );
  }

  const result = await adminRouteRequest<PaymentMethodRecord>("payment-methods", {
    method: "POST",
    body: formData,
  });
  return result.error ?? routeSuccess(result.data, "Payment method created.");
}
