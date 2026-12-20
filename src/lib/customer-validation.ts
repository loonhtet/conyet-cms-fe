import { z } from "zod";

export const customerRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  email: z.string(),
  archivedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const customerStatusSchema = z.enum(["active", "archived"]);

export const customerListQuerySchema = z.object({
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
  status: customerStatusSchema.optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

export const customerListSchema = z.object({
  items: z.array(customerRecordSchema),
  pagination: z.object({
    page: z.number().int().min(1).max(1_000_000),
    limit: z.number().int().min(1).max(100),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});

export type CustomerRecord = z.infer<typeof customerRecordSchema>;
export type CustomerList = z.infer<typeof customerListSchema>;
export type CustomerStatus = z.infer<typeof customerStatusSchema>;
