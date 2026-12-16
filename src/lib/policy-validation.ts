import { z } from "zod";

export const POLICY_TITLE_CHARACTER_LIMIT = 120;
export const POLICY_CONTENT_CHARACTER_LIMIT = 4000;

export const policyTitleSchema = z.string()
  .max(POLICY_TITLE_CHARACTER_LIMIT, "Title must be 120 characters or fewer")
  .trim().min(1, "Title is required");

export const policyContentSchema = z.string()
  .max(POLICY_CONTENT_CHARACTER_LIMIT, "Content must be 4000 characters or fewer")
  .trim().min(1, "Content is required");

export const policyFormSchema = z.object({
  title: policyTitleSchema,
  content: policyContentSchema,
});
