import { redirect } from "next/navigation";
import { BlogEditor } from "@/components/blog-editor";
import { getCurrentUser } from "@/lib/session";

export default async function BlogPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN" && user.role !== "MANAGER") redirect("/admin");
  return <BlogEditor />;
}
