import { redirect } from "next/navigation";
import { UsersEditor } from "@/components/users-editor";
import { getCurrentUser } from "@/lib/session";

export default async function UsersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN") redirect("/admin");
  return <UsersEditor />;
}
