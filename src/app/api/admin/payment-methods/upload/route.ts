import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { qrImageFileSchema } from "@/lib/payment-method-validation";

export async function POST(request: NextRequest) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);

  const formData = await request.formData().catch(() => null);
  if (!formData) return routeFailure("Expected a multipart form request.", 400);

  const file = formData.get("file");
  const parsed = qrImageFileSchema.safeParse(file);
  if (!parsed.success) {
    return routeFailure(
      parsed.error.issues[0]?.message ?? "Invalid QR image file.",
      400,
    );
  }

  const backendForm = new FormData();
  backendForm.append("file", parsed.data);

  const result = await adminRouteRequest<{ url: string }>(
    "payment-methods/upload",
    {
      method: "POST",
      body: backendForm,
    },
  );
  return result.error ?? routeSuccess(result.data, "QR image uploaded.");
}
