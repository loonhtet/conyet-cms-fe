import { api } from "./api";
import type {
  OrderList,
  OrderRecord,
  OrderStats,
  OrderStatus,
} from "./order-validation";

export type { OrderRecord, OrderList, OrderStats, OrderStatus };

/** Human-readable order number, e.g. 2 -> "#0002". */
export const formatOrderNumber = (orderNumber: number) =>
  `#${String(orderNumber).padStart(4, "0")}`;

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") =>
  `${window.location.origin}/api/admin/orders${path}`;

export type OrderListFilters = {
  status?: OrderStatus;
  customerId?: string;
  productId?: string;
  search?: string;
  signal?: AbortSignal;
};

export const orderApi = {
  list: (page = 1, limit = 10, filters: OrderListFilters = {}) => {
    const query = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filters.status) query.set("status", filters.status);
    if (filters.customerId) query.set("customerId", filters.customerId);
    if (filters.productId) query.set("productId", filters.productId);
    if (filters.search) query.set("search", filters.search);
    return api
      .get<OrderList>(endpoint(`?${query}`), { signal: filters.signal })
      .then((result) => result.data);
  },
  get: (id: string, signal?: AbortSignal) =>
    api
      .get<OrderRecord>(endpoint(`/${encodeURIComponent(id)}`), { signal })
      .then((result) => result.data),
  stats: (signal?: AbortSignal) =>
    api
      .get<OrderStats>(endpoint("/stats"), { signal })
      .then((result) => result.data),
  approve: (
    id: string,
    input: { deliveredContent?: string; serverId?: string },
  ) =>
    api
      .post<OrderRecord>(endpoint(`/${encodeURIComponent(id)}/approve`), input)
      .then((result) => result.data),
  reject: (id: string, rejectionReason?: string) =>
    api
      .post<OrderRecord>(endpoint(`/${encodeURIComponent(id)}/reject`), {
        rejectionReason,
      })
      .then((result) => result.data),
};
