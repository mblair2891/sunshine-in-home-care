import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, readSession } from "./lib/jwt";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/admin")) return NextResponse.next();

  let claims = null;
  try {
    claims = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
  } catch {
    claims = null;
  }

  const login = pathname === "/admin/login";
  if (login) {
    if (claims) return NextResponse.redirect(new URL("/admin", request.url));
    return NextResponse.next();
  }
  if (!claims) return NextResponse.redirect(new URL("/admin/login", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
