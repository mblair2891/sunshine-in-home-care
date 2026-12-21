import assert from "node:assert/strict";
import test from "node:test";
import { chooseAnswer } from "./chat-answer";
import { parseModelReply as parseReply } from "./llm";

test("a phone question prefers the live office fact", () => {
  const result = chooseAnswer("What is the Medford phone number?", [
    {
      question: "How much does care cost?",
      answer: "The visit is free. The rate is quoted after the home visit.",
    },
    {
      live: true,
      question: "What is the phone number for the Medford office?",
      answer: "The Medford office phone is (541) 500-1197.",
    },
  ]);
  assert.equal(result.chosen?.entry.answer.includes("(541) 500-1197"), true);
});

test("an unrelated question is not treated as confident", () => {
  const result = chooseAnswer("Do you board pets over winter?", [
    { question: "Are caregivers screened?", answer: "Yes. Caregivers are background-checked." },
  ]);
  assert.equal(result.chosen, null);
});

test("model JSON can mark an answer as unsure", () => {
  const parsed = parseReply('{"answer":"Please call the office.","confident":false,"suggestion":null}');
  assert.equal(parsed?.confident, false);
  assert.equal(parsed?.answer, "Please call the office.");
});
