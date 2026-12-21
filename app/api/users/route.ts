import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isRole } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { jsonError, requireAdmin, requireUser } from "@/lib/http";

export const runtime = "nodejs";

const createSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(120),
  password: z.string().min(10).max(200),
  role: z.string().refine(isRole, "Choose a role"),
});

function publicUser(user: { id: string; name: string; email: string; role: string; createdAt: Date }) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  if (user.role !== "ADMIN") return jsonError("Only an admin can manage users.", 403);
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json({ users: users.map(publicUser) });
}

export async function POST(request: Request) {
  const { user, response } = await requireAdmin(request);
  if (!user) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Check the name, email, password, and role.", 400);
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return jsonError("That email already has an account.", 409);

  const created = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      role: parsed.data.role,
      passwordHash: await bcrypt.hash(parsed.data.password, 12),
    },
  });
  return NextResponse.json({ user: publicUser(created) }, { status: 201 });
}
