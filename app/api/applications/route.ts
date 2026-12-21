import { NextResponse } from "next/server";
import { canViewApplications } from "@/lib/content-policy";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { user, response } = await requireRole(request, canViewApplications, "You cannot view applications.");
  if (!user) return response;
  const status = new URL(request.url).searchParams.get("status");
  const applications = await prisma.jobApplication.findMany({
    where: status && status !== "all" ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({
    applications: applications.map((item) => ({
      id: item.id,
      createdAt: item.createdAt,
      status: item.status,
      name: item.name,
      email: item.email,
      phone: item.phone,
      address: item.address,
      city: item.city,
      preferredOffice: item.preferredOffice,
      experience: item.experience,
      certifications: item.certifications,
      licenses: item.licenses,
      availability: item.availability,
      referenceNotes: item.referenceNotes,
      coverLetter: item.coverLetter,
      screening: item.screening,
      resumeName: item.resumeName,
      hasResume: Boolean(item.resumePath),
      emailSent: item.emailSent,
      emailNote: item.emailNote,
      notes: item.notes,
    })),
  });
}
