import assert from "node:assert/strict";
import test from "node:test";
import { applySettingsUpdate, defaultSettings } from "./settings-policy";

test("a manager can change marketing features and cannot change recipients", () => {
  const current = defaultSettings();
  const result = applySettingsUpdate(
    current,
    {
      features: { ...current.features, blog: false, chatbot: false },
      applicationRecipients: ["other@example.com"],
      pricing: { title: "Cost", body: "The visit is free. The rate comes after the home visit." },
    },
    "MANAGER",
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.settings.features.blog, false);
  assert.equal(result.settings.features.chatbot, true);
  assert.deepEqual(result.settings.applicationRecipients, current.applicationRecipients);
  assert.equal(result.settings.pricing.title, "Cost");
});

test("an admin can replace application recipients", () => {
  const result = applySettingsUpdate(
    defaultSettings(),
    { applicationRecipients: ["hiring@sunshineinhomecarellc.com"] },
    "ADMIN",
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.settings.applicationRecipients, ["hiring@sunshineinhomecarellc.com"]);
});

test("a viewer cannot change settings", () => {
  const result = applySettingsUpdate(defaultSettings(), { features: { blog: false } }, "VIEWER");
  assert.equal(result.ok, false);
});
