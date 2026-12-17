// Client-safe roster vocabulary shared by the Manage Team page and its API.

/** Positions the Manage Team tool can assign. */
export const POSITIONS = [
  "Mentee Analyst",
  "Analyst",
  "Senior Analyst",
  "Sector Head",
  "Alumni Advisor",
  "Marketing & Outreach only",
] as const;
export type Position = (typeof POSITIONS)[number];

/** The six investment sectors a member can be assigned to. */
export const TEAM_SECTORS = ["TMT", "Financials", "Healthcare", "Consumer", "Industrials", "Energy"] as const;

/**
 * Alumni Advisors aren't in an investment sector; their "sector" is the label
 * "Alumni Advisor", which is also what grants their PM-level access (see
 * hasPortfolioManagerAccess in lib/team.ts).
 */
export const ALUMNI_ADVISOR = "Alumni Advisor";

export const MARKETING_TEAM = "Marketing & Outreach Team";

/** Someone only on the Marketing & Outreach Team: no sector, always on that team. */
export function isMarketingOnly(position: Position | null): boolean {
  return position === "Marketing & Outreach only";
}

/** The sector a position is locked to, if any. */
export function fixedSectorFor(position: Position): string | null {
  return position === "Alumni Advisor" ? ALUMNI_ADVISOR : null;
}

/** Whether the position needs a sector chosen from the list. */
export function needsSectorChoice(position: Position): boolean {
  return !fixedSectorFor(position) && !isMarketingOnly(position);
}

export function isPosition(v: unknown): v is Position {
  return typeof v === "string" && (POSITIONS as readonly string[]).includes(v);
}

/** The stored role string, e.g. "Sector Head of Energy" or "Analyst". */
export function roleFor(position: Position, sector: string): string {
  if (position === "Sector Head") return `Sector Head of ${sector}`;
  if (position === "Marketing & Outreach only") return MARKETING_TEAM;
  return position;
}

/**
 * The editable position behind a stored role, or null for roles the tool doesn't
 * manage (Portfolio Manager, Alumni Advisor), which are shown read-only.
 */
export function positionOf(role: string): Position | null {
  if (role.startsWith("Sector Head")) return "Sector Head";
  if (role === MARKETING_TEAM) return "Marketing & Outreach only";
  return isPosition(role) ? role : null;
}
