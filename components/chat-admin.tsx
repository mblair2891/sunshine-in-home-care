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

type SessionSummary = {
  id: string;
  updatedAt: string;
  handedOff: boolean;
  visitorName: string;
  preview: string;
};

type ChatMessage = {
  id: string;
  role: string;
  content: string;
  confident: boolean;
  feedback: string;
  createdAt: string;
};

export function ChatAdmin() {
  const [tab, setTab] = useState<"answers" | "logs">("answers");
  const [filter, setFilter] = useState("pending");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionId, setSessionId] = useState("");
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

  async function loadSessions() {
    const response = await fetch("/api/chat/sessions");
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "Conversations could not be loaded.");
      return;
    }
    setSessions(body.sessions || []);
  }

  useEffect(() => {
    loadEntries().catch(() => setError("Answers could not be loaded."));
    loadSessions().catch(() => setError("Conversations could not be loaded."));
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

  async function openSession(id: string) {
    setSessionId(id);
    setError("");
    const response = await fetch(`/api/chat/sessions/${id}`);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "That conversation could not be opened.");
      return;
    }
    setMessages(body.session?.messages || []);
  }

  return (
    <div className="stack">
      <div>
        <h1>Website assistant</h1>
        <p className="lede">
          The assistant uses approved answers and the current office facts. Suggested answers stay unused until you approve them.
        </p>
      </div>
      {message ? <p className="notice" role="status">{message}</p> : null}
      {error ? <p className="error-banner" role="alert">{error}</p> : null}
      <div className="actions">
        <button className={tab === "answers" ? "btn" : "btn secondary"} type="button" onClick={() => setTab("answers")}>Answers</button>
        <button className={tab === "logs" ? "btn" : "btn secondary"} type="button" onClick={() => setTab("logs")}>Conversations</button>
      </div>

      {tab === "answers" ? (
        <>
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
        </>
      ) : (
        <div className="split-admin">
          <div className="panel">
            {sessions.length ? sessions.map((session) => (
              <button
                key={session.id}
                type="button"
                className={session.id === sessionId ? "row-button active" : "row-button"}
                onClick={() => openSession(session.id).catch(() => setError("That conversation could not be opened."))}
              >
                <strong>{session.visitorName || "Visitor"}{session.handedOff ? " · asked for a person" : ""}</strong>
                <span>{session.preview || "No message yet"}</span>
              </button>
            )) : <p>No conversations yet.</p>}
          </div>
          <div className="panel detail">
            {messages.length ? messages.map((item) => (
              <p key={item.id}>
                <strong>{item.role === "assistant" ? "Assistant" : "Visitor"}: </strong>
                {item.content}
                {item.role === "assistant" && !item.confident ? " (offered a person)" : ""}
                {item.feedback === "up" ? " · marked helpful" : ""}
                {item.feedback === "down" ? " · marked not helpful" : ""}
              </p>
            )) : <p>Choose a conversation.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
