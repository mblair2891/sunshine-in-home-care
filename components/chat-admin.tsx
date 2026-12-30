"use client";

import { FormEvent, useEffect, useState } from "react";

type Entry = {
  id: string;
  question: string;
  answer: string;
  status: string;
  source: string;
  updatedAt: string;
};

export function ChatAdmin() {
  const [filter, setFilter] = useState("pending");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadEntries() {
    const response = await fetch("/api/knowledge");
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "Answers could not be loaded.");
      return;
    }
    setEntries(body.entries || []);
  }

  useEffect(() => {
    loadEntries().catch(() => setError("Answers could not be loaded."));
  }, []);

  const visible = entries.filter((entry) => filter === "all" || entry.status === filter);

  async function createEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/knowledge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: form.get("question"), answer: form.get("answer") }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "That answer was not saved.");
      return;
    }
    event.currentTarget.reset();
    setMessage("Saved. The assistant can use this answer now.");
    await loadEntries();
  }

  async function saveEntry(entry: Entry, status: string) {
    setError("");
    setMessage("");
    const response = await fetch(`/api/knowledge/${entry.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: entry.question, answer: entry.answer, status }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "That answer was not saved.");
      return;
    }
    setMessage(status === "approved" ? "Approved. The assistant can use this answer." : "Saved as waiting for review.");
    await loadEntries();
  }

  async function removeEntry(entry: Entry) {
    if (!window.confirm("Remove this answer? The assistant will stop using it.")) return;
    setError("");
    setMessage("");
    const response = await fetch(`/api/knowledge/${entry.id}`, { method: "DELETE" });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.error || "That answer was not removed.");
      return;
    }
    setMessage("Removed.");
    await loadEntries();
  }

  function editEntry(id: string, patch: Partial<Entry>) {
    setEntries((current) => current.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));
  }

  return (
    <div className="stack">
      <div>
        <h1>Website assistant</h1>
        <p className="lede">
          The assistant uses approved answers and the current office facts. Answers waiting for review stay unused until you approve them. Conversations are not saved, because visitors may mention their health.
        </p>
      </div>
      {message ? <p className="notice" role="status">{message}</p> : null}
      {error ? <p className="error-banner" role="alert">{error}</p> : null}
          <form className="panel" onSubmit={(event) => createEntry(event).catch(() => setError("That answer was not saved."))}>
            <h2>Add an answer</h2>
            <label className="field">
              <span>Question</span>
              <input name="question" required minLength={8} maxLength={300} />
            </label>
            <label className="field">
              <span>Answer</span>
              <textarea name="answer" required minLength={8} maxLength={2000} />
            </label>
            <button className="btn" type="submit">Save approved answer</button>
          </form>

          <label className="field">
            <span>Show</span>
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="pending">Waiting for review</option>
              <option value="approved">Approved</option>
              <option value="all">All</option>
            </select>
          </label>

          {visible.length ? visible.map((entry) => (
            <section className="panel" key={entry.id}>
              <p className="hint">
                {entry.status === "approved" ? "Approved" : "Waiting for review"} · {entry.source}
              </p>
              {entry.status !== "approved" ? (
                <p>Edit this so it says what you want visitors to hear, then approve it.</p>
              ) : null}
              <label className="field">
                <span>Question</span>
                <input value={entry.question} onChange={(event) => editEntry(entry.id, { question: event.target.value })} />
              </label>
              <label className="field">
                <span>Answer</span>
                <textarea value={entry.answer} onChange={(event) => editEntry(entry.id, { answer: event.target.value })} />
              </label>
              <div className="actions">
                <button className="btn" type="button" onClick={() => saveEntry(entry, "approved").catch(() => setError("That answer was not saved."))}>
                  {entry.status === "approved" ? "Save" : "Approve"}
                </button>
                {entry.status === "approved" ? (
                  <button className="btn secondary" type="button" onClick={() => saveEntry(entry, "pending").catch(() => setError("That answer was not saved."))}>
                    Hold for review
                  </button>
                ) : null}
                <button className="btn danger" type="button" onClick={() => removeEntry(entry).catch(() => setError("That answer was not removed."))}>
                  Remove
                </button>
              </div>
            </section>
          )) : <p>Nothing in this list.</p>}
    </div>
  );
}
