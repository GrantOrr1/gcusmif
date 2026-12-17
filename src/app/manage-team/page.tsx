import { getTeamManager } from "@/lib/teamAdmin";
import { getTeam } from "@/lib/teamStore";
import ManageTeam from "@/components/team/ManageTeam";

export const metadata = {
  title: "Manage Team | Student Managed Investment Fund",
};

export default async function ManageTeamPage() {
  const manager = await getTeamManager();

  if (!manager) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold text-foreground">Manage Team</h1>
        <p className="mt-4 text-sm text-muted">This page is only available to the Portfolio Managers.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <ManageTeam initialTeam={getTeam()} myId={manager.id} />
    </div>
  );
}
