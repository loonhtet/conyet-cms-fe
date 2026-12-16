import { z } from "zod";

export const SOCIAL_MEDIA_URL_LIMIT = 2048;

export const socialMediaUrlSchema = z
  .string()
  .trim()
  .min(1, "URL is required")
  .max(SOCIAL_MEDIA_URL_LIMIT, `URL must be ${SOCIAL_MEDIA_URL_LIMIT} characters or fewer`)
  .pipe(z.url({ protocol: /^https$/, error: "Enter a valid https:// URL" }));

export const socialMediaLinksSchema = z.strictObject({
  facebook: socialMediaUrlSchema,
  messenger: socialMediaUrlSchema,
  telegram: socialMediaUrlSchema,
});

export type SocialMediaLinks = z.infer<typeof socialMediaLinksSchema>;
