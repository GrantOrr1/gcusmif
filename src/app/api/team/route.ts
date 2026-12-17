import { NextRequest, NextResponse } from "next/server";
import { getTeamManager, parseMemberInput } from "@/lib/teamAdmin";
import { addTeamMember, getTeam } from "@/lib/teamStore";

// Portfolio Managers add a member to the roster.
export async function POST(req: NextRequest) {
  if (!(await getTeamManager())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  if (!name) return NextResponse.json({ error: "Enter the person's full name." }, { status: 400 });
  if (name.length > 80) return NextResponse.json({ error: "That name is too long." }, { status: 400 });
  if (getTeam().some((m) => m.name.toLowerCase() === name.toLowerCase())) {
    return NextResponse.json({ error: `${name} is already on the team.` }, { status: 409 });
  }

  const parsed = parseMemberInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const { role, sector, email, marketingOutreach } = parsed.value;
  const member = addTeamMember({ name, role, sector, email, marketingOutreach });
  return NextResponse.json(member, { status: 201 });
}
