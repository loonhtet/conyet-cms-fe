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
  productListSchema,
  productRecordSchema,
} from "@/lib/product-validation";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = new URLSearchParams();
  query.set("page", params.get("page") ?? "1");
  query.set("limit", params.get("limit") ?? "10");
  const categoryId = params.get("categoryId");
  if (categoryId) query.set("categoryId", categoryId);

  const result = await adminRouteRequest<unknown>(`products?${query.toString()}`);
  if (result.error) return result.error;
  const parsed = productListSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to load products.", 502);
  return routeSuccess(parsed.data);
}

export async function POST(request: NextRequest) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);

  const formData = await request.formData().catch(() => null);
  if (!formData) return routeFailure("Expected a multipart form request.", 400);

  const image = productImageFileSchema.safeParse(formData.get("image"));
  if (!image.success) {
    return routeFailure(
      image.error.issues[0]?.message ?? "A product image is required.",
      400,
    );
  }

  const gallery = productGalleryFilesSchema.safeParse(
    formData.getAll("galleryImages"),
  );
  if (!gallery.success) {
    return routeFailure(
      gallery.error.issues[0]?.message ?? "Add 1–5 gallery images.",
      400,
    );
  }

  const result = await adminRouteRequest<unknown>("products", {
    method: "POST",
    body: formData,
  });
  if (result.error) return result.error;
  const parsed = productRecordSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to create product.", 502);
  return routeSuccess(parsed.data, "Product created.");
}
