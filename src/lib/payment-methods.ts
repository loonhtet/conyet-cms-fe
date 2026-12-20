import { api } from "./api";

export type PaymentMethodRecord = {
  id: string;
  name: string;
  qr_image: string;
};

/** Create payload: name + the QR image file (sent as one multipart request). */
export type PaymentMethodCreate = { name: string; file: File };

/** Update payload: whichever of name / QR image changed. */
export type PaymentMethodWrite = { name?: string; file?: File };

/** Builds the multipart body the backend expects (`qr_image` is the file). */
function buildFormData(input: PaymentMethodWrite): FormData {
  const form = new FormData();
  if (input.name !== undefined) form.append("name", input.name);
  if (input.file) form.append("qr_image", input.file);
  return form;
}

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") =>
  `${window.location.origin}/api/admin/payment-methods${path}`;

export const paymentMethodApi = {
  list: (signal?: AbortSignal) =>
    api
      .get<PaymentMethodRecord[]>(endpoint(), { signal })
      .then((result) => result.data ?? []),
  create: (input: PaymentMethodCreate) =>
    api
      .post<PaymentMethodRecord>(endpoint(), buildFormData(input), {
        toast: false,
      })
      .then((result) => result.data),
  update: (id: string, input: PaymentMethodWrite) =>
    api
      .patch<PaymentMethodRecord>(
        endpoint(`/${encodeURIComponent(id)}`),
        buildFormData(input),
        { toast: false },
      )
      .then((result) => result.data),
  remove: (id: string) =>
    api.delete<null>(endpoint(`/${encodeURIComponent(id)}`), { toast: false }),
};
