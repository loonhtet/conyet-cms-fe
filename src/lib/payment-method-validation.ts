import { z } from "zod";

export const PAYMENT_METHOD_NAME_LIMIT = 100;
export const PAYMENT_METHOD_QR_IMAGE_LIMIT = 2048;
export const PAYMENT_METHOD_QR_MAX_BYTES = 5 * 1024 * 1024;
export const PAYMENT_METHOD_QR_ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export const paymentMethodNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(
    PAYMENT_METHOD_NAME_LIMIT,
    `Name must be ${PAYMENT_METHOD_NAME_LIMIT} characters or fewer`,
  );

export const paymentMethodQrImageSchema = z
  .string()
  .trim()
  .min(1, "QR image is required")
  .max(
    PAYMENT_METHOD_QR_IMAGE_LIMIT,
    `QR image URL must be ${PAYMENT_METHOD_QR_IMAGE_LIMIT} characters or fewer`,
  )
  .pipe(z.url({ protocol: /^https$/, error: "Enter a valid https:// URL" }));

export const qrImageFileSchema = z
  .custom<File>((value) => typeof File !== "undefined" && value instanceof File, {
    message: "QR image file is required",
  })
  .refine(
    (file) =>
      (PAYMENT_METHOD_QR_ACCEPTED_TYPES as readonly string[]).includes(file.type),
    "QR image must be a PNG, JPEG, WebP, or GIF file",
  )
  .refine(
    (file) => file.size > 0 && file.size <= PAYMENT_METHOD_QR_MAX_BYTES,
    "QR image must be 5 MB or smaller",
  );

export const createPaymentMethodSchema = z.strictObject({
  name: paymentMethodNameSchema,
  qr_image: paymentMethodQrImageSchema,
});

export const updatePaymentMethodSchema = createPaymentMethodSchema
  .partial()
  .refine((fields) => Object.keys(fields).length > 0, "Nothing to update.");

export type PaymentMethodInput = z.infer<typeof createPaymentMethodSchema>;
export type PaymentMethodUpdate = z.infer<typeof updatePaymentMethodSchema>;
