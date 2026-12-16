import { api } from "./api";

export type PolicyRecord = {
  id: string;
  title: string;
  content: string;
  sortOrder: number;
};

/** The fields the admin service accepts; it rejects any other key. */
export type PolicyWrite = {
  title?: string;
  content?: string;
  sortOrder?: number;
};

/**
 * Keeps only the writable policy fields from an untrusted object, trimming the
 * ends of the text while leaving the blank lines between paragraphs intact.
 */
export function policyWriteBody(input: Record<string, unknown>): PolicyWrite {
  const body: PolicyWrite = {};
  if (typeof input.title === "string") body.title = input.title.trim();
  if (typeof input.content === "string") body.content = input.content.trim();
  if (Number.isInteger(input.sortOrder) && (input.sortOrder as number) >= 0) {
    body.sortOrder = input.sortOrder as number;
  }
  return body;
}

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") => `${window.location.origin}/api/admin/policies${path}`;

export const policyApi = {
  list: (signal?: AbortSignal) =>
    api.get<PolicyRecord[]>(endpoint(), { signal }).then((result) => result.data ?? []),
  create: (input: PolicyWrite) =>
    api.post<PolicyRecord>(endpoint(), input, { toast: false }).then((result) => result.data),
  update: (id: string, input: PolicyWrite) =>
    api
      .patch<PolicyRecord>(endpoint(`/${encodeURIComponent(id)}`), input, { toast: false })
      .then((result) => result.data),
  remove: (id: string) =>
    api.delete<null>(endpoint(`/${encodeURIComponent(id)}`), { toast: false }),
};
