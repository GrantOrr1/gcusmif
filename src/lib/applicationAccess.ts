import { auth } from "@/auth";
import type { TeamMember } from "@/data/team";
import { getTeam } from "./teamStore";
import { canReviewApplications, isSamePerson } from "./team";

/** The signed-in team member if they may review applications (Portfolio Managers and Sector Heads), else null. */
export async function getApplicationReviewer(): Promise<TeamMember | null> {
  const session = await auth();
  if (!session) return null;
  const me = getTeam().find((m) => isSamePerson(session.user?.name, m));
  return me && canReviewApplications(me) ? me : null;
}
