import { NextResponse } from "next/server";
import { z } from "zod";
import { canEditKnowledge } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { jsonError, requireRole } from "@/lib/http";

export const runtime = "nodejs";

const schema = z.object({
  question: z.string().trim().min(8).max(300),
  answer: z.string().trim().min(8).max(2000),
});

export async function GET(request: Request) {
  const { user, response } = await requireRole(request, canEditKnowledge, "You cannot edit the assistant.");
  if (!user) return response;
  const entries = await prisma.knowledgeEntry.findMany({ orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ entries });
}

export async function POST(request: Request) {
  const { user, response } = await requireRole(request, canEditKnowledge, "You cannot edit the assistant.");
  if (!user) return response;
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("Write a full question and answer.", 400);
  const entry = await prisma.knowledgeEntry.create({
    data: { ...parsed.data, status: "approved", source: "admin" },
  });
  return NextResponse.json({ entry });
}
