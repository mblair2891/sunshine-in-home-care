import { redirect } from "next/navigation";
import { ApplicationsBoard } from "@/components/applications-board";
import { getCurrentUser } from "@/lib/session";

export default async function ApplicationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN" && user.role !== "MANAGER" && user.role !== "STAFF") redirect("/admin");
  return <ApplicationsBoard role={user.role} />;
}
