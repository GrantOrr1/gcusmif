import db from "./db";
import { TEAM_SEED, type TeamMember } from "@/data/team";
import { isSamePerson, slugifyName } from "./team";

// The roster lives in the `team_members` table and is edited on the site at
// /manage-team. Everything server-side reads it through getTeam().

export type RosterMember = TeamMember & { id: number };

type Row = {
  id: number;
  name: string;
  role: string;
  sector: string | null;
  email: string | null;
  marketing_outreach: number;
  sort_order: number;
};

// `next build` imports modules without a usable database (db.ts skips schema
// setup then), so fall back to the seed list during the build only.
const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

function fromRow(row: Row): RosterMember {
  const m: RosterMember = { id: row.id, name: row.name, role: row.role };
  if (row.sector) m.sector = row.sector;
  if (row.email) m.email = row.email;
  if (row.marketing_outreach) m.marketingOutreach = true;
  return m;
}

/** Every team member, in roster order. */
export function getTeam(): RosterMember[] {
  if (isBuildPhase) return TEAM_SEED.map((m, i) => ({ ...m, id: -(i + 1) }));
  const rows = db.prepare("SELECT * FROM team_members ORDER BY sort_order, id").all() as Row[];
  return rows.map(fromRow);
}

/** The roster entry for a signed-in user's session name, if any. */
export function findTeamMember(sessionName: string | null | undefined): RosterMember | undefined {
  return getTeam().find((m) => isSamePerson(sessionName, m));
}

export function getTeamMember(id: number): RosterMember | undefined {
  const row = db.prepare("SELECT * FROM team_members WHERE id = ?").get(id) as Row | undefined;
  return row ? fromRow(row) : undefined;
}

type MemberFields = {
  role: string;
  sector: string | null;
  email: string | null;
  marketingOutreach: boolean;
};

export function addTeamMember(data: MemberFields & { name: string }): RosterMember {
  const next = (db.prepare("SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM team_members").get() as { n: number }).n;
  const result = db
    .prepare(
      "INSERT INTO team_members (name, role, sector, email, marketing_outreach, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(data.name, data.role, data.sector, data.email, data.marketingOutreach ? 1 : 0, next);
  return getTeamMember(Number(result.lastInsertRowid))!;
}

export function updateTeamMember(id: number, data: MemberFields): RosterMember | undefined {
  db.prepare(
    `UPDATE team_members
        SET role = ?, sector = ?, email = ?, marketing_outreach = ?, updated_at = datetime('now')
      WHERE id = ?`
  ).run(data.role, data.sector, data.email, data.marketingOutreach ? 1 : 0, id);
  return getTeamMember(id);
}

export function removeTeamMember(id: number): void {
  db.prepare("DELETE FROM team_members WHERE id = ?").run(id);
}

// ---- Roster lookups (formerly in lib/team.ts, which must stay client-safe) ----

function seniorityRank(role: string): number {
  if (role.includes("Portfolio Manager")) return 0;
  if (role.includes("Sector Head")) return 1;
  if (role.includes("Senior Analyst")) return 2;
  return 3;
}

function bySeniority<T extends TeamMember>(members: T[]): T[] {
  return [...members].sort((a, b) => seniorityRank(a.role) - seniorityRank(b.role));
}

export function teamBySlug(slug: string): RosterMember | undefined {
  return getTeam().find((m) => slugifyName(m.name) === slug);
}

export function teammatesInSector(sector: string, excludeName: string): RosterMember[] {
  return bySeniority(getTeam().filter((m) => m.sector === sector && m.name !== excludeName));
}

export function sectorHeads(): RosterMember[] {
  return bySeniority(getTeam().filter((m) => m.role.includes("Sector Head")));
}

/** Analysts/sector head covering a given sector label; falls back to the Portfolio Manager. */
export function coverageForSector(sector: string | undefined): RosterMember[] {
  const team = getTeam();
  const inSector = bySeniority(team.filter((m) => m.sector === sector));
  if (inSector.length > 0) return inSector;
  const pm = team.find((m) => m.role === "Portfolio Manager");
  return pm ? [pm] : [];
}
