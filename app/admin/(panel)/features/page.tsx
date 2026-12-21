import { redirect } from "next/navigation";
import { FeaturesEditor } from "@/components/features-editor";
import { getCurrentUser } from "@/lib/session";

export default async function FeaturesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN" && user.role !== "MANAGER") redirect("/admin");
  return <FeaturesEditor role={user.role} />;
}
