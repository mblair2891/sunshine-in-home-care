import { NextResponse } from "next/server";
import { canEditKnowledge } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { jsonError, requireRole } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireRole(request, canEditKnowledge, "You cannot review chats.");
  if (!user) return response;
  const { id } = await context.params;
  const session = await prisma.chatSession.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!session) return jsonError("That conversation is no longer here.", 404);
  return NextResponse.json({ session });
}
