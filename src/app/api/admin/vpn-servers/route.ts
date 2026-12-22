import { z } from "zod";
import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import {
  vpnServerCreateSchema,
  vpnServerRecordSchema,
} from "@/lib/vpn-server-validation";

const vpnServerListSchema = z.array(vpnServerRecordSchema);

export async function GET() {
  const result = await adminRouteRequest<unknown>("vpn-servers");
  if (result.error) return result.error;
  const parsed = vpnServerListSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to load VPN servers.", 502);
  return routeSuccess(parsed.data);
}

export async function POST(request: NextRequest) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const parsed = vpnServerCreateSchema.safeParse(input);
  if (!parsed.success) {
    return routeFailure(
      parsed.error.issues[0]?.message ?? "Invalid VPN server details.",
      400,
    );
  }

  const result = await adminRouteRequest<unknown>("vpn-servers", {
    method: "POST",
    body: JSON.stringify(parsed.data),
  });
  if (result.error) return result.error;
  const record = vpnServerRecordSchema.safeParse(result.data);
  if (!record.success) return routeFailure("Unable to create VPN server.", 502);
  return routeSuccess(record.data, "VPN server created.");
}
