import { api } from "./api";
import type {
  EmailLogList,
  EmailLogRecord,
  EmailLogType,
} from "./email-log-validation";

export type { EmailLogRecord, EmailLogList, EmailLogType };

// Same-origin route handlers add the admin session token, which is http-only.
const endpoint = (path = "") =>
  `${window.location.origin}/api/admin/email-logs${path}`;

export const emailLogApi = {
  list: (page = 1, limit = 10, signal?: AbortSignal) =>
    api
      .get<EmailLogList>(endpoint(`?page=${page}&limit=${limit}`), { signal })
      .then((result) => result.data),
};

export const EMAIL_TYPE_LABELS: Record<EmailLogType, string> = {
  ADMIN_INVITE: "Admin invite",
  PASSWORD_RESET_ADMIN: "Password reset (admin)",
  PASSWORD_RESET_CUSTOMER: "Password reset (customer)",
};
