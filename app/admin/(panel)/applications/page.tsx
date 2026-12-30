import { redirect } from "next/navigation";
import { ApplicationsBoard } from "@/components/applications-board";
import { stuckCount } from "@/lib/care-software";
import { getCurrentUser } from "@/lib/session";

export default async function ApplicationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN" && user.role !== "MANAGER" && user.role !== "STAFF") redirect("/admin");
  const stuck = await stuckCount();
  return (
    <>
      {stuck > 0 && (
        <p role="status">
          {stuck === 1 ? "1 form has" : `${stuck} forms have`} not reached the care software yet. The site keeps trying, so check here and follow up if it is urgent.
        </p>
      )}
      <ApplicationsBoard role={user.role} />
    </>
  );
}
