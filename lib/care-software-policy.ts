// What the website sends to the care software, kept free of database code so it can be tested.
export type CareRequest = {
  id: string;
  kind: "care" | "application" | "referral";
  name: string;
  email: string;
  phone: string;
  submittedAt: string;
  details: Record<string, string>;
  resume?: { name: string; data: string };
};

/** Where to send, or null while the two CARE_SOFTWARE settings are missing. The address must be https. */
export function target(env: Record<string, string | undefined> = process.env) {
  const key = env.CARE_SOFTWARE_KEY?.trim();
  const base = env.CARE_SOFTWARE_URL?.trim();
  if (!key || !base) return null;
  try {
    const url = new URL("/api/website", base);
    if (url.protocol !== "https:" && url.hostname !== "127.0.0.1") return null;
    return { url: url.href, key };
  } catch {
    return null;
  }
}

/** Waits 10 minutes after the first failure, then doubles, up to 6 hours. It never gives up. */
export function nextTry(attempts: number, now = Date.now()) {
  return new Date(now + Math.min(10 * 2 ** (attempts - 1), 360) * 60_000);
}

function parse(json: string): Record<string, string> {
  try {
    const value: unknown = JSON.parse(json);
    return value && typeof value === "object" ? (value as Record<string, string>) : {};
  } catch {
    return {};
  }
}

type Inquiry = { id: string; createdAt: Date; kind: string; name: string; email: string; phone: string; detail: string };

export function inquiryRequest(record: Inquiry): CareRequest {
  const { id, name, email, phone } = record;
  const detail = parse(record.detail);
  const same = { id, name, email, phone, submittedAt: record.createdAt.toISOString() };
  if (record.kind === "referral") {
    return { ...same, kind: "referral", details: { candidateName: detail.candidateName, candidatePhone: detail.candidatePhone, message: detail.note } };
  }
  // Families give contact details only. Never add care needs here: Cloudflare has no HIPAA agreement.
  const chat = record.kind === "chat";
  return { ...same, kind: "care", details: { ...(chat ? {} : { office: detail.office }), source: chat ? "Website chat" : "Consultation form" } };
}

type Application = Omit<Inquiry, "kind" | "detail"> & {
  address: string; city: string; preferredOffice: string; experience: string; certifications: string; licenses: string;
  availability: string; referenceNotes: string; coverLetter: string; screening: string; resumeName: string;
};

export function applicationRequest(record: Application, resume: string): CareRequest {
  const { id, name, email, phone, address, city, experience, certifications, licenses, availability } = record;
  return {
    id, kind: "application", name, email, phone, submittedAt: record.createdAt.toISOString(),
    details: {
      ...parse(record.screening),
      address, city, experience, certifications, licenses, availability,
      office: record.preferredOffice, references: record.referenceNotes, message: record.coverLetter,
    },
    ...(resume ? { resume: { name: record.resumeName, data: resume } } : {}),
  };
}
