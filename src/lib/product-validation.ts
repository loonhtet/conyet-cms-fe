import { z } from "zod";

export const PRODUCT_NAME_LIMIT = 150;
export const PRODUCT_DESCRIPTION_LIMIT = 500;
export const PRODUCT_DATA_LIMIT = 100_000;
export const PRODUCT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PRODUCT_IMAGE_ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const PLAN_NAME_LIMIT = 100;
export const PLAN_DATA_LABEL_LIMIT = 100;
export const PLANS_MAX = 50;
// Backend caps priceCents at 100_000_000 (= $1,000,000).
export const PRICE_MAX_CENTS = 100_000_000;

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
  dataLabel: z.string().nullable(),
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

export const productRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: z.string(),
  data: z.string(),
  image: z.string(),
  categoryId: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  category: productCategoryRefSchema,
  plans: z.array(productPlanRecordSchema),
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
    dataLabel: z
      .string()
      .trim()
      .max(PLAN_DATA_LABEL_LIMIT, `Keep it under ${PLAN_DATA_LABEL_LIMIT} characters`),
    // Price in dollars, as typed. Converted to cents on submit.
    price: z
      .string()
      .trim()
      .min(1, "Price is required")
      .refine(
        (value) => /^\d+(\.\d{1,2})?$/.test(value),
        "Enter a valid price, e.g. 5 or 5.00",
      )
      .refine(
        (value) => Math.round(Number(value) * 100) <= PRICE_MAX_CENTS,
        "Price is too large",
      ),
    isDefault: z.boolean(),
    // Billing period, for auto-renewal/expiry. Both or neither.
    intervalCount: z
      .string()
      .trim()
      .refine((value) => value === "" || /^\d+$/.test(value), "Enter a whole number")
      .refine(
        (value) => value === "" || (Number(value) >= 1 && Number(value) <= 60),
        "Must be between 1 and 60",
      ),
    intervalUnit: z.union([planIntervalSchema, z.literal("")]),
  })
  .refine((plan) => (plan.intervalCount === "") === (plan.intervalUnit === ""), {
    message: "Set both the period length and unit, or leave both empty",
    path: ["intervalCount"],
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
      .min(1, "Short description is required")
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
    dataLabel: "",
    price: "",
    isDefault,
    intervalCount: "",
    intervalUnit: "",
  };
}

/** Converts a dollars string (already validated) to integer cents. */
export function dollarsToCents(value: string): number {
  return Math.round(Number(value) * 100);
}

/** Formats integer cents as a plain dollars string for an input field. */
export function centsToDollars(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** Formats integer cents for display, e.g. 500 -> "$5.00". */
export function formatPrice(cents: number): string {
  return `$${centsToDollars(cents)}`;
}
