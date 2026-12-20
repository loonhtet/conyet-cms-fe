import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import {
  productGalleryFilesSchema,
  productImageFileSchema,
  productRecordSchema,
} from "@/lib/product-validation";

export async function GET(
  _request: NextRequest,
  context: RouteContext<"/api/admin/products/[id]">,
) {
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `products/${encodeURIComponent(id)}`,
  );
  if (result.error) return result.error;
  const parsed = productRecordSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to load product.", 502);
  return routeSuccess(parsed.data);
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/products/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;

  const formData = await request.formData().catch(() => null);
  if (!formData) return routeFailure("Expected a multipart form request.", 400);

  // An image is optional on update, but if one is sent it must be valid.
  if (formData.has("image")) {
    const image = productImageFileSchema.safeParse(formData.get("image"));
    if (!image.success) {
      return routeFailure(
        image.error.issues[0]?.message ?? "Invalid product image.",
        400,
      );
    }
  }

  // The gallery is optional on update, but a provided set must be 1–5 valid images.
  if (formData.has("galleryImages")) {
    const gallery = productGalleryFilesSchema.safeParse(
      formData.getAll("galleryImages"),
    );
    if (!gallery.success) {
      return routeFailure(
        gallery.error.issues[0]?.message ?? "Add 1–5 gallery images.",
        400,
      );
    }
  }

  const result = await adminRouteRequest<unknown>(
    `products/${encodeURIComponent(id)}`,
    { method: "PATCH", body: formData },
  );
  if (result.error) return result.error;
  const parsed = productRecordSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to update product.", 502);
  return routeSuccess(parsed.data, "Product updated.");
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/admin/products/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;

  const result = await adminRouteRequest<unknown>(
    `products/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  if (result.error) return result.error;
  return routeSuccess(null, "Product deleted.");
}
