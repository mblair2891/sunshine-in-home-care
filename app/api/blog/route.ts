import { NextResponse } from "next/server";
import { z } from "zod";
import { canEditFeatures } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { jsonError, requireRole } from "@/lib/http";
import { refreshPublishedSite } from "@/lib/refresh";
import { slugify } from "@/lib/slug";

export const runtime = "nodejs";

const schema = z.object({
  title: z.string().trim().min(1).max(140),
  excerpt: z.string().trim().min(1).max(300),
  body: z.string().trim().min(1).max(20000),
  published: z.boolean(),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).max(80).optional(),
});

export async function GET(request: Request) {
  const { user, response } = await requireRole(request, canEditFeatures, "You cannot edit articles.");
  if (!user) return response;
  const posts = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  const { user, response } = await requireRole(request, canEditFeatures, "You cannot edit articles.");
  if (!user) return response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Add a title, a short summary, and the article.", 400);
  const slug = parsed.data.slug || slugify(parsed.data.title);
  const taken = await prisma.blogPost.findUnique({ where: { slug } });
  const finalSlug = taken ? `${slug}-${Date.now().toString().slice(-4)}` : slug;
  const post = await prisma.blogPost.create({ data: { ...parsed.data, slug: finalSlug } });
  const warning = await refreshPublishedSite();
  return NextResponse.json({ post, warning });
}
