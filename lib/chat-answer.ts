const STOP = new Set([
  "a", "an", "the", "and", "or", "to", "of", "for", "in", "on", "at", "is", "are", "do", "does",
  "did", "you", "we", "i", "my", "our", "your", "with", "about", "what", "how", "can", "please",
  "me", "us", "it", "this", "that", "be", "if", "from", "who", "when", "where", "why", "will",
]);

export const CONFIDENT_SCORE = 0.42;

export type AnswerEntry = {
  question: string;
  answer: string;
  live?: boolean;
};

export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP.has(word));
}

export function scoreMatch(query: string, question: string, answer: string): number {
  const queryTokens = tokens(query);
  if (!queryTokens.length) return 0;
  const questionTokens = new Set(tokens(question));
  const allTokens = new Set(tokens(`${question} ${answer}`));
  let hits = 0;
  let questionHits = 0;
  for (const word of queryTokens) {
    if (allTokens.has(word)) hits += 1;
    if (questionTokens.has(word)) questionHits += 1;
  }
  return (hits / queryTokens.length) * 0.45 + (questionHits / queryTokens.length) * 0.55;
}

export function rankAnswers<T extends AnswerEntry>(query: string, entries: T[], limit = 4) {
  return entries
    .map((entry) => ({ entry, score: scoreMatch(query, entry.question, entry.answer) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function chooseAnswer<T extends AnswerEntry>(query: string, entries: T[]) {
  const ranked = rankAnswers(query, entries, 4);
  const best = ranked[0];
  if (!best || best.score < CONFIDENT_SCORE) {
    return { ranked, chosen: null as (typeof ranked)[number] | null };
  }
  const live = ranked.find((item) => item.entry.live && item.score >= CONFIDENT_SCORE);
  const asksForLiveFact = /\b(phone|call|address|located|hours|open|email|where)\b/i.test(query);
  if (asksForLiveFact && live) return { ranked, chosen: live };
  return { ranked, chosen: best };
}
