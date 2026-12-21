import { NextResponse } from "next/server";
import { canEditKnowledge } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { user, response } = await requireRole(request, canEditKnowledge, "You cannot review chats.");
  if (!user) return response;
  const sessions = await prisma.chatSession.findMany({
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  return NextResponse.json({
    sessions: sessions.map((session) => ({
      id: session.id,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      handedOff: session.handedOff,
      visitorName: session.visitorName,
      preview: session.messages[0]?.content.slice(0, 160) || "",
    })),
  });
}
