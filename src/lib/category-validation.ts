import { z } from "zod";

export const CATEGORY_NAME_LIMIT = 100;

export const categoryNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(
    CATEGORY_NAME_LIMIT,
    `Name must be ${CATEGORY_NAME_LIMIT} characters or fewer`,
  );

export const categoryFormSchema = z.strictObject({
  name: categoryNameSchema,
});

export type CategoryInput = z.infer<typeof categoryFormSchema>;
