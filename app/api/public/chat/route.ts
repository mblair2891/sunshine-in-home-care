import { NextResponse } from "next/server";
import { answerVisitor } from "@/lib/chat-service";
import { guardPublicWrite, isSpam } from "@/lib/public-guard";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = guardPublicWrite(request, "chat", 40);
  if (blocked) return blocked;
  let body: { message?: unknown; sessionId?: unknown; company?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The message could not be read." }, { status: 400 });
  }
  if (isSpam(typeof body.company === "string" ? body.company : null)) {
    return NextResponse.json({ ok: true, reply: "Thank you.", handoff: false, sessionId: "", messageId: "" });
  }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message.length < 2 || message.length > 1000) {
    return NextResponse.json({ error: "Enter a question in a sentence or two." }, { status: 400 });
  }
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : null;
  const result = await answerVisitor(sessionId, message);
  return NextResponse.json(result);
}
