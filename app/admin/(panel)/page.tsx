import Link from "next/link";
import { redirect } from "next/navigation";
import { getContent } from "@/lib/content-store";
import { getCurrentUser } from "@/lib/session";

const help: Record<string, string> = {
  ADMIN: "You can edit the site, the assistant, applications, features, integrations, and who can sign in.",
  MANAGER: "You can edit content, articles, the assistant's answers, and applications. You cannot change users or system settings.",
  STAFF: "You can edit phone numbers, addresses, hours, and the emergency contact, and you can view applications.",
  VIEWER: "You can read the current site text. You cannot save changes.",
};

export default async function AdminHome() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const stored = await getContent();

  return (
    <>
      <h1>What you can change</h1>
      <p className="lede">{help[user.role]}</p>
      <div className="card-list">
        {stored.content.offices.map((office) => (
          <article className="summary-card" key={office.slug}>
            <h2>{office.city}</h2>
            <p>
              {office.street}
              <br />
              {office.city}, {office.region} {office.zip}
              <br />
              {office.phone}
            </p>
          </article>
        ))}
        <article className="summary-card">
          <h2>Hours</h2>
          <p>{stored.content.hoursSummary}</p>
        </article>
      </div>
      <p className="actions">
        <Link className="btn" href="/admin/content">Edit content</Link>
        {user.role === "ADMIN" || user.role === "MANAGER" || user.role === "STAFF" ? (
          <Link className="btn secondary" href="/admin/applications">Applications</Link>
        ) : null}
        {user.role === "ADMIN" || user.role === "MANAGER" ? (
          <Link className="btn secondary" href="/admin/chat">Assistant</Link>
        ) : null}
        {user.role === "ADMIN" ? <Link className="btn secondary" href="/admin/settings">Settings</Link> : null}
      </p>
      <p className="hint">
        Last saved {new Date(stored.updatedAt).toLocaleString()}
        {stored.updatedBy ? ` by ${stored.updatedBy}` : ""}.
      </p>
    </>
  );
}
