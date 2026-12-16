import { api } from "./api";

export type CategoryRecord = {
  id: string;
  name: string;
};

/** The fields the admin service accepts; it rejects any other key. */
export type CategoryWrite = {
  name?: string;
};

/** Keeps only the writable category fields from an untrusted object, trimmed. */
export function categoryWriteBody(input: Record<string, unknown>): CategoryWrite {
  const body: CategoryWrite = {};
  if (typeof input.name === "string") body.name = input.name.trim();
  return body;
}

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") => `${window.location.origin}/api/admin/categories${path}`;

export const categoryApi = {
  list: (signal?: AbortSignal) =>
    api.get<CategoryRecord[]>(endpoint(), { signal }).then((result) => result.data ?? []),
  create: (input: CategoryWrite) =>
    api.post<CategoryRecord>(endpoint(), input, { toast: false }).then((result) => result.data),
  update: (id: string, input: CategoryWrite) =>
    api
      .patch<CategoryRecord>(endpoint(`/${encodeURIComponent(id)}`), input, { toast: false })
      .then((result) => result.data),
  remove: (id: string) =>
    api.delete<null>(endpoint(`/${encodeURIComponent(id)}`), { toast: false }),
};
