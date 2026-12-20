import { z } from "zod";

export const ADMIN_NAME_LIMIT = 80;

export const adminNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(ADMIN_NAME_LIMIT, `Name must be ${ADMIN_NAME_LIMIT} characters or fewer`);

export const adminEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .pipe(z.email({ error: "Enter a valid email address" }));

export const inviteAdminSchema = z.strictObject({ email: adminEmailSchema });
export type AdminInviteInput = z.infer<typeof inviteAdminSchema>;

export const adminRecordSchema = z.object({
  id: z.string().min(1),
  name: adminNameSchema,
  email: adminEmailSchema,
  archivedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const adminListQuerySchema = z.object({
  page: z.string().regex(/^[1-9]\d*$/).pipe(z.coerce.number<string>().int().max(1_000_000)).default(1),
  limit: z.string().regex(/^[1-9]\d*$/).pipe(z.coerce.number<string>().int().max(100)).default(10),
});

export const adminListSchema = z.object({
  items: z.array(adminRecordSchema),
  pagination: z.object({
    page: z.number().int().min(1).max(1_000_000),
    limit: z.number().int().min(1).max(100),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});
export const adminUpdateSchema = z.strictObject({
  name: adminNameSchema,
  email: adminEmailSchema,
});

export type AdminRecord = z.infer<typeof adminRecordSchema>;
export type AdminUpdateInput = z.infer<typeof adminUpdateSchema>;

export const adminParamsSchema = z.object({ id: z.string().min(1).max(128) });
