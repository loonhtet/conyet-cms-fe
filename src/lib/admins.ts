import { z } from "zod";
import { api } from "./api";
import {
  adminListSchema,
  type AdminInviteInput,
  type AdminRecord,
  type AdminUpdateInput,
} from "./admin-validation";

export type { AdminRecord, AdminUpdateInput, AdminInviteInput };
export type AdminList = z.infer<typeof adminListSchema>;

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") =>
  `${window.location.origin}/api/admin/admins${path}`;

export const adminApi = {
  list: (page = 1, limit = 10, signal?: AbortSignal) =>
    api
      .get<AdminList>(endpoint(`?page=${page}&limit=${limit}`), { signal })
      .then((result) => result.data),
  get: (id: string, signal?: AbortSignal) =>
    api
      .get<AdminRecord>(endpoint(`/${encodeURIComponent(id)}`), { signal })
      .then((result) => result.data),
  update: (id: string, input: AdminUpdateInput) =>
    api
      .patch<AdminRecord>(endpoint(`/${encodeURIComponent(id)}`), input, {
        toast: false,
      })
      .then((result) => result.data),
  invite: (input: AdminInviteInput) =>
    api
      .post<{ email: string; expiresAt: string }>(endpoint(), input, {
        toast: false,
      })
      .then((result) => result.data),
  archive: (id: string) =>
    api
      .post<AdminRecord>(endpoint(`/${encodeURIComponent(id)}/archive`), undefined, {
        toast: false,
      })
      .then((result) => result.data),
  unarchive: (id: string) =>
    api
      .post<AdminRecord>(
        endpoint(`/${encodeURIComponent(id)}/unarchive`),
        undefined,
        { toast: false },
      )
      .then((result) => result.data),
  remove: (id: string) =>
    api.delete<null>(endpoint(`/${encodeURIComponent(id)}`), { toast: false }),
  changePassword: (input: { currentPassword: string; newPassword: string }) =>
    api.post<null>(
      `${window.location.origin}/api/admin/auth/change-password`,
      input,
      { toast: false },
    ),
};
