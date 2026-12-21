"use client";

import { FormEvent, useEffect, useState } from "react";

type Settings = {
  applicationRecipients: string[];
  consultationRecipients: string[];
  referralRecipients: string[];
  chatbot: { enabled: boolean; greeting: string; handoffEmail: string; handoffPhone: string };
  features: { chatbot: boolean };
  integrations: {
    webhookUrl: string;
    atsWebhookUrl: string;
    marketingWebhookUrl: string;
    calendlyUrl: string;
    analyticsId: string;
    llmBaseUrl: string;
    llmModel: string;
    llmApiKeySet: boolean;
    llmApiKeyLast4: string;
  };
};

function lines(list: string[]) {
  return (list || []).join("\n");
}

function emails(value: string) {
  return value
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function SettingsEditor() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [applicationRecipients, setApplicationRecipients] = useState("");
  const [consultationRecipients, setConsultationRecipients] = useState("");
  const [referralRecipients, setReferralRecipients] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [clearKey, setClearKey] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          setError(body.error || "Settings could not be loaded.");
          return;
        }
        const loaded = body.settings as Settings;
        setSettings(loaded);
        setApplicationRecipients(lines(loaded.applicationRecipients));
        setConsultationRecipients(lines(loaded.consultationRecipients));
        setReferralRecipients(lines(loaded.referralRecipients));
      })
      .catch(() => setError("Settings could not be loaded."));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!settings) return;
    setError("");
    setMessage("");
    const integrations: Record<string, unknown> = {
      ...settings.integrations,
      llmApiKey: apiKey.trim(),
      clearLlmApiKey: clearKey,
    };
    delete integrations.llmApiKeySet;
    delete integrations.llmApiKeyLast4;
    const response = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicationRecipients: emails(applicationRecipients),
        consultationRecipients: emails(consultationRecipients),
        referralRecipients: emails(referralRecipients),
        chatbot: { ...settings.chatbot, enabled: settings.features.chatbot },
        features: { chatbot: settings.features.chatbot },
        integrations,
      }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const first = body.fieldErrors ? Object.values(body.fieldErrors)[0] : "";
      setError(first || body.error || "Settings were not saved.");
      return;
    }
    setSettings(body.settings);
    setApiKey("");
    setClearKey(false);
    setMessage(body.warning || "Saved.");
  }

  if (!settings) {
    return (
      <div className="stack">
        <h1>Settings</h1>
        <p>{error || "Loading…"}</p>
      </div>
    );
  }

  const integrations = settings.integrations;

  return (
    <form className="stack" onSubmit={(event) => save(event).catch(() => setError("Settings were not saved."))}>
      <div>
        <h1>Settings</h1>
        <p className="lede">Email recipients, the assistant handoff, and connections to other tools. Only an admin can change these.</p>
      </div>
      {message ? <p className="notice" role="status">{message}</p> : null}
      {error ? <p className="error-banner" role="alert">{error}</p> : null}

      <section className="panel">
        <h2>Who receives email</h2>
        <p className="hint">One address per line. Up to eight. The message is also saved here if email is not set up yet.</p>
        <label className="field">
          <span>Job applications</span>
          <textarea value={applicationRecipients} onChange={(event) => setApplicationRecipients(event.target.value)} />
        </label>
        <label className="field">
          <span>Consultation requests and chat handoffs</span>
          <textarea value={consultationRecipients} onChange={(event) => setConsultationRecipients(event.target.value)} />
        </label>
        <label className="field">
          <span>Caregiver referrals</span>
          <textarea value={referralRecipients} onChange={(event) => setReferralRecipients(event.target.value)} />
        </label>
      </section>

      <section className="panel">
        <h2>Assistant handoff</h2>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.features.chatbot}
            onChange={(event) => setSettings({
              ...settings,
              features: { ...settings.features, chatbot: event.target.checked },
              chatbot: { ...settings.chatbot, enabled: event.target.checked },
            })}
          />
          <span>Assistant is on</span>
        </label>
        <label className="field">
          <span>Greeting</span>
          <textarea value={settings.chatbot.greeting} maxLength={400} onChange={(event) => setSettings({ ...settings, chatbot: { ...settings.chatbot, greeting: event.target.value } })} />
        </label>
        <div className="grid-2">
          <label className="field">
            <span>Email for a person to reply</span>
            <input type="email" value={settings.chatbot.handoffEmail} onChange={(event) => setSettings({ ...settings, chatbot: { ...settings.chatbot, handoffEmail: event.target.value } })} />
          </label>
          <label className="field">
            <span>Phone to offer</span>
            <input value={settings.chatbot.handoffPhone} onChange={(event) => setSettings({ ...settings, chatbot: { ...settings.chatbot, handoffPhone: event.target.value } })} />
          </label>
        </div>
      </section>

      <section className="panel">
        <h2>Connections</h2>
        <label className="field">
          <span>General webhook</span>
          <input value={integrations.webhookUrl} placeholder="https://" onChange={(event) => setSettings({ ...settings, integrations: { ...integrations, webhookUrl: event.target.value } })} />
        </label>
        <label className="field">
          <span>Hiring system webhook</span>
          <input value={integrations.atsWebhookUrl} placeholder="https://" onChange={(event) => setSettings({ ...settings, integrations: { ...integrations, atsWebhookUrl: event.target.value } })} />
        </label>
        <label className="field">
          <span>Email marketing webhook</span>
          <input value={integrations.marketingWebhookUrl} placeholder="https://" onChange={(event) => setSettings({ ...settings, integrations: { ...integrations, marketingWebhookUrl: event.target.value } })} />
        </label>
        <label className="field">
          <span>Scheduling link</span>
          <input value={integrations.calendlyUrl} placeholder="https://calendly.com/…" onChange={(event) => setSettings({ ...settings, integrations: { ...integrations, calendlyUrl: event.target.value } })} />
        </label>
        <label className="field">
          <span>Google Analytics id</span>
          <input value={integrations.analyticsId} placeholder="G-XXXX" onChange={(event) => setSettings({ ...settings, integrations: { ...integrations, analyticsId: event.target.value } })} />
        </label>
        <p className="hint">Webhooks receive JSON and never receive the resume file. Resumes are attached only to SMTP email.</p>
      </section>

      <section className="panel">
        <h2>Assistant model</h2>
        <p className="hint">
          Leave the key blank to keep answering from approved knowledge only.
          A key in the server environment (XAI_API_KEY or LLM_API_KEY) overrides the key saved here.
        </p>
        <div className="grid-2">
          <label className="field">
            <span>API address</span>
            <input value={integrations.llmBaseUrl} onChange={(event) => setSettings({ ...settings, integrations: { ...integrations, llmBaseUrl: event.target.value } })} />
          </label>
          <label className="field">
            <span>Model</span>
            <input value={integrations.llmModel} onChange={(event) => setSettings({ ...settings, integrations: { ...integrations, llmModel: event.target.value } })} />
          </label>
        </div>
        <label className="field">
          <span>API key {integrations.llmApiKeySet ? `(saved, ending ${integrations.llmApiKeyLast4})` : "(none saved)"}</span>
          <input type="password" value={apiKey} autoComplete="new-password" placeholder="Leave blank to keep the current key" onChange={(event) => setApiKey(event.target.value)} />
        </label>
        <label className="check">
          <input type="checkbox" checked={clearKey} onChange={(event) => setClearKey(event.target.checked)} />
          <span>Remove the saved key</span>
        </label>
      </section>

      <button className="btn" type="submit">Save settings</button>
    </form>
  );
}
