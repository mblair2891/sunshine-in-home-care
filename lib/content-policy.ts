import { z } from "zod";

export const ROLES = ["ADMIN", "MANAGER", "STAFF", "VIEWER"] as const;
export type Role = (typeof ROLES)[number];

export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

const phonePattern = /^(?:\+?1[\s.-]*)?(?:\(?\d{3}\)?[\s.-]*)\d{3}[\s.-]*\d{4}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const zipPattern = /^\d{5}(?:-\d{4})?$/;

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max);

export const officeSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, "Use lowercase letters and dashes"),
  city: text(60),
  street: text(120),
  region: z.string().trim().length(2),
  zip: z.string().trim().regex(zipPattern, "Use a 5-digit ZIP code"),
  phone: z.string().trim().regex(phonePattern, "Enter a 10-digit phone number"),
  tel: z.string().trim().optional().default(""),
  fax: z.string().trim().regex(phonePattern, "Enter a 10-digit fax number"),
  county: optionalText(80).optional().default(""),
  communities: optionalText(400).optional().default(""),
  intro: optionalText(600).optional().default(""),
});

export const serviceSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]+$/),
  name: text(80),
  nav: text(80),
  description: text(500),
  lead: text(1000),
});

export const testimonialSchema = z.object({
  quote: text(800),
  attribution: text(160),
});

export const hoursDaySchema = z
  .object({
    day: z.enum(WEEKDAYS),
    closed: z.boolean(),
    open: z.string().trim(),
    close: z.string().trim(),
  })
  .superRefine((day, ctx) => {
    if (day.closed) return;
    if (!timePattern.test(day.open)) {
      ctx.addIssue({ code: "custom", path: ["open"], message: "Use a time like 09:00" });
    }
    if (!timePattern.test(day.close)) {
      ctx.addIssue({ code: "custom", path: ["close"], message: "Use a time like 17:00" });
    }
  });

export const contentSchema = z.object({
  businessName: text(80),
  email: z.string().trim().email("Enter a valid email").max(120),
  tagline: text(180),
  heroTitle: text(140),
  heroLede: text(800),
  contactLede: text(500),
  hoursSummary: text(180),
  hours: z.array(hoursDaySchema).length(7),
  emergencyContactName: optionalText(80),
  emergencyContactPhone: z.string().trim().max(30),
  offices: z.array(officeSchema).min(1).max(6),
  services: z.array(serviceSchema).min(1).max(20),
  testimonials: z.array(testimonialSchema).min(1).max(12),
});

export type SiteContent = z.infer<typeof contentSchema>;
export type OfficeContent = z.infer<typeof officeSchema>;

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function canEditContent(role: string): boolean {
  return role === "ADMIN" || role === "MANAGER" || role === "STAFF";
}

export function canEditMarketing(role: string): boolean {
  return role === "ADMIN" || role === "MANAGER";
}

export function canManageUsers(role: string): boolean {
  return role === "ADMIN";
}

export function canManageSettings(role: string): boolean {
  return role === "ADMIN";
}

export function canEditFeatures(role: string): boolean {
  return role === "ADMIN" || role === "MANAGER";
}

export function canEditKnowledge(role: string): boolean {
  return role === "ADMIN" || role === "MANAGER";
}

export function canReviewApplications(role: string): boolean {
  return role === "ADMIN" || role === "MANAGER";
}

export function canViewApplications(role: string): boolean {
  return role === "ADMIN" || role === "MANAGER" || role === "STAFF";
}

export function phoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) return digits.slice(1);
  return digits;
}

export function formatPhone(phone: string): string {
  const digits = phoneDigits(phone);
  if (digits.length !== 10) return phone.trim();
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function toTel(phone: string): string {
  const digits = phoneDigits(phone);
  return digits.length === 10 ? `+1${digits}` : "";
}

export type PolicyResult =
  | { ok: true; content: SiteContent }
  | { ok: false; error: string; fieldErrors: Record<string, string> };

function flattenZod(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

function normalizeContent(content: SiteContent): SiteContent {
  return {
    ...content,
    email: content.email.toLowerCase(),
    emergencyContactPhone: content.emergencyContactPhone
      ? formatPhone(content.emergencyContactPhone)
      : "",
    offices: content.offices.map((office) => {
      const phone = formatPhone(office.phone);
      return {
        ...office,
        region: office.region.toUpperCase(),
        phone,
        tel: toTel(phone),
        fax: formatPhone(office.fax),
      };
    }),
  };
}

function checkEmergency(content: SiteContent, fieldErrors: Record<string, string>) {
  const phone = content.emergencyContactPhone.trim();
  if (!phone && content.emergencyContactName.trim()) {
    fieldErrors.emergencyContactPhone = "Add a phone number, or clear the name";
  }
  if (phone && !phonePattern.test(phone)) {
    fieldErrors.emergencyContactPhone = "Enter a 10-digit phone number";
  }
  const days = content.hours.map((row) => row.day);
  if (new Set(days).size !== days.length || WEEKDAYS.some((day) => !days.includes(day))) {
    fieldErrors.hours = "Include each day of the week once";
  }
}

export function applyContentUpdate(current: SiteContent, incoming: unknown, role: string): PolicyResult {
  if (!canEditContent(role)) {
    return { ok: false, error: "You have read-only access.", fieldErrors: {} };
  }

  const parsed = contentSchema.safeParse(incoming);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Some fields need a correction.",
      fieldErrors: flattenZod(parsed.error),
    };
  }

  const next = structuredClone(current);
  const submitted = parsed.data;
  const fieldErrors: Record<string, string> = {};

  next.hoursSummary = submitted.hoursSummary;
  next.hours = submitted.hours;
  next.emergencyContactName = submitted.emergencyContactName;
  next.emergencyContactPhone = submitted.emergencyContactPhone;

  if (canEditMarketing(role)) {
    const seen = new Set<string>();
    const offices: SiteContent["offices"] = [];
    for (const update of submitted.offices) {
      if (seen.has(update.slug)) {
        fieldErrors.offices = "Each office needs its own web name.";
        break;
      }
      seen.add(update.slug);
      offices.push({
        ...update,
        county: update.county.trim(),
        communities: update.communities.trim(),
        intro: update.intro.trim(),
      });
    }
    if (!fieldErrors.offices) next.offices = offices;
  } else {
    next.offices = current.offices.map((office) => {
      const update = submitted.offices.find((item) => item.slug === office.slug);
      if (!update) return office;
      return {
        ...office,
        city: update.city,
        street: update.street,
        region: update.region,
        zip: update.zip,
        phone: update.phone,
      };
    });
  }

  if (canEditMarketing(role)) {
    next.businessName = submitted.businessName;
    next.email = submitted.email;
    next.tagline = submitted.tagline;
    next.heroTitle = submitted.heroTitle;
    next.heroLede = submitted.heroLede;
    next.contactLede = submitted.contactLede;
    next.services = current.services.map((service) => {
      const update = submitted.services.find((item) => item.slug === service.slug);
      if (!update) return service;
      return {
        ...service,
        name: update.name,
        nav: update.nav,
        description: update.description,
        lead: update.lead,
      };
    });
    next.testimonials = submitted.testimonials;
  }

  checkEmergency(next, fieldErrors);
  if (Object.keys(fieldErrors).length) {
    return { ok: false, error: "Some fields need a correction.", fieldErrors };
  }

  const normalized = contentSchema.safeParse(normalizeContent(next));
  if (!normalized.success) {
    return {
      ok: false,
      error: "Some fields need a correction.",
      fieldErrors: flattenZod(normalized.error),
    };
  }
  return { ok: true, content: normalized.data };
}
