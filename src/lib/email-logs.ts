import { api } from "./api";
import type {
  EmailLogList,
  EmailLogRecord,
  EmailLogStatus,
  EmailLogType,
} from "./email-log-validation";

export type { EmailLogRecord, EmailLogList, EmailLogStatus, EmailLogType };

export type EmailLogListFilters = {
  status?: EmailLogStatus;
  search?: string;
  signal?: AbortSignal;
};

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") =>
  `${window.location.origin}/api/admin/email-logs${path}`;

export const emailLogApi = {
  list: (page = 1, limit = 10, filters: EmailLogListFilters = {}) => {
    const query = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filters.status) query.set("status", filters.status);
    if (filters.search) query.set("search", filters.search);
    return api
      .get<EmailLogList>(endpoint(`?${query}`), { signal: filters.signal })
      .then((result) => result.data);
  },
};

export const EMAIL_TYPE_LABELS: Record<EmailLogType, string> = {
  ADMIN_INVITE: "Admin invite",
  PASSWORD_RESET_ADMIN: "Password reset (admin)",
  PASSWORD_RESET_CUSTOMER: "Password reset (customer)",
  ORDER_DELIVERED: "Order delivered",
  EXPIRY_REMINDER: "Expiry reminder",
};
