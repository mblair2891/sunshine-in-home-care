import { cookies } from "next/headers";
import { prisma } from "./db";
import { SESSION_COOKIE, readSession } from "./jwt";
import type { Role } from "./content-policy";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const jar = await cookies();
  const claims = await readSession(jar.get(SESSION_COOKIE)?.value);
  if (!claims) return null;
  const user = await prisma.user.findUnique({ where: { id: claims.sub } });
  if (!user) return null;
  if (user.role !== "ADMIN" && user.role !== "MANAGER" && user.role !== "STAFF" && user.role !== "VIEWER") {
    return null;
  }
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
