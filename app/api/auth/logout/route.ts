import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { SESSION_COOKIE } from "@/lib/jwt";
import { sameOrigin } from "@/lib/session";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("That request was blocked.", 403);
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
