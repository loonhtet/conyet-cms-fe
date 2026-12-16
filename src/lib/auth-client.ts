import { api } from "./api";

export function submitAuth(operation: string, values: object) {
  // Auth screens surface the error inline; opt out of the global error toast.
  return api.post<null>(
    `${window.location.origin}/api/admin/auth/${operation}`, values, { toast: false, silentError: true },
  );
}

export function authErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to complete the request. Please try again.";
}
