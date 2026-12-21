import { NextResponse } from "next/server";
import { z } from "zod";
import { canEditKnowledge } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { jsonError, requireRole } from "@/lib/http";

export const runtime = "nodejs";

const schema = z.object({
  question: z.string().trim().min(8).max(300).optional(),
  answer: z.string().trim().min(8).max(2000).optional(),
  status: z.enum(["approved", "pending"]).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireRole(request, canEditKnowledge, "You cannot edit the assistant.");
  if (!user) return response;
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("The answer needs a full question and response.", 400);
  const existing = await prisma.knowledgeEntry.findUnique({ where: { id } });
  if (!existing) return jsonError("That answer is no longer here.", 404);
  const answer = parsed.data.answer ?? existing.answer;
  if ((parsed.data.status === "approved" || existing.status === "approved") && answer.trim().length < 8) {
    return jsonError("Write the correct answer before approving it.", 400);
  }
  const entry = await prisma.knowledgeEntry.update({ where: { id }, data: parsed.data });
  return NextResponse.json({ entry });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireRole(request, canEditKnowledge, "You cannot edit the assistant.");
  if (!user) return response;
  const { id } = await context.params;
  await prisma.knowledgeEntry.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
