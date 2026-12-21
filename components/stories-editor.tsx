"use client";

import { FormEvent, useEffect, useState } from "react";

type Story = {
  id: string;
  title: string;
  summary: string;
  body: string;
  published: boolean;
};

const empty: Story = { id: "", title: "", summary: "", body: "", published: false };

export function StoriesEditor() {
  const [stories, setStories] = useState<Story[]>([]);
  const [draft, setDraft] = useState<Story>(empty);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const response = await fetch("/api/stories");
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "Stories could not be loaded.");
      return;
    }
    setStories(body.stories || []);
  }

  useEffect(() => {
    load().catch(() => setError("Stories could not be loaded."));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    const payload = {
      title: draft.title,
      summary: draft.summary,
      body: draft.body,
      published: draft.published,
    };
    const response = await fetch(draft.id ? `/api/stories/${draft.id}` : "/api/stories", {
      method: draft.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "The story was not saved.");
      return;
    }
    setDraft(body.story || empty);
    setMessage(body.warning || "Saved.");
    await load();
  }

  async function remove(story: Story) {
    if (!window.confirm(`Remove “${story.title}”?`)) return;
    setError("");
    setMessage("");
    const response = await fetch(`/api/stories/${story.id}`, { method: "DELETE" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "The story was not removed.");
      return;
    }
    if (draft.id === story.id) setDraft(empty);
    setMessage(body.warning || "Removed.");
    await load();
  }

  return (
    <div className="stack">
      <div>
        <h1>Caregiver stories</h1>
        <p className="lede">Published stories appear on the careers page. Use a real story only when that person has agreed to share it.</p>
      </div>
      {message ? <p className="notice" role="status">{message}</p> : null}
      {error ? <p className="error-banner" role="alert">{error}</p> : null}
      <div className="split-admin">
        <div className="panel">
          <button className={!draft.id ? "row-button active" : "row-button"} type="button" onClick={() => setDraft(empty)}>
            <strong>New story</strong>
          </button>
          {stories.map((story) => (
            <button
              key={story.id}
              className={draft.id === story.id ? "row-button active" : "row-button"}
              type="button"
              onClick={() => setDraft(story)}
            >
              <strong>{story.title}</strong>
              <span>{story.published ? "Published" : "Hidden"}</span>
            </button>
          ))}
        </div>
        <form className="panel" onSubmit={(event) => save(event).catch(() => setError("The story was not saved."))}>
          <h2>{draft.id ? "Edit story" : "New story"}</h2>
          <label className="field">
            <span>Title</span>
            <input value={draft.title} required maxLength={120} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          </label>
          <label className="field">
            <span>Short summary</span>
            <textarea value={draft.summary} required maxLength={240} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} />
          </label>
          <label className="field">
            <span>Story</span>
            <textarea value={draft.body} required maxLength={4000} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
          </label>
          <label className="check">
            <input type="checkbox" checked={draft.published} onChange={(event) => setDraft({ ...draft, published: event.target.checked })} />
            <span>Show on the careers page</span>
          </label>
          <div className="actions">
            <button className="btn" type="submit">Save</button>
            {draft.id ? (
              <button className="btn danger" type="button" onClick={() => remove(draft).catch(() => setError("The story was not removed."))}>
                Remove
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
