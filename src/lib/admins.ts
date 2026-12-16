import { z } from "zod";
import { api } from "./api";
import {
  adminListSchema,
  type AdminRecord,
  type AdminUpdateInput,
} from "./admin-validation";

export type { AdminRecord, AdminUpdateInput };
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
};
