import { redirect } from "next/navigation";
import { StoriesEditor } from "@/components/stories-editor";
import { getCurrentUser } from "@/lib/session";

export default async function StoriesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN" && user.role !== "MANAGER") redirect("/admin");
  return <StoriesEditor />;
}
