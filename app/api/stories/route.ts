import { NextResponse } from "next/server";
import { z } from "zod";
import { canEditFeatures } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { jsonError, requireRole } from "@/lib/http";
import { refreshPublishedSite } from "@/lib/refresh";

export const runtime = "nodejs";

const schema = z.object({
  title: z.string().trim().min(1).max(120),
  summary: z.string().trim().min(1).max(240),
  body: z.string().trim().min(1).max(4000),
  published: z.boolean(),
});

export async function GET(request: Request) {
  const { user, response } = await requireRole(request, canEditFeatures, "You cannot edit stories.");
  if (!user) return response;
  const stories = await prisma.caregiverStory.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return NextResponse.json({ stories });
}

export async function POST(request: Request) {
  const { user, response } = await requireRole(request, canEditFeatures, "You cannot edit stories.");
  if (!user) return response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Add a title, a short summary, and the story.", 400);
  const story = await prisma.caregiverStory.create({ data: parsed.data });
  const warning = await refreshPublishedSite();
  return NextResponse.json({ story, warning });
}
