import type { TeamMember } from "@/data/team";

// Client-safe helpers only. Roster lookups (teamBySlug, sectorHeads, ...) live in
// lib/teamStore.ts because they read the database.

export function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function isSamePerson(sessionName: string | null | undefined, person: TeamMember) {
  if (!sessionName) return false;
  return sessionName.trim().toLowerCase() === person.name.trim().toLowerCase();
}

/**
 * Grant Orr has been granted the same access powers as the Portfolio Manager,
 * in addition to his own Senior Analyst title — a one-off exception, not a
 * role change, so his displayed title/sector stay unchanged everywhere.
 *
 * The Alumni Advisor tier gets the same access by design (not a one-off) —
 * whoever holds that title going forward should get it too — except for
 * actually editing attendance entries, which stays limited to Sector Heads;
 * see the attendance page/API routes, where "canEdit" is checked separately
 * from this function.
 */
export function hasPortfolioManagerAccess(person: TeamMember | null | undefined): boolean {
  if (!person) return false;
  return (
    person.role === "Portfolio Manager" || person.name === "Grant Orr" || person.sector === "Alumni Advisor"
  );
}

/**
 * Reviewing applications and managing the roster are limited to the Portfolio Managers themselves
 * (the "Portfolio Manager" title, plus Grant Orr) — narrower than
 * hasPortfolioManagerAccess, which also covers the Alumni Advisor.
 */
export function isPortfolioManagerOnly(person: TeamMember | null | undefined): boolean {
  if (!person) return false;
  return person.role === "Portfolio Manager" || person.name === "Grant Orr";
}

/** Reviewing student applications: the Portfolio Managers (incl. Grant Orr) and every Sector Head. */
export function canReviewApplications(person: TeamMember | null | undefined): boolean {
  if (!person) return false;
  return isPortfolioManagerOnly(person) || person.role.includes("Sector Head");
}

/**
 * Members of the Marketing & Outreach Team (managed at /manage-team) handle
 * marketing/content for the fund and get edit access to the Calendar, Investor
 * Thesis, and About pages specifically — not the broader Portfolio Manager
 * access those same pages' other gates imply for everyone else.
 */
export function hasContentEditorAccess(person: TeamMember | null | undefined): boolean {
  if (!person) return false;
  return (
    hasPortfolioManagerAccess(person) || !!person.marketingOutreach
  );
}
