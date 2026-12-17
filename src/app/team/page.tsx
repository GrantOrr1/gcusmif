import { connection } from "next/server";
import TeamPageClient from "@/components/team/TeamPageClient";
import { getTeam } from "@/lib/teamStore";

export const metadata = {
  title: "Team | Student Managed Investment Fund",
};

export default async function TeamPage() {
  await connection(); // the roster is edited live, so never prerender it
  return <TeamPageClient team={getTeam()} />;
}
