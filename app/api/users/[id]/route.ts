import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isRole } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { jsonError, requireAdmin } from "@/lib/http";

export const runtime = "nodejs";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  role: z.string().refine(isRole, "Choose a role").optional(),
  password: z.string().min(10).max(200).optional(),
});

async function lastAdminGuard(userId: string, nextRole?: string) {
  const current = await prisma.user.findUnique({ where: { id: userId } });
  if (!current) return "That user was not found.";
  if (current.role !== "ADMIN") return "";
  if (nextRole === undefined || nextRole === "ADMIN") return "";
  const admins = await prisma.user.count({ where: { role: "ADMIN" } });
  if (admins <= 1) return "Keep at least one admin account.";
  return "";
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireAdmin(request);
  if (!user) return response;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return jsonError("Check the name, role, and password.", 400);

  const guard = await lastAdminGuard(id, parsed.data.role);
  if (guard === "That user was not found.") return jsonError(guard, 404);
  if (guard) return jsonError(guard, 400);

  const updated = await prisma.user.update({
    where: { id },
    data: {
      name: parsed.data.name,
      role: parsed.data.role,
      passwordHash: parsed.data.password ? await bcrypt.hash(parsed.data.password, 12) : undefined,
    },
  });
  return NextResponse.json({
    user: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
    },
  });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireAdmin(request);
  if (!user) return response;
  const { id } = await context.params;
  if (id === user.id) return jsonError("You cannot remove the account you are using.", 400);

  const guard = await lastAdminGuard(id, "VIEWER");
  if (guard === "That user was not found.") return jsonError(guard, 404);
  if (guard) return jsonError(guard, 400);

  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
