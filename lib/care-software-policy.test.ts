import assert from "node:assert/strict";
import { test } from "node:test";
import { applicationRequest, inquiryRequest, nextTry, target } from "./care-software-policy";

const person = { id: "a1", createdAt: new Date("2026-12-30T05:00:00Z"), name: "Pat Test", email: "", phone: "555" };

test("nothing is sent until both settings are there, and only over https", () => {
  assert.equal(target({}), null);
  assert.equal(target({ CARE_SOFTWARE_URL: "https://care.example" }), null);
  assert.equal(target({ CARE_SOFTWARE_URL: "http://care.example", CARE_SOFTWARE_KEY: "k" }), null);
  assert.equal(target({ CARE_SOFTWARE_URL: "https://care.example/", CARE_SOFTWARE_KEY: "k" })?.url, "https://care.example/api/website");
});

test("a care request carries contact details only", () => {
  const sent = inquiryRequest({ ...person, kind: "consultation", detail: '{"office":"Medford","needs":"Bathing"}' });
  assert.deepEqual(sent.details, { office: "Medford", source: "Consultation form" });
  assert.equal(inquiryRequest({ ...person, kind: "chat", detail: "{}" }).kind, "care");
});

test("an application keeps its answers and resume", () => {
  const sent = applicationRequest({ ...person, address: "", city: "Medford", preferredOffice: "Medford", experience: "Two years", certifications: "", licenses: "", availability: "Days", referenceNotes: "", coverLetter: "Hello", screening: '{"cpr":"yes"}', resumeName: "cv.pdf" }, "JVBERg==");
  assert.equal(sent.details.cpr, "yes");
  assert.deepEqual(sent.resume, { name: "cv.pdf", data: "JVBERg==" });
});

test("tries spread out to every six hours", () => {
  assert.deepEqual([1, 2, 9].map((n) => (+nextTry(n, 0)) / 60_000), [10, 20, 360]);
});
