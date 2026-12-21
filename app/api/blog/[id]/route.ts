import { NextResponse } from "next/server";
import { z } from "zod";
import { canEditFeatures } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { jsonError, requireRole } from "@/lib/http";
import { refreshPublishedSite } from "@/lib/refresh";

export const runtime = "nodejs";

const schema = z.object({
  title: z.string().trim().min(1).max(140),
  excerpt: z.string().trim().min(1).max(300),
  body: z.string().trim().min(1).max(20000),
  published: z.boolean(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireRole(request, canEditFeatures, "You cannot edit articles.");
  if (!user) return response;
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Add a title, a short summary, and the article.", 400);
  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) return jsonError("That article is no longer here.", 404);
  const post = await prisma.blogPost.update({ where: { id }, data: parsed.data });
  const warning = await refreshPublishedSite();
  return NextResponse.json({ post, warning });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireRole(request, canEditFeatures, "You cannot edit articles.");
  if (!user) return response;
  const { id } = await context.params;
  await prisma.blogPost.delete({ where: { id } }).catch(() => null);
  const warning = await refreshPublishedSite();
  return NextResponse.json({ ok: true, warning });
}
