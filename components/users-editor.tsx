"use client";

import { FormEvent, useEffect, useState } from "react";

type Account = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
};

const roles = ["ADMIN", "MANAGER", "STAFF", "VIEWER"];

export function UsersEditor() {
  const [users, setUsers] = useState<Account[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const response = await fetch("/api/users");
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "Users could not be loaded.");
      return;
    }
    setUsers(body.users);
  }

  useEffect(() => {
    load().catch(() => setError("Users could not be loaded."));
  }, []);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
        role: form.get("role"),
      }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "The account was not created.");
      return;
    }
    event.currentTarget.reset();
    setMessage(`${body.user.name} can sign in now.`);
    await load();
  }

  async function saveUser(user: Account, password: string) {
    setError("");
    setMessage("");
    const response = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: user.name,
        role: user.role,
        password: password || undefined,
      }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "That account was not updated.");
      return;
    }
    setMessage(`Saved ${user.name}.`);
    await load();
  }

  async function removeUser(user: Account) {
    if (!window.confirm(`Remove ${user.name}'s access?`)) return;
    setError("");
    setMessage("");
    const response = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "That account was not removed.");
      return;
    }
    setMessage(`${user.name} can no longer sign in.`);
    await load();
  }

  return (
    <div className="stack">
      <div>
        <h1>Users</h1>
        <p className="lede">Admins decide who can edit the site. Passwords are stored encrypted, and they are never shown again.</p>
      </div>
      {message ? <p className="notice" role="status">{message}</p> : null}
      {error ? <p className="error-banner" role="alert">{error}</p> : null}

      <form className="panel" onSubmit={createUser}>
        <h2>Add a user</h2>
        <div className="grid-2">
          <label className="field">
            <span>Name</span>
            <input name="name" required />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" required />
          </label>
          <label className="field">
            <span>Temporary password</span>
            <input name="password" type="text" minLength={10} required autoComplete="new-password" />
          </label>
          <label className="field">
            <span>Role</span>
            <select name="role" defaultValue="STAFF">
              {roles.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </label>
        </div>
        <button className="btn" type="submit">Add user</button>
      </form>

      {users.map((user) => (
        <UserRow key={user.id} user={user} onSave={saveUser} onRemove={removeUser} />
      ))}
    </div>
  );
}

function UserRow({
  user,
  onSave,
  onRemove,
}: {
  user: Account;
  onSave: (user: Account, password: string) => Promise<void>;
  onRemove: (user: Account) => Promise<void>;
}) {
  const [draft, setDraft] = useState(user);
  const [password, setPassword] = useState("");

  useEffect(() => setDraft(user), [user]);

  return (
    <form
      className="panel"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft, password).then(() => setPassword(""));
      }}
    >
      <h2>{user.email}</h2>
      <div className="grid-2">
        <label className="field">
          <span>Name</span>
          <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required />
        </label>
        <label className="field">
          <span>Role</span>
          <select value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value })}>
            {roles.map((role) => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>New password</span>
          <input
            type="text"
            value={password}
            placeholder="Leave blank to keep the current password"
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
          />
        </label>
      </div>
      <div className="user-actions">
        <button className="btn" type="submit">Save</button>
        <button className="btn danger" type="button" onClick={() => onRemove(user)}>Remove</button>
      </div>
    </form>
  );
}
