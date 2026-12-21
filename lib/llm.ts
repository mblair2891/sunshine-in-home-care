import { decryptSecret } from "./secrets";
import type { SiteSettings } from "./settings-policy";

export type ModelReply = {
  answer: string;
  confident: boolean;
  suggestion: { question: string; answer: string } | null;
};

const TONE = `You are the website assistant for Sunshine In Home Care, a family-owned non-medical home care agency in Grants Pass and Medford, Oregon. Speak in a warm, calm, reassuring, professional, and approachable way. Be empathetic, clear, and concise. Avoid jargon. Do not invent prices, medical advice, job offers, or staff names. Use only the facts provided. If the facts do not answer the question, set confident to false and say a person at the office should answer. Reply as JSON with keys answer (string), confident (boolean), and suggestion (null or {question, answer} only when the visitor clearly taught a lasting fact that is not already in the facts).`;

export function resolveLlm(settings: SiteSettings) {
  const fromEnv = process.env.XAI_API_KEY?.trim() || process.env.LLM_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim() || "";
  const stored = settings.integrations.llmApiKeyEnc ? decryptSecret(settings.integrations.llmApiKeyEnc) : "";
  const baseUrl = (process.env.LLM_BASE_URL || settings.integrations.llmBaseUrl || "https://api.x.ai/v1").replace(/\/$/, "");
  const model = process.env.LLM_MODEL?.trim() || settings.integrations.llmModel || "grok-4.7";
  return { apiKey: fromEnv || stored, baseUrl, model };
}

export async function askModel(
  settings: SiteSettings,
  question: string,
  facts: string[],
  history: { role: string; content: string }[],
): Promise<ModelReply | null> {
  const llm = resolveLlm(settings);
  if (!llm.apiKey) return null;
  const messages = [
    { role: "system", content: TONE },
    {
      role: "system",
      content: facts.length ? `Facts:\n${facts.map((fact) => `- ${fact}`).join("\n")}` : "Facts: none.",
    },
    ...history.slice(-8).map((item) => ({ role: item.role === "assistant" ? "assistant" : "user", content: item.content })),
    { role: "user", content: question },
  ];
  try {
    const response = await fetch(`${llm.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${llm.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: llm.model,
        temperature: 0.3,
        messages,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const text = body.choices?.[0]?.message?.content || "";
    return parseModelReply(text);
  } catch (error) {
    console.error("LLM request failed", error instanceof Error ? error.message : "error");
    return null;
  }
}

export function parseModelReply(text: string): ModelReply | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const value = JSON.parse(text.slice(start, end + 1)) as {
      answer?: unknown;
      confident?: unknown;
      suggestion?: { question?: unknown; answer?: unknown } | null;
    };
    if (typeof value.answer !== "string" || !value.answer.trim()) return null;
    const suggestion =
      value.suggestion &&
      typeof value.suggestion.question === "string" &&
      typeof value.suggestion.answer === "string" &&
      value.suggestion.question.trim() &&
      value.suggestion.answer.trim()
        ? { question: value.suggestion.question.trim(), answer: value.suggestion.answer.trim() }
        : null;
    return { answer: value.answer.trim(), confident: value.confident === true, suggestion };
  } catch {
    return null;
  }
}
