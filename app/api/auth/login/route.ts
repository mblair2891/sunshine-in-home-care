import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { SESSION_COOKIE, signSession } from "@/lib/jwt";
import { rateLimit } from "@/lib/rate-limit";
import { sameOrigin } from "@/lib/session";

export const runtime = "nodejs";

let dummyHash = "";

async function fakeHash() {
  if (!dummyHash) dummyHash = await bcrypt.hash("sunshine-login-dummy", 12);
  return dummyHash;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("That request was blocked.", 403);
  const ip = (request.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  if (!rateLimit(`login:${ip}`, 8, 15 * 60 * 1000)) {
    return jsonError("Too many sign-in attempts. Wait a few minutes and try again.", 429);
  }

  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return jsonError("Enter your email and password.", 400);
  }

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  const ok = await bcrypt.compare(password, user?.passwordHash ?? (await fakeHash()));
  if (!user || !ok) return jsonError("Email or password is not correct.", 401);

  let token = "";
  try {
    token = await signSession(user);
  } catch {
    return jsonError("The server is missing AUTH_SECRET.", 500);
  }

  const response = NextResponse.json({
    user: { name: user.name, email: user.email, role: user.role },
  });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
