import { auth } from "@/auth";
import { isPortfolioManagerOnly } from "./team";
import { findTeamMember, getTeam, type RosterMember } from "./teamStore";
import {
  ALUMNI_ADVISOR,
  TEAM_SECTORS,
  fixedSectorFor,
  isMarketingOnly,
  isPosition,
  roleFor,
  type Position,
} from "./teamPositions";

/** The signed-in member if they may manage the roster (Portfolio Managers only), else null. */
export async function getTeamManager(): Promise<RosterMember | null> {
  const session = await auth();
  const me = session ? findTeamMember(session.user?.name) : undefined;
  return me && isPortfolioManagerOnly(me) ? me : null;
}

export type MemberInput = {
  position: Position;
  role: string;
  sector: string | null;
  email: string | null;
  marketingOutreach: boolean;
};

/**
 * Validates a position/sector/email/Marketing & Outreach change. `currentSector` lets an
 * existing member keep a non-standard sector (e.g. "Fixed Income Advisor") they already have.
 */
export function parseMemberInput(
  body: Record<string, unknown> | null,
  opts: { excludeId?: number; currentSector?: string } = {}
): { ok: true; value: MemberInput } | { ok: false; error: string } {
  if (!body) return { ok: false, error: "Invalid request." };

  const position = body.position;
  if (!isPosition(position)) return { ok: false, error: "Choose a position." };

  const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return { ok: false, error: "That email address doesn't look valid." };
  }
  const email = rawEmail || null;

  // Marketing & Outreach only: no sector, and always on the team.
  if (isMarketingOnly(position)) {
    return { ok: true, value: { position, role: roleFor(position, ""), sector: null, email, marketingOutreach: true } };
  }

  const fixed = fixedSectorFor(position);
  const sector = fixed ?? (typeof body.sector === "string" ? body.sector.trim() : "");
  // Members may keep a non-standard sector they already have (e.g. "Fixed Income Advisor"),
  // but never the Alumni Advisor label unless they hold that position, since it grants access.
  const keepsCurrent = !!sector && sector === opts.currentSector && sector !== ALUMNI_ADVISOR;
  const allowed = !!fixed || (TEAM_SECTORS as readonly string[]).includes(sector) || keepsCurrent;
  if (!allowed) return { ok: false, error: "Choose a sector." };
  if (position === "Sector Head" && !(TEAM_SECTORS as readonly string[]).includes(sector)) {
    return { ok: false, error: "Sector Heads must lead one of the six sectors." };
  }

  const role = roleFor(position, sector);
  if (position === "Sector Head") {
    const existing = getTeam().find((m) => m.role === role && m.id !== opts.excludeId);
    if (existing) {
      return {
        ok: false,
        error: `${existing.name} is already ${role}. Change their position first, then assign the new head.`,
      };
    }
  }

  return { ok: true, value: { position, role, sector, email, marketingOutreach: body.marketingOutreach === true } };
}
