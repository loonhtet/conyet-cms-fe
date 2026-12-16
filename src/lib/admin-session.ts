import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminApiError, adminRequest, SESSION_COOKIE } from "./admin-api";

// Use in Route Handlers and Server Actions, where rejected cookies can be cleared.
export async function authenticatedAdminRequest<T>(path: string, init?: RequestInit) {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");
  try {
    return await adminRequest<T>(path, init, token);
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 401) {
      jar.delete(SESSION_COOKIE);
      redirect("/login");
    }
    throw error;
  }
}
