import { api } from "./api";

export type FaqRecord = {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
};

/** The fields the admin service accepts; it rejects any other key. */
export type FaqWrite = {
  question?: string;
  answer?: string;
  sortOrder?: number;
};

/**
 * Keeps only the writable FAQ fields from an untrusted object, trimming the
 * ends of the text while leaving the blank lines between paragraphs intact.
 */
export function faqWriteBody(input: Record<string, unknown>): FaqWrite {
  const body: FaqWrite = {};
  if (typeof input.question === "string") body.question = input.question.trim();
  if (typeof input.answer === "string") body.answer = input.answer.trim();
  if (Number.isInteger(input.sortOrder) && (input.sortOrder as number) >= 0) {
    body.sortOrder = input.sortOrder as number;
  }
  return body;
}

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") => `${window.location.origin}/api/admin/faqs${path}`;

export const faqApi = {
  list: (signal?: AbortSignal) =>
    api.get<FaqRecord[]>(endpoint(), { signal }).then((result) => result.data ?? []),
  create: (input: FaqWrite) =>
    api.post<FaqRecord>(endpoint(), input, { toast: false }).then((result) => result.data),
  update: (id: string, input: FaqWrite) =>
    api
      .patch<FaqRecord>(endpoint(`/${encodeURIComponent(id)}`), input, { toast: false })
      .then((result) => result.data),
  remove: (id: string) =>
    api.delete<null>(endpoint(`/${encodeURIComponent(id)}`), { toast: false }),
};
