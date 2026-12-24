import { z } from "zod";

export const orderStatusSchema = z.enum(["PENDING", "APPROVED", "REJECTED"]);

export const orderRecordSchema = z.object({
  id: z.string().min(1),
  orderNumber: z.number().int(),
  customerId: z.string(),
  productId: z.string(),
  planName: z.string(),
  amountCents: z.number().int().nonnegative(),
  intervalUnit: z.enum(["DAY", "MONTH", "YEAR"]).nullable(),
  intervalCount: z.number().int().nullable(),
  paymentMethodName: z.string(),
  contactName: z.string(),
  contactEmail: z.string(),
  telegramUsername: z.string().nullable(),
  transactionId: z.string().nullable(),
  transactionPhoto: z.string().nullable(),
  status: orderStatusSchema,
  deliveredContent: z.string().nullable(),
  rejectionReason: z.string().nullable(),
  reviewedByAdminId: z.string().nullable(),
  reviewedAt: z.iso.datetime().nullable(),
  startedAt: z.iso.datetime().nullable(),
  expiresAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  product: z.object({
    id: z.string(),
    name: z.string(),
    image: z.string(),
    fulfillmentType: z.enum([
      "MANUAL",
      "OUTLINE_VPN",
      "TELEGRAM_PREMIUM",
      "TELEGRAM_STARS",
    ]),
  }),
  customer: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
  }),
  reviewedBy: z.object({ id: z.string(), name: z.string() }).nullable(),
});

export const orderListQuerySchema = z.object({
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
  status: orderStatusSchema.optional(),
  customerId: z.string().trim().min(1).max(128).optional(),
  productId: z.string().trim().min(1).max(128).optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

export const orderStatsSchema = z.object({
  totalRevenue: z.number().int().nonnegative(),
  monthRevenue: z.number().int().nonnegative(),
  approvedOrders: z.number().int().nonnegative(),
  series: z.array(
    z.object({
      month: z.string(),
      revenue: z.number().int().nonnegative(),
    }),
  ),
  ordersThisMonth: z.object({
    pending: z.number().int().nonnegative(),
    approved: z.number().int().nonnegative(),
    rejected: z.number().int().nonnegative(),
  }),
});

export const orderListSchema = z.object({
  items: z.array(orderRecordSchema),
  pagination: z.object({
    page: z.number().int().min(1).max(1_000_000),
    limit: z.number().int().min(1).max(100),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});

export const approveOrderSchema = z.object({
  deliveredContent: z
    .string()
    .trim()
    .min(1, "Enter the delivery content to send the buyer")
    .max(10_000),
});

export const rejectOrderSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(1, "Enter a rejection reason")
    .max(500),
});

export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type OrderRecord = z.infer<typeof orderRecordSchema>;
export type OrderList = z.infer<typeof orderListSchema>;
export type OrderStats = z.infer<typeof orderStatsSchema>;
export type ApproveOrderInput = z.infer<typeof approveOrderSchema>;
export type RejectOrderInput = z.infer<typeof rejectOrderSchema>;
