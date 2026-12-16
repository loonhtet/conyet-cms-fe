import { api, FALLBACK_ERROR_MESSAGE } from "./api";
import { socialMediaLinksSchema, type SocialMediaLinks } from "./social-media-validation";

export type { SocialMediaLinks };

function parseSocialMediaLinks(data: unknown): SocialMediaLinks {
  const result = socialMediaLinksSchema.safeParse(data);
  if (!result.success) throw new Error(FALLBACK_ERROR_MESSAGE);
  return result.data;
}

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = () => `${window.location.origin}/api/admin/social-media-links`;

export const socialMediaApi = {
  get: (signal?: AbortSignal) =>
    api.get<unknown>(endpoint(), { signal }).then((result) => parseSocialMediaLinks(result.data)),
  update: (input: SocialMediaLinks) =>
    api
      .patch<unknown>(endpoint(), input, { toast: false })
      .then((result) => parseSocialMediaLinks(result.data)),
};
