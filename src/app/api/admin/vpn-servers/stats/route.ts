import { z } from "zod";
import {
  adminRouteRequest,
  routeFailure,
  routeSuccess,
} from "@/lib/admin-route";
import { vpnServerStatSchema } from "@/lib/vpn-server-validation";

const vpnServerStatsSchema = z.array(vpnServerStatSchema);

export async function GET() {
  const result = await adminRouteRequest<unknown>("vpn-servers/stats");
  if (result.error) return result.error;
  const parsed = vpnServerStatsSchema.safeParse(result.data);
  if (!parsed.success) return routeFailure("Unable to load server health.", 502);
  return routeSuccess(parsed.data);
}
