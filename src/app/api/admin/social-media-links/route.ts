import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import {
  socialMediaLinksSchema,
  type SocialMediaLinks,
} from "@/lib/social-media-validation";

export async function GET() {
  const result = await adminRouteRequest<SocialMediaLinks>("social-media-links");
  return result.error ?? routeSuccess(result.data);
}

export async function PATCH(request: NextRequest) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const parsed = socialMediaLinksSchema.safeParse(input);
  if (!parsed.success) {
    return routeFailure(
      parsed.error.issues[0]?.message ?? "Invalid social media links.",
      400,
    );
  }

  const result = await adminRouteRequest<SocialMediaLinks>("social-media-links", {
    method: "PATCH",
    body: JSON.stringify(parsed.data),
  });
  return result.error ?? routeSuccess(result.data, "Social media links updated.");
}
