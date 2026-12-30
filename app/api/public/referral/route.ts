import { NextResponse } from "next/server";
import { sendToCareSoftware } from "@/lib/care-software";
import { prisma } from "@/lib/db";
import { notifyOffice } from "@/lib/notify";
import { guardPublicWrite, isSpam } from "@/lib/public-guard";
import { getSettings } from "@/lib/settings-store";

export const runtime = "nodejs";

function value(form: FormData, key: string) {
  const found = form.get(key);
  return typeof found === "string" ? found.trim() : "";
}

export async function POST(request: Request) {
  const blocked = guardPublicWrite(request, "referral", 10);
  if (blocked) return blocked;
  let form: FormData | null = null;
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const json = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!json) return NextResponse.json({ error: "The form could not be read." }, { status: 400 });
    form = new FormData();
    for (const [key, item] of Object.entries(json)) form.set(key, String(item ?? ""));
  } else {
    form = await request.formData().catch(() => null);
  }
  if (!form) return NextResponse.json({ error: "The form could not be read." }, { status: 400 });
  if (isSpam(form.get("company"))) return NextResponse.json({ ok: true });
  const name = value(form, "name");
  const email = value(form, "email");
  const phone = value(form, "phone");
  const candidateName = value(form, "candidateName");
  const candidatePhone = value(form, "candidatePhone");
  const note = value(form, "message");
  if (!name || !email.includes("@") || phone.replace(/\D/g, "").length < 10 || !candidateName || candidatePhone.replace(/\D/g, "").length < 10) {
    return NextResponse.json({ error: "Enter your contact details and the person's name and phone." }, { status: 400 });
  }
  const detail = JSON.stringify({ candidateName, candidatePhone, note });
  const settings = (await getSettings()).settings;
  const inquiry = await prisma.inquiry.create({
    data: { kind: "referral", name, email, phone, detail },
  });
  await sendToCareSoftware("inquiry", inquiry.id);
  const mailed = await notifyOffice(
    settings,
    "referral.created",
    {
      to: settings.referralRecipients,
      subject: "Caregiver referral — Sunshine In Home Care",
      text: `From ${name} (${phone}, ${email})\nCandidate: ${candidateName}, ${candidatePhone}\n\n${note}`,
    },
    { id: inquiry.id, name, email, phone, candidateName, candidatePhone, note },
  );
  await prisma.inquiry.update({ where: { id: inquiry.id }, data: { emailSent: mailed.emailed, emailNote: mailed.note } });
  return NextResponse.json({ ok: true });
}
