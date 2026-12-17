import { NextResponse } from "next/server";
import { listLogins } from "@/lib/analysts";
import { getTeamManager } from "@/lib/teamAdmin";
import { viewingEnabled } from "@/lib/passwordVault";

// Portfolio Managers see each member's login username and whether its password can
// be viewed. Passwords themselves are only returned one at a time by
// GET /api/team/[id]/login.
export async function GET() {
  if (!(await getTeamManager())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const logins = Object.fromEntries(listLogins().map((l) => [l.name.toLowerCase(), l]));
  return NextResponse.json({ logins, viewingEnabled: viewingEnabled() }, { headers: { "Cache-Control": "private, no-store" } });
}
