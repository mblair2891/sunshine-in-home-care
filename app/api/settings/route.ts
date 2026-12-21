import { NextResponse } from "next/server";
import { canEditFeatures, canManageSettings } from "@/lib/content-policy";
import { jsonError, requireRole } from "@/lib/http";
import { refreshPublishedSite } from "@/lib/refresh";
import { encryptSecret, secretLast4 } from "@/lib/secrets";
import { applySettingsUpdate } from "@/lib/settings-policy";
import { getSettings, saveSettings } from "@/lib/settings-store";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { user, response } = await requireRole(request, canEditFeatures, "You cannot open these settings.");
  if (!user) return response;
  const stored = await getSettings();
  const { toPublicSettings } = await import("@/lib/settings-policy");
  return NextResponse.json({
    settings: toPublicSettings(stored.settings, user.role, secretLast4(stored.settings.integrations.llmApiKeyEnc)),
    updatedAt: stored.updatedAt,
    role: user.role,
  });
}

export async function PUT(request: Request) {
  const { user, response } = await requireRole(request, canEditFeatures, "You cannot change these settings.");
  if (!user) return response;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("The form could not be read.", 400);
  const current = await getSettings();
  if (user.role === "ADMIN" && body.integrations && typeof body.integrations === "object") {
    const integrations = body.integrations as Record<string, unknown>;
    const typed = typeof integrations.llmApiKey === "string" ? integrations.llmApiKey.trim() : "";
    if (integrations.clearLlmApiKey === true) integrations.llmApiKeyEnc = "";
    else if (typed) integrations.llmApiKeyEnc = encryptSecret(typed);
    else integrations.llmApiKeyEnc = current.settings.integrations.llmApiKeyEnc;
    delete integrations.llmApiKey;
    delete integrations.clearLlmApiKey;
  }
  const result = applySettingsUpdate(current.settings, body, user.role);
  if (!result.ok) return jsonError(result.error, 400, result.fieldErrors);
  if (!canManageSettings(user.role)) {
    result.settings.integrations = current.settings.integrations;
    result.settings.applicationRecipients = current.settings.applicationRecipients;
    result.settings.consultationRecipients = current.settings.consultationRecipients;
    result.settings.referralRecipients = current.settings.referralRecipients;
    result.settings.chatbot = current.settings.chatbot;
    result.settings.features.chatbot = current.settings.features.chatbot;
  }
  const saved = await saveSettings(result.settings, user.email);
  const warning = await refreshPublishedSite();
  const { toPublicSettings } = await import("@/lib/settings-policy");
  return NextResponse.json({
    settings: toPublicSettings(saved.settings, user.role, secretLast4(saved.settings.integrations.llmApiKeyEnc)),
    updatedAt: saved.updatedAt,
    role: user.role,
    warning,
  });
}
