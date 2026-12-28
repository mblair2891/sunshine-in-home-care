import type { SiteSettings } from "./settings-policy";

type Mail = {
  to: string[];
  subject: string;
  text: string;
  attachments?: { filename: string; content: Buffer }[];
};

export type NotifyResult = { emailed: boolean; note: string };

export async function notifyOffice(
  settings: SiteSettings,
  event: string,
  mail: Mail,
  webhookPayload: Record<string, unknown>,
): Promise<NotifyResult> {
  const hooks = [
    settings.integrations.webhookUrl,
    event.startsWith("application") ? settings.integrations.atsWebhookUrl : "",
    event.startsWith("consultation") || event.startsWith("referral") ? settings.integrations.marketingWebhookUrl : "",
  ].filter(Boolean);
  await Promise.all(hooks.map((url) => postHook(url, { event, ...webhookPayload })));
  if (!mail.to.length) return { emailed: false, note: "No email recipients are configured." };
  const host = process.env.SMTP_HOST?.trim();
  if (!host) return { emailed: false, note: "Saved. Email is off until SMTP_HOST is set." };
  try {
    const nodemailer = await import("nodemailer");
    const transport = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" }
        : undefined,
    });
    await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: mail.to.join(", "),
      replyTo: typeof webhookPayload.email === "string" && webhookPayload.email ? webhookPayload.email : undefined,
      subject: mail.subject,
      text: mail.text,
      attachments: mail.attachments,
    });
    return { emailed: true, note: "" };
  } catch (error) {
    console.error("Email failed", error instanceof Error ? error.message : "error");
    return { emailed: false, note: "Saved. The email could not be sent." };
  }
}

async function postHook(url: string, payload: Record<string, unknown>) {
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
  } catch (error) {
    console.error("Webhook failed", error instanceof Error ? error.message : "error");
  }
}
