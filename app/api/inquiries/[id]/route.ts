import { NextResponse } from "next/server";
import { canReviewApplications } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { jsonError, requireRole } from "@/lib/http";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireRole(request, canReviewApplications, "You can view these messages but not change them.");
  if (!user) return response;
  const { id } = await context.params;
  let body: { status?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonError("The update could not be read.", 400);
  }
  if (body.status !== "new" && body.status !== "reviewed") return jsonError("Choose new or reviewed.", 400);
  const existing = await prisma.inquiry.findUnique({ where: { id } });
  if (!existing) return jsonError("That message is no longer here.", 404);
  const saved = await prisma.inquiry.update({ where: { id }, data: { status: body.status } });
  return NextResponse.json({ id: saved.id, status: saved.status });
}
