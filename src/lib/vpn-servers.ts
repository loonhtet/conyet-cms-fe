import { api } from "./api";
import type {
  VpnServerCreateInput,
  VpnServerDetail,
  VpnServerRecord,
  VpnServerStat,
  VpnServerStatus,
} from "./vpn-server-validation";

export type {
  VpnServerCreateInput,
  VpnServerDetail,
  VpnServerRecord,
  VpnServerStat,
  VpnServerStatus,
};

/** Update payload: only the fields that changed (blank secrets are omitted). */
export type VpnServerWrite = {
  name?: string;
  apiUrl?: string;
  certSha256?: string;
  status?: VpnServerStatus;
  note?: string;
};

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") =>
  `${window.location.origin}/api/admin/vpn-servers${path}`;

export const vpnServerApi = {
  list: (signal?: AbortSignal) =>
    api
      .get<VpnServerRecord[]>(endpoint(), { signal })
      .then((result) => result.data ?? []),
  get: (id: string, signal?: AbortSignal) =>
    api
      .get<VpnServerDetail>(endpoint(`/${encodeURIComponent(id)}`), { signal })
      .then((result) => result.data),
  stats: (signal?: AbortSignal) =>
    api
      .get<VpnServerStat[]>(endpoint("/stats"), { signal })
      .then((result) => result.data ?? []),
  create: (input: VpnServerCreateInput) =>
    api
      .post<VpnServerRecord>(endpoint(), input, { toast: false })
      .then((result) => result.data),
  update: (id: string, input: VpnServerWrite) =>
    api
      .patch<VpnServerRecord>(endpoint(`/${encodeURIComponent(id)}`), input, {
        toast: false,
      })
      .then((result) => result.data),
  remove: (id: string) =>
    api.delete<null>(endpoint(`/${encodeURIComponent(id)}`), { toast: false }),
};
