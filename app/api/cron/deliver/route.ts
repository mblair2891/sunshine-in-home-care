import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { sendWaiting } from "@/lib/care-software";
import { target } from "@/lib/care-software-policy";

export const runtime = "nodejs";

// Called by the schedule in worker.js, which has the same key.
export async function POST(request: Request) {
  const key = Buffer.from(target()?.key ?? "");
  const given = Buffer.from(request.headers.get("x-care-key") ?? "");
  if (!key.length || key.length !== given.length || !timingSafeEqual(key, given)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(await sendWaiting());
}
