import { redirect } from "next/navigation";
import { ChatAdmin } from "@/components/chat-admin";
import { getCurrentUser } from "@/lib/session";

export default async function ChatPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN" && user.role !== "MANAGER") redirect("/admin");
  return <ChatAdmin />;
}
