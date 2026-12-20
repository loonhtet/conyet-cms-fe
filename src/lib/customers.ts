import { api } from "./api";
import type {
  CustomerList,
  CustomerRecord,
  CustomerStatus,
} from "./customer-validation";

export type { CustomerRecord, CustomerList, CustomerStatus };

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") =>
  `${window.location.origin}/api/admin/customers${path}`;

export type CustomerListFilters = {
  status?: CustomerStatus;
  search?: string;
  signal?: AbortSignal;
};

export const customerApi = {
  list: (page = 1, limit = 10, filters: CustomerListFilters = {}) => {
    const query = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filters.status) query.set("status", filters.status);
    if (filters.search) query.set("search", filters.search);
    return api
      .get<CustomerList>(endpoint(`?${query}`), { signal: filters.signal })
      .then((result) => result.data);
  },
  get: (id: string, signal?: AbortSignal) =>
    api
      .get<CustomerRecord>(endpoint(`/${encodeURIComponent(id)}`), { signal })
      .then((result) => result.data),
  archive: (id: string) =>
    api
      .post<CustomerRecord>(endpoint(`/${encodeURIComponent(id)}/archive`), undefined, {
        toast: false,
      })
      .then((result) => result.data),
  unarchive: (id: string) =>
    api
      .post<CustomerRecord>(
        endpoint(`/${encodeURIComponent(id)}/unarchive`),
        undefined,
        { toast: false },
      )
      .then((result) => result.data),
};
