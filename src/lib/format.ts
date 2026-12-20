import { FALLBACK_ERROR_MESSAGE } from "./api";

/** Short, locale-aware date, e.g. "Dec 20, 2026". */
export function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Short date with time, e.g. "Dec 20, 2026, 09:30 AM". */
export function formatDateTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** The message from a thrown error, or the shared fallback. */
export function errorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : FALLBACK_ERROR_MESSAGE;
}
