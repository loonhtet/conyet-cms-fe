import type { NextRequest } from "next/server";
import {
  adminRouteRequest,
  hasForeignOrigin,
  readJsonBody,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import {
  vpnServerDetailSchema,
  vpnServerRecordSchema,
  vpnServerUpdateSchema,
} from "@/lib/vpn-server-validation";

export async function GET(
  _request: NextRequest,
  context: RouteContext<"/api/admin/vpn-servers/[id]">,
) {
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `vpn-servers/${encodeURIComponent(id)}`,
  );
  if (result.error) return result.error;
  const record = vpnServerDetailSchema.safeParse(result.data);
  if (!record.success) return routeFailure("Unable to load VPN server.", 502);
  return routeSuccess(record.data);
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/vpn-servers/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const input = await readJsonBody(request);
  if (!input) return routeFailure("Expected a JSON request.", 400);

  const parsed = vpnServerUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return routeFailure(
      parsed.error.issues[0]?.message ?? "Invalid VPN server update.",
      400,
    );
  }

  const result = await adminRouteRequest<unknown>(
    `vpn-servers/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(parsed.data) },
  );
  if (result.error) return result.error;
  const record = vpnServerRecordSchema.safeParse(result.data);
  if (!record.success) return routeFailure("Unable to update VPN server.", 502);
  return routeSuccess(record.data, "VPN server updated.");
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/admin/vpn-servers/[id]">,
) {
  if (hasForeignOrigin(request)) return routeFailure("Invalid origin.", 403);
  const { id } = await context.params;
  const result = await adminRouteRequest<unknown>(
    `vpn-servers/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return result.error ?? routeSuccess(null, "VPN server deleted.");
}
