import { NextRequest, NextResponse } from "next/server";
import { PASSWORD_MIN_LENGTH, getLoginForName, isUsernameTaken, upsertLogin, viewPasswordForName } from "@/lib/analysts";
import { getTeamManager } from "@/lib/teamAdmin";
import { getTeamMember } from "@/lib/teamStore";

const USERNAME_RE = /^[A-Za-z0-9._-]{3,40}$/;

// Portfolio Managers view one member's password (only passwords set on the site are viewable).
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const manager = await getTeamManager();
  if (!manager) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = Number((await params).id);
  const member = Number.isInteger(id) ? getTeamMember(id) : undefined;
  if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const password = viewPasswordForName(member.name);
  if (password === null) {
    return NextResponse.json(
      { error: "This password can't be viewed. Reset it here to make it viewable." },
      { status: 404, headers: { "Cache-Control": "private, no-store" } }
    );
  }
  console.info(`[manage-team] ${manager.name} viewed the password for ${member.name}`);
  return NextResponse.json({ password }, { headers: { "Cache-Control": "private, no-store" } });
}

// Portfolio Managers create a member's login, change its username, or set a new password.
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const manager = await getTeamManager();
  if (!manager) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = Number((await params).id);
  const member = Number.isInteger(id) ? getTeamMember(id) : undefined;
  if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" && body.password !== "" ? body.password : undefined;

  if (!USERNAME_RE.test(username)) {
    return NextResponse.json(
      { error: "Usernames are 3–40 characters: letters, numbers, dots, dashes or underscores." },
      { status: 400 }
    );
  }
  if (isUsernameTaken(username, member.name)) {
    return NextResponse.json({ error: `The username ${username} is already taken.` }, { status: 409 });
  }
  if (password !== undefined) {
    if (password.length < PASSWORD_MIN_LENGTH) {
      return NextResponse.json({ error: `Passwords must be at least ${PASSWORD_MIN_LENGTH} characters.` }, { status: 400 });
    }
    if (password.length > 72) {
      // bcrypt ignores anything past 72 bytes
      return NextResponse.json({ error: "Passwords must be 72 characters or fewer." }, { status: 400 });
    }
  } else if (!getLoginForName(member.name)) {
    return NextResponse.json({ error: "Set a password to create this login." }, { status: 400 });
  }

  await upsertLogin(member.name, { username, password }, manager.name);
  return NextResponse.json({ username, passwordChanged: password !== undefined });
}
