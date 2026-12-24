import { z } from "zod";

export const emailLogTypeSchema = z.enum([
  "ADMIN_INVITE",
  "PASSWORD_RESET_ADMIN",
  "PASSWORD_RESET_CUSTOMER",
  "ORDER_DELIVERED",
  "EXPIRY_REMINDER",
]);

export const emailLogStatusSchema = z.enum(["SENT", "FAILED", "SKIPPED"]);

export const emailLogRecordSchema = z.object({
  id: z.string().min(1),
  type: emailLogTypeSchema,
  recipient: z.string(),
  subject: z.string(),
  status: emailLogStatusSchema,
  error: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

export const emailLogListQuerySchema = z.object({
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
  status: emailLogStatusSchema.optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

export const emailLogListSchema = z.object({
  items: z.array(emailLogRecordSchema),
  pagination: z.object({
    page: z.number().int().min(1).max(1_000_000),
    limit: z.number().int().min(1).max(100),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});

export type EmailLogType = z.infer<typeof emailLogTypeSchema>;
export type EmailLogStatus = z.infer<typeof emailLogStatusSchema>;
export type EmailLogRecord = z.infer<typeof emailLogRecordSchema>;
export type EmailLogList = z.infer<typeof emailLogListSchema>;
