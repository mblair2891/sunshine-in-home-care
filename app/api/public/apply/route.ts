import { NextResponse } from "next/server";
import { sendToCareSoftware } from "@/lib/care-software";
import { prisma } from "@/lib/db";
import { notifyOffice } from "@/lib/notify";
import { guardPublicWrite, isSpam } from "@/lib/public-guard";
import { getSettings } from "@/lib/settings-store";
import { readResume, saveResume, type Resume } from "@/lib/uploads";

export const runtime = "nodejs";

function value(form: FormData, key: string) {
  const found = form.get(key);
  return typeof found === "string" ? found.trim() : "";
}

export async function POST(request: Request) {
  const blocked = guardPublicWrite(request, "apply", 8);
  if (blocked) return blocked;
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "The application could not be read." }, { status: 400 });
  if (isSpam(form.get("company"))) return NextResponse.json({ ok: true });

  const name = value(form, "name");
  const email = value(form, "email");
  const phone = value(form, "phone");
  const address = value(form, "address");
  const city = value(form, "city");
  const experience = value(form, "experience");
  const coverLetter = value(form, "coverLetter") || value(form, "message");
  const availability = form
    .getAll("availability")
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .join(", ");
  const referenceNotes = [1, 2]
    .map((index) => {
      const person = value(form, `reference${index}Name`);
      const refPhone = value(form, `reference${index}Phone`);
      const relation = value(form, `reference${index}Relation`);
      if (!person && !refPhone) return "";
      return `${person} (${relation || "reference"}) ${refPhone}`;
    })
    .filter(Boolean)
    .join("\n");
  const screening = {
    workAuthorized: value(form, "workAuthorized"),
    transportation: value(form, "transportation"),
    backgroundCheck: value(form, "backgroundCheck"),
    driversLicense: value(form, "driversLicense"),
    cpr: value(form, "cpr"),
    transfers: value(form, "transfers"),
  };
  if (!name || !email.includes("@") || phone.replace(/\D/g, "").length < 10 || !city) {
    return NextResponse.json({ error: "Enter your name, city, email, and a 10-digit phone number." }, { status: 400 });
  }
  if (!availability) {
    return NextResponse.json({ error: "Choose at least one time of day you can work." }, { status: 400 });
  }
  if (screening.backgroundCheck !== "yes" || screening.workAuthorized !== "yes") {
    return NextResponse.json({ error: "Sunshine can only continue applications that allow a background check and confirm work authorization." }, { status: 400 });
  }
  // A resume is optional. A browser sends an empty file when none was chosen.
  const attached = form.get("resume");
  let resume: Resume | null = null;
  if (attached instanceof File && attached.size > 0) {
    const read = await readResume(attached);
    if (!read.ok) return NextResponse.json({ error: read.error }, { status: 400 });
    resume = read.resume;
  }

  let savedId = "";
  try {
    const settings = (await getSettings()).settings;
    const application = await prisma.jobApplication.create({
      data: {
        name,
        email,
        phone,
        address,
        city,
        preferredOffice: value(form, "preferredOffice"),
        experience,
        certifications: value(form, "certifications"),
        licenses: value(form, "licenses"),
        availability,
        referenceNotes,
        coverLetter,
        screening: JSON.stringify(screening),
        resumeName: resume?.name ?? "",
      },
    });
    savedId = application.id;
    if (resume) await saveResume(application.id, resume);
    const mailed = await notifyOffice(
      settings,
      "application.created",
      {
        to: settings.applicationRecipients,
        subject: `Caregiver application — ${name}`,
        text: [
          name,
          email,
          phone,
          [address, city].filter(Boolean).join(", "),
          `Office: ${value(form, "preferredOffice")}`,
          `Availability: ${availability}`,
          "",
          `Experience: ${experience || "not given"}`,
          "",
          `Why Sunshine: ${coverLetter || "not given"}`,
          "",
          `References:\n${referenceNotes || "none listed"}`,
          "",
          `Resume: ${resume?.name ?? "none"}`,
        ].join("\n"),
        attachments: resume ? [{ filename: resume.name, content: resume.bytes }] : undefined,
      },
      {
        id: application.id,
        name,
        email,
        phone,
        city,
        availability,
        resumeOnFile: Boolean(resume),
      },
    );
    await prisma.jobApplication.update({
      where: { id: application.id },
      data: { emailSent: mailed.emailed, emailNote: mailed.note },
    });
    await sendToCareSoftware("application", application.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    // The applicant is told to call, so do not leave half an application behind.
    if (savedId) await prisma.jobApplication.delete({ where: { id: savedId } }).catch(() => undefined);
    console.error(error);
    return NextResponse.json({ error: "The application could not be saved. Please call the office." }, { status: 500 });
  }
}
