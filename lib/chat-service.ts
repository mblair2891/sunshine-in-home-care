import { chooseAnswer, scoreMatch, type AnswerEntry } from "./chat-answer";
import type { SiteContent } from "./content-policy";
import { getContent } from "./content-store";
import { prisma } from "./db";
import { askModel } from "./llm";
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

async function rememberSuggestion(question: string, answer: string) {
  const existing = await prisma.knowledgeEntry.findMany({
    where: { status: { in: ["approved", "pending"] } },
    select: { question: true },
  });
  if (existing.some((item) => scoreMatch(question, item.question, "") >= 0.82)) return;
  await prisma.knowledgeEntry.create({
    data: { question: question.slice(0, 300), answer: answer.slice(0, 2000), status: "pending", source: "learned" },
  });
}

export async function answerVisitor(sessionId: string | null, message: string) {
  const [storedSettings, storedContent, knowledge] = await Promise.all([
    getSettings(),
    getContent(),
    prisma.knowledgeEntry.findMany({ where: { status: "approved" } }),
  ]);
  const settings = storedSettings.settings;
  const enabled = settings.features.chatbot && settings.chatbot.enabled;
  let session = sessionId ? await prisma.chatSession.findUnique({ where: { id: sessionId } }) : null;
  if (!session) session = await prisma.chatSession.create({ data: {} });

  await prisma.chatMessage.create({ data: { sessionId: session.id, role: "user", content: message, confident: true } });
  const prior = await prisma.chatMessage.count({ where: { sessionId: session.id, role: "user" } });

  let reply = handoffCopy(settings);
  let confident = false;
  let handoff = true;

  if (!enabled) {
    reply = `The chat assistant is turned off. Please call ${settings.chatbot.handoffPhone}.`;
  } else if (prior > 30) {
    reply = handoffCopy(settings);
  } else {
    const entries: AnswerEntry[] = [
      ...knowledge.map((item) => ({ question: item.question, answer: item.answer })),
      ...liveFacts(storedContent.content),
    ];
    const { ranked, chosen } = chooseAnswer(message, entries);
    const facts = ranked.slice(0, 4).map((item) => `${item.entry.question} ${item.entry.answer}`);
    const history = await prisma.chatMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: "asc" },
      take: 8,
    });
    const model = await askModel(
      settings,
      message,
      facts,
      history.map((item) => ({ role: item.role, content: item.content })),
    );
    if (model?.suggestion) await rememberSuggestion(model.suggestion.question, model.suggestion.answer);
    if (model) {
      if (model.confident) {
        reply = model.answer;
        confident = true;
        handoff = false;
      }
    } else if (chosen) {
      reply = chosen.entry.answer;
      confident = true;
      handoff = false;
    }
  }

  const saved = await prisma.chatMessage.create({
    data: { sessionId: session.id, role: "assistant", content: reply, confident },
  });
  if (handoff) await prisma.chatSession.update({ where: { id: session.id }, data: { handedOff: true } });
  return { sessionId: session.id, messageId: saved.id, reply, handoff, confident };
}

export async function recordFeedback(sessionId: string, messageId: string, helpful: boolean, correction: string) {
  const message = await prisma.chatMessage.findFirst({ where: { id: messageId, sessionId, role: "assistant" } });
  if (!message) return { ok: false as const, error: "That message could not be found." };
  await prisma.chatMessage.update({ where: { id: message.id }, data: { feedback: helpful ? "up" : "down" } });
  if (!helpful) {
    const previous = await prisma.chatMessage.findFirst({
      where: { sessionId, role: "user", createdAt: { lte: message.createdAt } },
      orderBy: { createdAt: "desc" },
    });
    const question = previous?.content || "A visitor question";
    const answer = correction.trim() || "Needs an office answer.";
    await rememberSuggestion(question, answer);
  }
  return { ok: true as const };
}

export async function recordHandoff(input: { sessionId: string; name: string; phone: string; email: string; note: string }) {
  const session = await prisma.chatSession.findUnique({ where: { id: input.sessionId } });
  if (!session) return { ok: false as const, error: "Start the chat again, then send your number." };
  await prisma.chatSession.update({
    where: { id: session.id },
    data: { handedOff: true, visitorName: input.name },
  });
  const settings = (await getSettings()).settings;
  const detail = JSON.stringify({ note: input.note, sessionId: session.id });
  const inquiry = await prisma.inquiry.create({
    data: {
      kind: "chat",
      name: input.name,
      email: input.email,
      phone: input.phone,
      detail,
    },
  });
  const mailed = await notifyOffice(
    settings,
    "chat.handoff",
    {
      to: settings.consultationRecipients,
      subject: "Chat handoff — Sunshine In Home Care",
      text: `${input.name}\n${input.phone}\n${input.email}\n\n${input.note}`,
    },
    { id: inquiry.id, name: input.name, email: input.email, phone: input.phone, note: input.note },
  );
  await prisma.inquiry.update({ where: { id: inquiry.id }, data: { emailSent: mailed.emailed, emailNote: mailed.note } });
  return { ok: true as const };
}
