import { z } from "zod";
import { formatKyat } from "./money";

export const PRODUCT_NAME_LIMIT = 30;
export const PRODUCT_DESCRIPTION_LIMIT = 150;
export const PRODUCT_DATA_LIMIT = 100_000;
export const PRODUCT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PRODUCT_IMAGE_ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;
export const PRODUCT_GALLERY_MIN = 1;
export const PRODUCT_GALLERY_MAX = 5;

export const PLAN_NAME_LIMIT = 30;
export const PLANS_MAX = 50;
// Backend caps the price (whole kyat, MMK) at 100,000,000.
export const PRICE_MAX = 100_000_000;

export const PLAN_INTERVAL_UNITS = ["DAY", "MONTH", "YEAR"] as const;
export const planIntervalSchema = z.enum(PLAN_INTERVAL_UNITS);
export type PlanInterval = z.infer<typeof planIntervalSchema>;

export const PLAN_INTERVAL_LABELS: Record<PlanInterval, string> = {
  DAY: "Day(s)",
  MONTH: "Month(s)",
  YEAR: "Year(s)",
};

/* -------------------------------------------------------------------------- */
/* Response schemas (also used by the same-origin route handlers)             */
/* -------------------------------------------------------------------------- */

export const productPlanRecordSchema = z.object({
  id: z.string(),
  productId: z.string(),
  name: z.string(),
  priceCents: z.number().int().nonnegative(),
  isDefault: z.boolean(),
  sortOrder: z.number().int(),
  intervalUnit: planIntervalSchema.nullable(),
  intervalCount: z.number().int().nullable(),
});

export const productCategoryRefSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export const productImageRecordSchema = z.object({
  id: z.string(),
  url: z.string(),
  sortOrder: z.number().int(),
});

export type ProductImageRecord = z.infer<typeof productImageRecordSchema>;

export const PRODUCT_FULFILLMENTS = [
  "MANUAL",
  "OUTLINE_VPN",
  "TELEGRAM_PREMIUM",
  "TELEGRAM_STARS",
] as const;
export const productFulfillmentSchema = z.enum(PRODUCT_FULFILLMENTS);
export type ProductFulfillment = z.infer<typeof productFulfillmentSchema>;
export const PRODUCT_FULFILLMENT_LABELS: Record<ProductFulfillment, string> = {
  MANUAL: "Manual",
  OUTLINE_VPN: "Outline VPN",
  TELEGRAM_PREMIUM: "Telegram Premium",
  TELEGRAM_STARS: "Telegram Stars",
};

/** Shown under the fulfillment select, so only the chosen option is explained. */
export const PRODUCT_FULFILLMENT_HINTS: Record<ProductFulfillment, string> = {
  MANUAL: "You send the key or login details yourself.",
  OUTLINE_VPN: "A VPN key is created and sent automatically.",
  TELEGRAM_PREMIUM:
    "Checkout asks for their Telegram username. You gift Premium to it yourself.",
  TELEGRAM_STARS:
    "Checkout asks for their Telegram username. You send the Stars to it yourself.",
};

export const productRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: z.string(),
  data: z.string(),
  image: z.string(),
  categoryId: z.string(),
  fulfillmentType: productFulfillmentSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  category: productCategoryRefSchema,
  plans: z.array(productPlanRecordSchema),
  images: z.array(productImageRecordSchema),
});

export const productListSchema = z.object({
  items: z.array(productRecordSchema),
  pagination: z.object({
    page: z.number().int().min(1).max(1_000_000),
    limit: z.number().int().min(1).max(100),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});

export const productListQuerySchema = z.object({
  page: z
    .string()
    .regex(/^[1-9]\d*$/)
    .pipe(z.coerce.number<string>().int().max(1_000_000))
    .default(1),
  limit: z
    .string()
    .regex(/^[1-9]\d*$/)
    .pipe(z.coerce.number<string>().int().max(100))
    .default(10),
  categoryId: z.string().trim().min(1).max(128).optional(),
});

export type ProductRecord = z.infer<typeof productRecordSchema>;
export type ProductPlanRecord = z.infer<typeof productPlanRecordSchema>;
export type ProductList = z.infer<typeof productListSchema>;

/* -------------------------------------------------------------------------- */
/* Image file validation (shared by the browser form and the upload proxy)    */
/* -------------------------------------------------------------------------- */

export const productImageFileSchema = z
  .custom<File>((value) => typeof File !== "undefined" && value instanceof File, {
    message: "Product image is required",
  })
  .refine(
    (file) =>
      (PRODUCT_IMAGE_ACCEPTED_TYPES as readonly string[]).includes(file.type),
    "Image must be a PNG, JPEG, or WebP file",
  )
  .refine(
    (file) => file.size > 0 && file.size <= PRODUCT_IMAGE_MAX_BYTES,
    "Image must be 5 MB or smaller",
  );

/** 1–5 gallery image files, validated as a set. */
export const productGalleryFilesSchema = z
  .array(productImageFileSchema)
  .min(PRODUCT_GALLERY_MIN, "Add at least one gallery image")
  .max(PRODUCT_GALLERY_MAX, `Add at most ${PRODUCT_GALLERY_MAX} gallery images`);

/* -------------------------------------------------------------------------- */
/* Form schema (React Hook Form)                                              */
/* -------------------------------------------------------------------------- */

export const planFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Plan name is required")
      .max(PLAN_NAME_LIMIT, `Keep it under ${PLAN_NAME_LIMIT} characters`),
    // Price in whole kyat (MMK), as typed.
    price: z
      .string()
      .trim()
      .min(1, "Price is required")
      .refine(
        (value) => /^\d+$/.test(value),
        "Enter a whole number, e.g. 5000",
      )
      .refine(
        (value) => Math.round(Number(value)) <= PRICE_MAX,
        "Price is too large",
      ),
    isDefault: z.boolean(),
    // Billing period, for auto-renewal/expiry. Required.
    intervalCount: z
      .string()
      .trim()
      .min(1, "Billing period is required")
      .refine((value) => /^\d+$/.test(value), "Enter a whole number")
      .refine(
        (value) => Number(value) >= 1 && Number(value) <= 60,
        "Must be between 1 and 60",
      ),
    intervalUnit: z.union([planIntervalSchema, z.literal("")]),
  })
  .refine((plan) => plan.intervalUnit !== "", {
    message: "Select a billing period unit",
    path: ["intervalUnit"],
  });

export const productFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(PRODUCT_NAME_LIMIT, `Keep it under ${PRODUCT_NAME_LIMIT} characters`),
    description: z
      .string()
      .trim()
      .min(1, "Description is required")
      .max(
        PRODUCT_DESCRIPTION_LIMIT,
        `Keep it under ${PRODUCT_DESCRIPTION_LIMIT} characters`,
      ),
    data: z
      .string()
      .trim()
      .min(1, "Details are required")
      .max(PRODUCT_DATA_LIMIT, "Details are too long"),
    categoryId: z.string().trim().min(1, "Select a category"),
    fulfillmentType: productFulfillmentSchema,
    // Collection-level rules (at least one plan, exactly one default) are
    // enforced in the form UI and a submit guard; the backend re-validates them.
    plans: z.array(planFormSchema).max(PLANS_MAX, `Add at most ${PLANS_MAX} plans`),
  })
  .describe("Product form");

export type PlanFormValues = z.infer<typeof planFormSchema>;
export type ProductFormValues = z.infer<typeof productFormSchema>;

/** A blank plan row for the form. The first plan added becomes the default. */
export function createEmptyPlan(isDefault = false): PlanFormValues {
  return {
    name: "",
    price: "",
    isDefault,
    intervalCount: "",
    intervalUnit: "",
  };
}

/** Converts a price input string (already validated) to a whole-kyat integer. */
export function priceInputToAmount(value: string): number {
  return Math.round(Number(value));
}

/** Formats a whole-kyat amount as a plain string for an input field. */
export function amountToPriceInput(amount: number): string {
  return String(amount);
}

/** Formats a whole-kyat amount for display, e.g. 5000 -> "5,000 Ks". */
export function formatPrice(amount: number): string {
  return formatKyat(amount);
}
