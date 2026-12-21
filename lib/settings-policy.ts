import { z } from "zod";
import {
  defaultBenefits,
  defaultCareers,
  defaultChatbot,
  defaultFeatures,
  defaultIntegrations,
  defaultPricing,
  defaultReferral,
  FEATURE_KEYS,
  type FeatureFlags,
} from "./site-defaults";

const emailList = z.array(z.string().trim().email("Enter a valid email").max(120)).max(8);
const optionalHttps = z
  .string()
  .trim()
  .max(300)
  .refine((value) => value === "" || /^https:\/\/[^\s]+$/i.test(value), "Use an https link or leave this blank");

export const settingsSchema = z.object({
  features: z.object({
    consultationForm: z.boolean(),
    serviceAreas: z.boolean(),
    testimonials: z.boolean(),
    howItWorks: z.boolean(),
    pricing: z.boolean(),
    blog: z.boolean(),
    careers: z.boolean(),
    benefits: z.boolean(),
    caregiverStories: z.boolean(),
    referralProgram: z.boolean(),
    chatbot: z.boolean(),
    prominentCtas: z.boolean(),
  }),
  applicationRecipients: emailList,
  consultationRecipients: emailList,
  referralRecipients: emailList,
  chatbot: z.object({
    enabled: z.boolean(),
    greeting: z.string().trim().min(1).max(400),
    handoffEmail: z.string().trim().email("Enter a valid email").max(120),
    handoffPhone: z
      .string()
      .trim()
      .max(30)
      .refine(
        (value) => value === "" || /^(?:\+?1[\s.-]*)?(?:\(?\d{3}\)?[\s.-]*)\d{3}[\s.-]*\d{4}$/.test(value),
        "Enter a 10-digit phone number",
      ),
  }),
  pricing: z.object({
    title: z.string().trim().min(1).max(120),
    body: z.string().trim().min(1).max(2000),
  }),
  benefits: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        body: z.string().trim().min(1).max(400),
      }),
    )
    .max(8),
  referral: z.object({
    title: z.string().trim().min(1).max(120),
    body: z.string().trim().min(1).max(1200),
  }),
  careers: z.object({
    headline: z.string().trim().max(140),
    lede: z.string().trim().max(500),
    why: z.string().trim().max(2000),
  }),
  integrations: z.object({
    webhookUrl: optionalHttps,
    atsWebhookUrl: optionalHttps,
    marketingWebhookUrl: optionalHttps,
    calendlyUrl: z
      .string()
      .trim()
      .max(300)
      .refine(
        (value) => value === "" || /^https:\/\/(www\.)?(calendly\.com|cal\.com)\//i.test(value),
        "Use a calendly.com or cal.com link, or leave this blank",
      ),
    analyticsId: z
      .string()
      .trim()
      .max(32)
      .refine((value) => value === "" || /^G-[A-Z0-9]+$/.test(value), "Use a Google tag such as G-XXXX, or leave this blank"),
    llmBaseUrl: z
      .string()
      .trim()
      .max(200)
      .refine((value) => value === "" || /^https:\/\/[^\s]+$/i.test(value), "Use an https address"),
    llmModel: z.string().trim().max(80),
    llmApiKeyEnc: z.string().max(2000),
  }),
});

export type SiteSettings = z.infer<typeof settingsSchema>;

const patchSchema = settingsSchema.deepPartial();

export function defaultSettings(): SiteSettings {
  const email = ["sunshine.inhomecare07@outlook.com"];
  return {
    features: { ...defaultFeatures },
    applicationRecipients: email,
    consultationRecipients: email,
    referralRecipients: email,
    chatbot: { ...defaultChatbot },
    pricing: { ...defaultPricing },
    benefits: defaultBenefits.map((item) => ({ ...item })),
    referral: { ...defaultReferral },
    careers: { ...defaultCareers },
    integrations: { ...defaultIntegrations },
  };
}

export function readSettings(raw: string): SiteSettings {
  const parsed = settingsSchema.safeParse(JSON.parse(raw));
  if (parsed.success) return parsed.data;
  return defaultSettings();
}

function lowerEmails(list: string[]) {
  return list.map((email) => email.toLowerCase());
}

export type SettingsResult =
  | { ok: true; settings: SiteSettings }
  | { ok: false; error: string; fieldErrors: Record<string, string> };

function flatten(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

export function applySettingsUpdate(current: SiteSettings, incoming: unknown, role: string): SettingsResult {
  if (role !== "ADMIN" && role !== "MANAGER") {
    return { ok: false, error: "You have read-only access.", fieldErrors: {} };
  }
  const parsed = patchSchema.safeParse(incoming);
  if (!parsed.success) {
    return { ok: false, error: "Some fields need a correction.", fieldErrors: flatten(parsed.error) };
  }
  const submitted = parsed.data;
  const next: SiteSettings = structuredClone(current);

  if (submitted.features) {
    const features: FeatureFlags = { ...next.features };
    for (const key of FEATURE_KEYS) {
      if (typeof submitted.features[key] === "boolean") features[key] = submitted.features[key];
    }
    if (role !== "ADMIN") features.chatbot = current.features.chatbot;
    next.features = features;
  }
  if (submitted.pricing) {
    next.pricing = {
      title: submitted.pricing.title ?? next.pricing.title,
      body: submitted.pricing.body ?? next.pricing.body,
    };
  }
  if (submitted.benefits) {
    next.benefits = submitted.benefits.map((item) => ({
      title: item.title ?? "",
      body: item.body ?? "",
    }));
  }
  if (submitted.referral) {
    next.referral = {
      title: submitted.referral.title ?? next.referral.title,
      body: submitted.referral.body ?? next.referral.body,
    };
  }
  if (submitted.careers) {
    next.careers = {
      headline: submitted.careers.headline ?? next.careers.headline,
      lede: submitted.careers.lede ?? next.careers.lede,
      why: submitted.careers.why ?? next.careers.why,
    };
  }

  if (role === "ADMIN") {
    if (submitted.applicationRecipients) next.applicationRecipients = lowerEmails(submitted.applicationRecipients);
    if (submitted.consultationRecipients) next.consultationRecipients = lowerEmails(submitted.consultationRecipients);
    if (submitted.referralRecipients) next.referralRecipients = lowerEmails(submitted.referralRecipients);
    if (submitted.chatbot) {
      next.chatbot = {
        enabled: submitted.chatbot.enabled ?? next.chatbot.enabled,
        greeting: submitted.chatbot.greeting ?? next.chatbot.greeting,
        handoffEmail: submitted.chatbot.handoffEmail ?? next.chatbot.handoffEmail,
        handoffPhone: submitted.chatbot.handoffPhone ?? next.chatbot.handoffPhone,
      };
      next.features.chatbot = next.chatbot.enabled;
    }
    if (submitted.integrations) {
      const incoming = submitted.integrations;
      next.integrations = {
        webhookUrl: incoming.webhookUrl ?? next.integrations.webhookUrl,
        atsWebhookUrl: incoming.atsWebhookUrl ?? next.integrations.atsWebhookUrl,
        marketingWebhookUrl: incoming.marketingWebhookUrl ?? next.integrations.marketingWebhookUrl,
        calendlyUrl: incoming.calendlyUrl ?? next.integrations.calendlyUrl,
        analyticsId: incoming.analyticsId ?? next.integrations.analyticsId,
        llmBaseUrl: incoming.llmBaseUrl || defaultIntegrations.llmBaseUrl,
        llmModel: incoming.llmModel || defaultIntegrations.llmModel,
        llmApiKeyEnc: incoming.llmApiKeyEnc ?? next.integrations.llmApiKeyEnc,
      };
    }
  }

  const checked = settingsSchema.safeParse(next);
  if (!checked.success) {
    return { ok: false, error: "Some fields need a correction.", fieldErrors: flatten(checked.error) };
  }
  return { ok: true, settings: checked.data };
}

export type PublicSettings = Omit<SiteSettings, "integrations"> & {
  integrations: Omit<SiteSettings["integrations"], "llmApiKeyEnc"> & {
    llmApiKeySet: boolean;
    llmApiKeyLast4: string;
  };
};

export function toPublicSettings(settings: SiteSettings, role: string, last4: string): PublicSettings | Record<string, unknown> {
  const integrations = {
    webhookUrl: settings.integrations.webhookUrl,
    atsWebhookUrl: settings.integrations.atsWebhookUrl,
    marketingWebhookUrl: settings.integrations.marketingWebhookUrl,
    calendlyUrl: settings.integrations.calendlyUrl,
    analyticsId: settings.integrations.analyticsId,
    llmBaseUrl: settings.integrations.llmBaseUrl,
    llmModel: settings.integrations.llmModel,
    llmApiKeySet: Boolean(settings.integrations.llmApiKeyEnc),
    llmApiKeyLast4: last4,
  };
  if (role === "ADMIN") {
    return { ...settings, integrations };
  }
  return {
    features: settings.features,
    pricing: settings.pricing,
    benefits: settings.benefits,
    referral: settings.referral,
    careers: settings.careers,
    chatbot: {
      enabled: settings.features.chatbot,
      greeting: settings.chatbot.greeting,
      handoffPhone: settings.chatbot.handoffPhone,
      handoffEmail: "",
    },
  };
}
