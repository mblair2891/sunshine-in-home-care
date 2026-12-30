import { getCloudflareContext } from "@opennextjs/cloudflare";
import { prisma } from "./db";
import { applicationRequest, inquiryRequest, nextTry, target, type CareRequest } from "./care-software-policy";

// Sends each form to the agency's care software. The Delivery table holds only record ids, so
// a request waits there while the care software is down. Nothing about a person is logged.

/** Queues a saved record and starts sending it. It never throws and never delays the visitor. */
export async function sendToCareSoftware(kind: "inquiry" | "application", id: string) {
  if (!target()) return;
  try {
    await prisma.delivery.create({ data: { id, kind } });
    getCloudflareContext().ctx.waitUntil(deliver({ id, kind, attempts: 0 }).catch(report));
  } catch (error) {
    report(error);
  }
}

/** Sends what is due. The Worker's schedule calls this every ten minutes. */
export async function sendWaiting(now = new Date()) {
  if (!target()) return { sent: 0, waiting: 0 };
  const due = await prisma.delivery.findMany({ where: { sentAt: null, nextTryAt: { lte: now } }, orderBy: { nextTryAt: "asc" }, take: 10 });
  let sent = 0;
  for (const item of due) if (await deliver(item)) sent += 1;
  return { sent, waiting: due.length - sent };
}

/** How many forms have failed to send at least once, for the admin page. */
export async function stuckCount() {
  if (!target()) return 0;
  return prisma.delivery.count({ where: { sentAt: null, attempts: { gt: 0 } } }).catch(() => 0);
}

async function deliver(item: { id: string; kind: string; attempts: number }) {
  const to = target();
  if (!to) return false;
  const request = await load(item);
  if (!request) {
    await prisma.delivery.deleteMany({ where: { id: item.id } }); // the office removed the record
    return false;
  }
  let problem = "";
  try {
    const response = await fetch(to.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${to.key}` },
      body: JSON.stringify(request),
      redirect: "manual", // the key goes to this address only
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) problem = `The care software answered ${response.status}`;
  } catch {
    problem = "The care software could not be reached";
  }
  await prisma.delivery.updateMany({
    where: { id: item.id },
    data: problem ? { attempts: item.attempts + 1, problem, nextTryAt: nextTry(item.attempts + 1) } : { sentAt: new Date(), problem: "" },
  });
  if (problem) console.error(problem);
  return !problem;
}

async function load(item: { id: string; kind: string }): Promise<CareRequest | null> {
  if (item.kind === "application") {
    const record = await prisma.jobApplication.findUnique({ where: { id: item.id }, include: { resumeParts: { orderBy: { part: "asc" } } } });
    // Every part but the last is a multiple of 3 bytes, so the base64 parts join without decoding.
    return record && applicationRequest(record, record.resumeParts.map((part) => part.data).join(""));
  }
  const record = await prisma.inquiry.findUnique({ where: { id: item.id } });
  return record && inquiryRequest(record);
}

function report(error: unknown) {
  console.error("Care software queue failed", error instanceof Error ? error.name : "error");
}
