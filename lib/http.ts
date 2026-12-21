import { NextResponse } from "next/server";
import { canEditContent, canManageUsers } from "./content-policy";
import { getCurrentUser, sameOrigin, type CurrentUser } from "./session";

export function jsonError(error: string, status: number, fieldErrors: Record<string, string> = {}) {
  return NextResponse.json({ error, fieldErrors }, { status });
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) return { user: null, response: jsonError("Sign in required.", 401) };
  return { user, response: null };
}

export async function requireEditor(request: Request) {
  if (!sameOrigin(request)) return { user: null, response: jsonError("That request was blocked.", 403) };
  const result = await requireUser();
  if (!result.user) return result;
  if (!canEditContent(result.user.role)) {
    return { user: null, response: jsonError("You have read-only access.", 403) };
  }
  return result;
}

export async function requireAdmin(request: Request) {
  if (!sameOrigin(request)) return { user: null, response: jsonError("That request was blocked.", 403) };
  const result = await requireUser();
  if (!result.user) return result;
  if (!canManageUsers(result.user.role)) {
    return { user: null, response: jsonError("Only an admin can manage users.", 403) };
  }
  return result as { user: CurrentUser; response: null };
}

export async function requireRole(request: Request, allowed: (role: string) => boolean, message: string) {
  if (!sameOrigin(request)) return { user: null, response: jsonError("That request was blocked.", 403) };
  const result = await requireUser();
  if (!result.user) return result;
  if (!allowed(result.user.role)) return { user: null, response: jsonError(message, 403) };
  return result;
}
