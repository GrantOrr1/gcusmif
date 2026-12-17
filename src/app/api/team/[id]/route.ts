import { NextRequest, NextResponse } from "next/server";
import { deleteLoginForName } from "@/lib/analysts";
import { getTeamManager, parseMemberInput } from "@/lib/teamAdmin";
import { positionOf } from "@/lib/teamPositions";
import { getTeamMember, removeTeamMember, updateTeamMember } from "@/lib/teamStore";

async function load(params: Promise<{ id: string }>) {
  const id = Number((await params).id);
  return Number.isInteger(id) ? getTeamMember(id) : undefined;
}

// Portfolio Managers change a member's position, sector or email.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getTeamManager())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const member = await load(params);
  if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!positionOf(member.role)) {
    return NextResponse.json({ error: `The ${member.role} role can't be changed here.` }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = parseMemberInput(body, { excludeId: member.id, currentSector: member.sector });
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const { role, sector, email, marketingOutreach } = parsed.value;
  const updated = updateTeamMember(member.id, { role, sector, email, marketingOutreach });
  return NextResponse.json(updated);
}

// Portfolio Managers remove a member from the roster. Their past reports,
// attendance and notes stay on file under their name.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const manager = await getTeamManager();
  if (!manager) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const member = await load(params);
  if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (member.id === manager.id) {
    return NextResponse.json({ error: "You can't remove yourself." }, { status: 400 });
  }
  if (!positionOf(member.role)) {
    return NextResponse.json({ error: `The ${member.role} can't be removed here.` }, { status: 400 });
  }

  removeTeamMember(member.id);
  // A removed member shouldn't be able to keep signing in.
  deleteLoginForName(member.name);
  return NextResponse.json({ ok: true });
}
