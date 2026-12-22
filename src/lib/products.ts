import { api } from "./api";
import type {
  PlanInterval,
  ProductFulfillment,
  ProductList,
  ProductRecord,
} from "./product-validation";

export type { ProductRecord, ProductList };

/** A single plan in a product write payload (prices already in cents). */
export type ProductWritePlan = {
  name: string;
  priceCents: number;
  isDefault: boolean;
  sortOrder: number;
  intervalUnit?: PlanInterval;
  intervalCount?: number;
};

/** The product fields the admin service accepts on create/update. */
export type ProductWrite = {
  name: string;
  description: string;
  data: string;
  categoryId: string;
  fulfillmentType: ProductFulfillment;
  plans: ProductWritePlan[];
  /** Omit on update to keep the current image. */
  image?: File | null;
  /** 1–5 gallery image files. Required on create; omit on update to keep the current gallery. */
  galleryImages?: File[];
};

/** Builds the multipart body the backend expects (`plans` is JSON-encoded). */
export function buildProductFormData(input: ProductWrite): FormData {
  const form = new FormData();
  form.append("name", input.name);
  form.append("description", input.description);
  form.append("data", input.data);
  form.append("categoryId", input.categoryId);
  form.append("fulfillmentType", input.fulfillmentType);
  form.append("plans", JSON.stringify(input.plans));
  if (input.image) form.append("image", input.image);
  if (input.galleryImages) {
    for (const file of input.galleryImages) form.append("galleryImages", file);
  }
  return form;
}

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") =>
  `${window.location.origin}/api/admin/products${path}`;

function listQuery(page: number, limit: number, categoryId?: string) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (categoryId) params.set("categoryId", categoryId);
  return `?${params.toString()}`;
}

export const productApi = {
  list: (
    page = 1,
    limit = 10,
    options: { categoryId?: string; signal?: AbortSignal } = {},
  ) =>
    api
      .get<ProductList>(endpoint(listQuery(page, limit, options.categoryId)), {
        signal: options.signal,
      })
      .then((result) => result.data),
  get: (id: string, signal?: AbortSignal) =>
    api
      .get<ProductRecord>(endpoint(`/${encodeURIComponent(id)}`), { signal })
      .then((result) => result.data),
  create: (input: ProductWrite) =>
    api
      .post<ProductRecord>(endpoint(), buildProductFormData(input), {
        toast: false,
      })
      .then((result) => result.data),
  update: (id: string, input: ProductWrite) =>
    api
      .patch<ProductRecord>(
        endpoint(`/${encodeURIComponent(id)}`),
        buildProductFormData(input),
        { toast: false },
      )
      .then((result) => result.data),
  remove: (id: string) =>
    api.delete<null>(endpoint(`/${encodeURIComponent(id)}`), { toast: false }),
};
