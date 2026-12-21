import { NextResponse } from "next/server";
import { recordFeedback } from "@/lib/chat-service";
import { guardPublicWrite } from "@/lib/public-guard";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = guardPublicWrite(request, "chat-feedback", 30);
  if (blocked) return blocked;
  let body: { sessionId?: unknown; messageId?: unknown; helpful?: unknown; correction?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The note could not be read." }, { status: 400 });
  }
  if (typeof body.sessionId !== "string" || typeof body.messageId !== "string") {
    return NextResponse.json({ error: "That message could not be found." }, { status: 400 });
  }
  const correction = typeof body.correction === "string" ? body.correction.trim().slice(0, 2000) : "";
  const result = await recordFeedback(body.sessionId, body.messageId, body.helpful === true, correction);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 404 });
  return NextResponse.json({ ok: true });
}
