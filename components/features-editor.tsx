"use client";

import { FormEvent, useEffect, useState } from "react";

type FeatureKey =
  | "consultationForm"
  | "serviceAreas"
  | "testimonials"
  | "howItWorks"
  | "pricing"
  | "blog"
  | "careers"
  | "benefits"
  | "caregiverStories"
  | "referralProgram"
  | "chatbot"
  | "prominentCtas";

type Features = Record<FeatureKey, boolean>;

type Benefit = { title: string; body: string };

type Chatbot = { enabled: boolean; greeting: string; handoffEmail: string; handoffPhone: string };

type EditorState = {
  features: Features;
  pricing: { title: string; body: string };
  benefits: Benefit[];
  referral: { title: string; body: string };
  careers: { headline: string; lede: string; why: string };
  chatbot: Chatbot;
};

const featureCopy: { key: FeatureKey; label: string; help: string }[] = [
  { key: "consultationForm", label: "Consultation request form", help: "Families can request a free home visit online." },
  { key: "serviceAreas", label: "Service area menu", help: "Shows Locations in the menu. Office pages stay available." },
  { key: "testimonials", label: "Reviews", help: "Shows the reviews section and menu." },
  { key: "howItWorks", label: "How it works", help: "Shows the process section and menu." },
  { key: "pricing", label: "What to expect on cost", help: "Shows the cost section on How we work." },
  { key: "blog", label: "Articles", help: "Shows the articles menu and published articles." },
  { key: "careers", label: "Careers", help: "Shows the careers page, the application, and the careers menu." },
  { key: "benefits", label: "Benefits", help: "Shows the benefit cards on the careers page." },
  { key: "caregiverStories", label: "Caregiver stories", help: "Shows published day-in-the-life stories." },
  { key: "referralProgram", label: "Referral form", help: "Shows the caregiver referral form." },
  { key: "prominentCtas", label: "Calls to action", help: "Shows the invitation bands across the site." },
  { key: "chatbot", label: "Website assistant", help: "An admin turns the assistant on or off." },
];

export function FeaturesEditor({ role }: { role: string }) {
  const isAdmin = role === "ADMIN";
  const [state, setState] = useState<EditorState | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          setError(body.error || "Features could not be loaded.");
          return;
        }
        const settings = body.settings;
        setState({
          features: settings.features,
          pricing: settings.pricing,
          benefits: settings.benefits,
          referral: settings.referral,
          careers: settings.careers,
          chatbot: settings.chatbot || { enabled: settings.features.chatbot, greeting: "", handoffEmail: "", handoffPhone: "" },
        });
      })
      .catch(() => setError("Features could not be loaded."));
  }, []);

  function setFeature(key: FeatureKey, value: boolean) {
    setState((current) => (current ? { ...current, features: { ...current.features, [key]: value } } : current));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!state) return;
    if (state.benefits.some((item) => !item.title.trim() || !item.body.trim())) {
      setError("Each benefit needs a title and a short description.");
      return;
    }
    setError("");
    setMessage("");
    const payload: Record<string, unknown> = {
      features: state.features,
      pricing: state.pricing,
      benefits: state.benefits,
      referral: state.referral,
      careers: state.careers,
    };
    if (isAdmin) {
      payload.chatbot = { ...state.chatbot, enabled: state.features.chatbot };
    }
    const response = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "Those changes were not saved.");
      return;
    }
    setMessage(body.warning || "Saved. Refresh the public site to see them.");
  }

  if (!state) {
    return (
      <div className="stack">
        <h1>Site features</h1>
        <p>{error || "Loading…"}</p>
      </div>
    );
  }

  return (
    <form className="stack" onSubmit={(event) => save(event).catch(() => setError("Those changes were not saved."))}>
      <div>
        <h1>Site features</h1>
        <p className="lede">Choose what visitors see. Office facts stay under Edit content.</p>
      </div>
      {message ? <p className="notice" role="status">{message}</p> : null}
      {error ? <p className="error-banner" role="alert">{error}</p> : null}

      <section className="panel">
        <h2>Show on the site</h2>
        {featureCopy.map((item) => (
          <label className="check" key={item.key}>
            <input
              type="checkbox"
              checked={state.features[item.key]}
              disabled={item.key === "chatbot" && !isAdmin}
              onChange={(event) => setFeature(item.key, event.target.checked)}
            />
            <span>{item.label}. {item.help}</span>
          </label>
        ))}
      </section>

      <section className="panel">
        <h2>What to expect on cost</h2>
        <label className="field">
          <span>Heading</span>
          <input value={state.pricing.title} maxLength={120} onChange={(event) => setState({ ...state, pricing: { ...state.pricing, title: event.target.value } })} />
        </label>
        <label className="field">
          <span>Explanation</span>
          <textarea value={state.pricing.body} maxLength={2000} onChange={(event) => setState({ ...state, pricing: { ...state.pricing, body: event.target.value } })} />
        </label>
        <p className="hint">Keep the free consultation, and quote a rate only after the home visit.</p>
      </section>

      <section className="panel">
        <h2>Benefits</h2>
        {state.benefits.map((benefit, index) => (
          <div className="grid-2" key={index}>
            <label className="field">
              <span>Title</span>
              <input
                value={benefit.title}
                maxLength={80}
                onChange={(event) => {
                  const benefits = state.benefits.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item);
                  setState({ ...state, benefits });
                }}
              />
            </label>
            <label className="field">
              <span>Description</span>
              <textarea
                value={benefit.body}
                maxLength={400}
                onChange={(event) => {
                  const benefits = state.benefits.map((item, itemIndex) => itemIndex === index ? { ...item, body: event.target.value } : item);
                  setState({ ...state, benefits });
                }}
              />
            </label>
            <button
              className="btn secondary"
              type="button"
              onClick={() => setState({ ...state, benefits: state.benefits.filter((_, itemIndex) => itemIndex !== index) })}
            >
              Remove benefit
            </button>
          </div>
        ))}
        {state.benefits.length < 8 ? (
          <button className="btn secondary" type="button" onClick={() => setState({ ...state, benefits: [...state.benefits, { title: "", body: "" }] })}>
            Add a benefit
          </button>
        ) : null}
      </section>

      <section className="panel">
        <h2>Referral program</h2>
        <label className="field">
          <span>Heading</span>
          <input value={state.referral.title} maxLength={120} onChange={(event) => setState({ ...state, referral: { ...state.referral, title: event.target.value } })} />
        </label>
        <label className="field">
          <span>Explanation</span>
          <textarea value={state.referral.body} maxLength={1200} onChange={(event) => setState({ ...state, referral: { ...state.referral, body: event.target.value } })} />
        </label>
      </section>

      <section className="panel">
        <h2>Careers introduction</h2>
        <p className="hint">Leave a field blank to keep the wording already written for the page.</p>
        <label className="field">
          <span>Headline</span>
          <input value={state.careers.headline} maxLength={140} onChange={(event) => setState({ ...state, careers: { ...state.careers, headline: event.target.value } })} />
        </label>
        <label className="field">
          <span>Opening paragraph</span>
          <textarea value={state.careers.lede} maxLength={500} onChange={(event) => setState({ ...state, careers: { ...state.careers, lede: event.target.value } })} />
        </label>
        <label className="field">
          <span>Extra note</span>
          <textarea value={state.careers.why} maxLength={2000} onChange={(event) => setState({ ...state, careers: { ...state.careers, why: event.target.value } })} />
        </label>
      </section>

      <button className="btn" type="submit">Save features</button>
    </form>
  );
}
