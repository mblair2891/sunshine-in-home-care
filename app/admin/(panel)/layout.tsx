import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import { getCurrentUser } from "@/lib/session";

// The panel reads D1 on each request. Do not prerender it at build time.
export const dynamic = "force-dynamic";

const labels: Record<string, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  STAFF: "Staff",
  VIEWER: "Viewer",
};

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");

  return (
    <div className="admin">
      <header className="admin-bar">
        <div>
          <p className="admin-brand">Sunshine site editor</p>
          <p className="admin-who">
            {user.name} · {labels[user.role] || user.role}
          </p>
        </div>
        <nav aria-label="Editor">
          <Link href="/admin">Home</Link>
          <Link href="/admin/content">Edit content</Link>
          {user.role === "ADMIN" || user.role === "MANAGER" || user.role === "STAFF" ? (
            <Link href="/admin/applications">Applications</Link>
          ) : null}
          {user.role === "ADMIN" || user.role === "MANAGER" ? (
            <>
              <Link href="/admin/chat">Assistant</Link>
              <Link href="/admin/blog">Articles</Link>
              <Link href="/admin/stories">Stories</Link>
              <Link href="/admin/features">Features</Link>
            </>
          ) : null}
          {user.role === "ADMIN" ? <Link href="/admin/settings">Settings</Link> : null}
          {user.role === "ADMIN" ? <Link href="/admin/users">Users</Link> : null}
          <Link href="/">View site</Link>
          <LogoutButton />
        </nav>
      </header>
      <div className="admin-main">{children}</div>
    </div>
  );
}
