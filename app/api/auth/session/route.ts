import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response ?? jsonError("Sign in required.", 401);
  return NextResponse.json({ user });
}
