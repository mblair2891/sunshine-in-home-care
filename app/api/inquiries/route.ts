import { NextResponse } from "next/server";
import { canViewApplications } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { user, response } = await requireRole(request, canViewApplications, "You cannot view these messages.");
  if (!user) return response;
  const kind = new URL(request.url).searchParams.get("kind");
  const inquiries = await prisma.inquiry.findMany({
    where: kind && kind !== "all" ? { kind } : undefined,
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ inquiries });
}
