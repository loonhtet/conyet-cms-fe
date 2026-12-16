import { api } from "./api";
import type {
  PaymentMethodInput,
  PaymentMethodUpdate,
} from "./payment-method-validation";

export type PaymentMethodRecord = {
  id: string;
  name: string;
  qr_image: string;
};

export type PaymentMethodWrite = PaymentMethodUpdate;

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") =>
  `${window.location.origin}/api/admin/payment-methods${path}`;

export const paymentMethodApi = {
  list: (signal?: AbortSignal) =>
    api
      .get<PaymentMethodRecord[]>(endpoint(), { signal })
      .then((result) => result.data ?? []),
  uploadQrImage: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api
      .post<{ url: string }>(endpoint("/upload"), formData, { toast: false })
      .then((result) => result.data);
  },
  create: (input: PaymentMethodInput) =>
    api
      .post<PaymentMethodRecord>(endpoint(), input, { toast: false })
      .then((result) => result.data),
  update: (id: string, input: PaymentMethodWrite) =>
    api
      .patch<PaymentMethodRecord>(
        endpoint(`/${encodeURIComponent(id)}`),
        input,
        { toast: false },
      )
      .then((result) => result.data),
  remove: (id: string) =>
    api.delete<null>(endpoint(`/${encodeURIComponent(id)}`), { toast: false }),
};
