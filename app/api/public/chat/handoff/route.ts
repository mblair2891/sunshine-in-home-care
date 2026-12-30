import { NextResponse } from "next/server";
import { z } from "zod";
import { recordHandoff } from "@/lib/chat-service";
import { guardPublicWrite, isSpam } from "@/lib/public-guard";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(10).max(30),
  email: z.string().trim().email().max(120).or(z.literal("")),
  company: z.string().optional(),
});

export async function POST(request: Request) {
  const blocked = guardPublicWrite(request, "chat-handoff", 10);
  if (blocked) return blocked;
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "The form could not be read." }, { status: 400 });
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Check your name and phone number." }, { status: 400 });
  if (isSpam(parsed.data.company || null)) return NextResponse.json({ ok: true });
  const digits = parsed.data.phone.replace(/\D/g, "");
  if (digits.length < 10) return NextResponse.json({ error: "Enter a 10-digit phone number." }, { status: 400 });
  await recordHandoff(parsed.data);
  return NextResponse.json({ ok: true });
}
