import { redirect } from "next/navigation";
import { SettingsEditor } from "@/components/settings-editor";
import { getCurrentUser } from "@/lib/session";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN") redirect("/admin");
  return <SettingsEditor />;
}
