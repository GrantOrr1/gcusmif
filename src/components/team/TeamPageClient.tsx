"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { TeamMember } from "@/data/team";
import { slugifyName } from "@/lib/team";
import { MARKETING_TEAM } from "@/lib/teamPositions";
import Avatar from "@/components/team/Avatar";

const AVATAR_SIZE = 140;
const AVATAR_OVERLAP = AVATAR_SIZE / 2;

const SECTOR_ORDER = [
  "TMT",
  "Financials",
  "Healthcare",
  "Consumer",
  "Industrials",
  "Energy",
  "Industry Agnostic",
  // Unofficial sectors — advisory roles with no dedicated portfolio section,
  // shown here only so they have a home on the Team page.
  "Fixed Income Advisor",
  "Alumni Advisor",
];

function isLeadership(role: string): boolean {
  return role.includes("Portfolio Manager") || role.includes("Sector Head");
}

/** Only on the Marketing & Outreach Team, with no sector role. */
function isMarketingOnly(m: TeamMember): boolean {
  return m.role === MARKETING_TEAM;
}

function marketingGroup(members: TeamMember[]): Group[] {
  const team = members.filter((m) => m.marketingOutreach);
  return team.length > 0 ? [{ label: MARKETING_TEAM, members: team }] : [];
}

function isSeniorAnalyst(role: string): boolean {
  return role.includes("Senior Analyst");
}

type Group = { label: string; members: TeamMember[] };

function groupByPosition(members: TeamMember[]): Group[] {
  return [
    { label: "Leadership", members: members.filter((m) => isLeadership(m.role)) },
    { label: "Senior Analysts", members: members.filter((m) => isSeniorAnalyst(m.role)) },
    {
      label: "Analysts",
      members: members.filter((m) => !isLeadership(m.role) && !isSeniorAnalyst(m.role) && !isMarketingOnly(m)),
    },
    // Last on the Position view. Members can appear here as well as in their position group above.
    ...marketingGroup(members),
  ].filter((g) => g.members.length > 0);
}

function groupBySector(members: TeamMember[]): Group[] {
  const groups = SECTOR_ORDER.map((sector) => ({
    label: sector,
    members: members.filter((m) => m.sector === sector),
  })).filter((g) => g.members.length > 0);

  const unassigned = members.filter((m) => !m.sector && !isMarketingOnly(m));
  if (unassigned.length > 0) groups.push({ label: "Unassigned", members: unassigned });

  return groups;
}

function TeamGrid({ members }: { members: TeamMember[] }) {
  return (
    <div
      className="grid grid-cols-1 gap-x-4 sm:grid-cols-2 lg:grid-cols-3"
      style={{ rowGap: AVATAR_OVERLAP + 32 }}
    >
      {members.map((member) => (
        <Link
          key={member.name}
          href={`/team/${slugifyName(member.name)}`}
          className="relative flex flex-col items-center rounded-lg border border-border bg-surface px-6 pb-5 text-center transition-colors hover:border-brand"
          style={{ paddingTop: AVATAR_OVERLAP + 12 }}
        >
          <div className="absolute left-1/2 -translate-x-1/2" style={{ top: -AVATAR_OVERLAP }}>
            <Avatar name={member.name} photoUrl={member.photoUrl} size={AVATAR_SIZE} />
          </div>
          <h3 className="font-semibold text-foreground">{member.name}</h3>
          <p className="text-sm text-brand">{member.role}</p>
          {member.sector && !member.role.includes(member.sector) && (
            <p className="text-xs text-muted">{member.sector}</p>
          )}
          {member.marketingOutreach && !isMarketingOnly(member) && (
            <p className="mt-1 rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-medium text-brand">
              {MARKETING_TEAM}
            </p>
          )}
          {member.bio && <p className="mt-1 text-sm text-muted">{member.bio}</p>}
        </Link>
      ))}
    </div>
  );
}

type SortMode = "position" | "sector" | "marketing";

const SORT_MODES: { mode: SortMode; label: string }[] = [
  { mode: "position", label: "Position" },
  { mode: "sector", label: "Sector" },
  { mode: "marketing", label: "Marketing & Outreach" },
];

export default function TeamPageClient({ team }: { team: TeamMember[] }) {
  const [sortMode, setSortMode] = useState<SortMode>("position");

  const groups = useMemo(() => {
    if (sortMode === "position") return groupByPosition(team);
    if (sortMode === "sector") return groupBySector(team);
    return marketingGroup(team);
  }, [sortMode, team]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-foreground">Team</h1>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">Sort by</p>
        <div className="flex flex-wrap gap-2">
          {SORT_MODES.map(({ mode, label }) => (
            <button
              key={mode}
              onClick={() => setSortMode(mode)}
              aria-pressed={sortMode === mode}
              className={`rounded-md px-3 py-2 text-sm font-medium ${
                sortMode === mode ? "bg-brand text-white" : "border border-border text-muted hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {groups.map((group, i) => (
          <section key={group.label} className={i > 0 ? "mt-10" : undefined}>
            <h2
              className="text-lg font-semibold text-foreground"
              style={{ marginBottom: AVATAR_OVERLAP + 24 }}
            >
              {group.label}
            </h2>
            <TeamGrid members={group.members} />
          </section>
        ))}
      </div>
    </div>
  );
}
