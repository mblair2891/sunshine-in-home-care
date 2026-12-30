import { sendToCareSoftware } from "./care-software";
import { chooseAnswer, type AnswerEntry } from "./chat-answer";
import type { SiteContent } from "./content-policy";
import { getContent } from "./content-store";
import { prisma } from "./db";
import { notifyOffice } from "./notify";
import { getSettings } from "./settings-store";
import type { SiteSettings } from "./settings-policy";

function liveFacts(content: SiteContent): AnswerEntry[] {
  const entries: AnswerEntry[] = content.offices.flatMap((office) => [
    {
      live: true,
      question: `What is the phone number for the ${office.city} office?`,
      answer: `The ${office.city} office phone is ${office.phone}. The address is ${office.street}, ${office.city}, ${office.region} ${office.zip}.`,
    },
    {
      live: true,
      question: `What is the address of the ${office.city} office?`,
      answer: `The ${office.city} office is at ${office.street}, ${office.city}, ${office.region} ${office.zip}. You can call ${office.phone}.`,
    },
  ]);
  entries.push({
    live: true,
    question: "What are the office hours?",
    answer: `Office hours are typically ${content.hoursSummary}. Caregivers can still be scheduled for evenings, weekends, and overnight when the plan calls for it.`,
  });
  entries.push({
    live: true,
    question: "What email address should I use?",
    answer: `You can email ${content.email}. A phone call is faster when someone needs help today.`,
  });
  if (content.emergencyContactPhone) {
    const name = content.emergencyContactName || "The after-hours contact";
    entries.push({
      live: true,
      question: "Who is the emergency contact?",
      answer: `${name} can be reached at ${content.emergencyContactPhone}. For a medical emergency, call 911.`,
    });
  }
  return entries;
}

function handoffCopy(settings: SiteSettings) {
  const phone = settings.chatbot.handoffPhone;
  const email = settings.chatbot.handoffEmail;
  return `I want you to hear this from a person. Call ${phone} or email ${email}, and someone at the office will help. You can also leave your name and phone here.`;
}

// Visitors may type health details, so a question is answered from the approved
// list and then dropped. It is never saved, logged, or sent to an outside service.
export async function answerVisitor(message: string) {
  const [storedSettings, storedContent, knowledge] = await Promise.all([
    getSettings(),
    getContent(),
    prisma.knowledgeEntry.findMany({ where: { status: "approved" } }),
  ]);
  const settings = storedSettings.settings;
  if (!settings.features.chatbot || !settings.chatbot.enabled) {
    return { reply: `The chat assistant is turned off. Please call ${settings.chatbot.handoffPhone}.`, handoff: true };
  }
  const entries: AnswerEntry[] = [
    ...knowledge.map((item) => ({ question: item.question, answer: item.answer })),
    ...liveFacts(storedContent.content),
  ];
  const { chosen } = chooseAnswer(message, entries);
  if (!chosen) return { reply: handoffCopy(settings), handoff: true };
  return { reply: chosen.entry.answer, handoff: false };
}

export async function recordHandoff(input: { name: string; phone: string; email: string }) {
  const settings = (await getSettings()).settings;
  const inquiry = await prisma.inquiry.create({
    data: { kind: "chat", name: input.name, email: input.email, phone: input.phone, detail: "{}" },
  });
  await sendToCareSoftware("inquiry", inquiry.id);
  const mailed = await notifyOffice(
    settings,
    "chat.handoff",
    {
      to: settings.consultationRecipients,
      subject: "Chat handoff — Sunshine In Home Care",
      text: `${input.name}\n${input.phone}\n${input.email || "No email given"}`,
    },
    { id: inquiry.id, name: input.name, email: input.email, phone: input.phone },
  );
  await prisma.inquiry.update({ where: { id: inquiry.id }, data: { emailSent: mailed.emailed, emailNote: mailed.note } });
}
