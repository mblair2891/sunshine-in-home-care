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
  const blocked = guardPublicWrite(request, "consultation", 12);
  if (blocked) return blocked;
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const json = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!json) return NextResponse.json({ error: "The form could not be read." }, { status: 400 });
    const data = new FormData();
    for (const [key, item] of Object.entries(json)) data.set(key, String(item ?? ""));
    return saveConsultation(data);
  }
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "The form could not be read." }, { status: 400 });
  return saveConsultation(form);
}

async function saveConsultation(form: FormData) {
  if (isSpam(form.get("company"))) return NextResponse.json({ ok: true });
  const name = value(form, "name");
  const email = value(form, "email");
  const phone = value(form, "phone");
  if (!name || (email && !email.includes("@")) || phone.replace(/\D/g, "").length < 10) {
    return NextResponse.json({ error: "Enter your name and a 10-digit phone number. Check the email if you added one." }, { status: 400 });
  }
  // Contact details only. Anything else a caller posts is ignored, so care needs are never saved here.
  const detail = JSON.stringify({ office: value(form, "office").slice(0, 80) });
  const settings = (await getSettings()).settings;
  const inquiry = await prisma.inquiry.create({
    data: { kind: "consultation", name, email, phone, detail },
  });
  await sendToCareSoftware("inquiry", inquiry.id);
  const mailed = await notifyOffice(
    settings,
    "consultation.created",
    {
      to: settings.consultationRecipients,
      subject: "Consultation request — Sunshine In Home Care",
      text: [
        name,
        phone,
        email || "No email given",
        "",
        `Office: ${value(form, "office")}`,
      ].join("\n"),
    },
    { id: inquiry.id, name, email, phone, detail: JSON.parse(detail) },
  );
  await prisma.inquiry.update({ where: { id: inquiry.id }, data: { emailSent: mailed.emailed, emailNote: mailed.note } });
  return NextResponse.json({ ok: true });
}
