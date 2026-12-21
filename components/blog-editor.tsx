"use client";

import { FormEvent, useEffect, useState } from "react";

type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  published: boolean;
};

const empty: Post = { id: "", slug: "", title: "", excerpt: "", body: "", published: false };

export function BlogEditor() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [draft, setDraft] = useState<Post>(empty);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const response = await fetch("/api/blog");
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "Articles could not be loaded.");
      return;
    }
    setPosts(body.posts || []);
  }

  useEffect(() => {
    load().catch(() => setError("Articles could not be loaded."));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    const payload = {
      title: draft.title,
      excerpt: draft.excerpt,
      body: draft.body,
      published: draft.published,
    };
    const response = await fetch(draft.id ? `/api/blog/${draft.id}` : "/api/blog", {
      method: draft.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "The article was not saved.");
      return;
    }
    setDraft(body.post || empty);
    setMessage(body.warning || (draft.published ? "Published." : "Saved as a draft."));
    await load();
  }

  async function remove(post: Post) {
    if (!window.confirm(`Remove “${post.title}”?`)) return;
    setError("");
    setMessage("");
    const response = await fetch(`/api/blog/${post.id}`, { method: "DELETE" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "The article was not removed.");
      return;
    }
    if (draft.id === post.id) setDraft(empty);
    setMessage(body.warning || "Removed.");
    await load();
  }

  return (
    <div className="stack">
      <div>
        <h1>Articles</h1>
        <p className="lede">Published articles appear under Articles. Drafts stay in this list until you publish them.</p>
      </div>
      {message ? <p className="notice" role="status">{message}</p> : null}
      {error ? <p className="error-banner" role="alert">{error}</p> : null}
      <div className="split-admin">
        <div className="panel">
          <button className={!draft.id ? "row-button active" : "row-button"} type="button" onClick={() => setDraft(empty)}>
            <strong>New article</strong>
          </button>
          {posts.map((post) => (
            <button
              key={post.id}
              className={draft.id === post.id ? "row-button active" : "row-button"}
              type="button"
              onClick={() => setDraft(post)}
            >
              <strong>{post.title}</strong>
              <span>{post.published ? "Published" : "Draft"}</span>
            </button>
          ))}
        </div>
        <form className="panel" onSubmit={(event) => save(event).catch(() => setError("The article was not saved."))}>
          <h2>{draft.id ? "Edit article" : "New article"}</h2>
          {draft.slug ? <p className="hint">Address: /blog/{draft.slug}/</p> : null}
          <label className="field">
            <span>Title</span>
            <input value={draft.title} required maxLength={140} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          </label>
          <label className="field">
            <span>Short summary</span>
            <textarea value={draft.excerpt} required maxLength={300} onChange={(event) => setDraft({ ...draft, excerpt: event.target.value })} />
          </label>
          <label className="field">
            <span>Article</span>
            <textarea value={draft.body} required maxLength={20000} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
          </label>
          <p className="hint">A blank line starts a new paragraph.</p>
          <label className="check">
            <input type="checkbox" checked={draft.published} onChange={(event) => setDraft({ ...draft, published: event.target.checked })} />
            <span>Published</span>
          </label>
          <div className="actions">
            <button className="btn" type="submit">Save</button>
            {draft.id ? (
              <button className="btn danger" type="button" onClick={() => remove(draft).catch(() => setError("The article was not removed."))}>
                Remove
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
