"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { TeamMember } from "@/data/team";
import { slugifyName } from "@/lib/team";
import {
  ALUMNI_ADVISOR,
  MARKETING_TEAM,
  POSITIONS,
  TEAM_SECTORS,
  fixedSectorFor,
  isMarketingOnly,
  needsSectorChoice,
  positionOf,
  type Position,
} from "@/lib/teamPositions";

type Member = TeamMember & { id: number };
type Logins = Record<string, { username: string; viewable: boolean }>;

const PASSWORD_MIN = 8;
// No look-alike characters (0/O, 1/l/I), so a password read aloud or copied by hand works.
const PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function generatePassword(length = 12): string {
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, (b) => PASSWORD_CHARS[b % PASSWORD_CHARS.length]).join("");
}

function suggestUsername(name: string): string {
  return name.trim().replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

const FIELD =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/25";
const COLUMNS = "md:grid-cols-[1.3fr_1.1fr_1fr_auto_1.2fr_auto]";
const MARKETING_FILTER = "__marketing__";

function sectorOptions(current?: string): string[] {
  const list: string[] = [...TEAM_SECTORS];
  // Keep a member's existing non-standard sector (e.g. "Fixed Income Advisor") selectable.
  if (current && current !== ALUMNI_ADVISOR && !list.includes(current)) list.push(current);
  return list;
}

const NO_SECTOR = "__none__";
const MARKETING_ONLY: Position = "Marketing & Outreach only";

/**
 * Picking a sector in a row or the Add form. "No sector" (null) makes someone
 * Marketing & Outreach only; picking a real sector for a Marketing & Outreach only
 * member makes them an Analyst in that sector who stays on the Marketing & Outreach Team.
 */
function pickSector(
  pick: string | null,
  position: Position,
  set: { position: (p: Position) => void; sector: (s: string) => void; marketing: (v: boolean) => void }
) {
  if (pick === null) {
    set.position(MARKETING_ONLY);
    set.sector("");
    return;
  }
  if (isMarketingOnly(position)) {
    set.position("Analyst");
    set.marketing(true);
  }
  set.sector(pick);
}

async function send(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
  return data;
}

function describe(m: Member): string {
  const parts = [m.role];
  if (m.sector && !m.role.includes(m.sector)) parts.push(m.sector);
  if (m.marketingOutreach && m.role !== MARKETING_TEAM) parts.push(MARKETING_TEAM);
  return parts.join(", ");
}

export default function ManageTeam({ initialTeam, myId }: { initialTeam: Member[]; myId: number }) {
  const router = useRouter();
  const [team, setTeam] = useState(initialTeam);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState<string | null>(null);
  const [logins, setLogins] = useState<Logins | null>(null);
  const [viewingEnabled, setViewingEnabled] = useState(false);
  const [loginsError, setLoginsError] = useState<string | null>(null);
  const [loadingLogins, setLoadingLogins] = useState(false);

  async function toggleLogins() {
    if (logins) {
      setLogins(null);
      return;
    }
    setLoadingLogins(true);
    setLoginsError(null);
    try {
      const data = await send("/api/team/logins", "GET");
      setLogins(data.logins);
      setViewingEnabled(data.viewingEnabled);
    } catch (err) {
      setLoginsError(err instanceof Error ? err.message : "Couldn't load logins.");
    } finally {
      setLoadingLogins(false);
    }
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return team.filter((m) => {
      if (filter === MARKETING_FILTER ? !m.marketingOutreach : filter !== "all" && m.sector !== filter) return false;
      return !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q);
    });
  }, [team, query, filter]);

  const marketingCount = team.filter((m) => m.marketingOutreach).length;

  function changed(message: string) {
    setNotice(message);
    router.refresh(); // header menus and other server-rendered pieces pick up the new roster
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-foreground">Manage Team</h1>
      <p className="mt-1 text-sm text-muted">
        Add or remove SMIF members and set their position and sector. Changes show up across the site right away.
      </p>

      <AddMemberForm
        onAdded={(m) => {
          setTeam((t) => [...t, m]);
          changed(`${m.name} was added: ${describe(m)}.`);
        }}
      />

      {notice && (
        <p role="status" className="mt-4 rounded-lg border border-positive/40 bg-positive/10 px-3.5 py-2 text-[14px] text-positive">
          {notice}
        </p>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-semibold">
            Roster <span className="text-[15px] font-normal text-muted">({team.length})</span>
          </h2>
          <button
            type="button"
            onClick={toggleLogins}
            disabled={loadingLogins}
            aria-pressed={!!logins}
            className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors disabled:opacity-60 ${
              logins ? "bg-foreground text-background" : "border border-border hover:border-brand hover:text-brand"
            }`}
          >
            {loadingLogins ? "Loading…" : logins ? "Hide usernames & passwords" : "Show usernames & passwords"}
          </button>
          {loginsError && <span className="text-[13px] text-negative">{loginsError}</span>}
        </div>
        <div className="flex gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or role…"
            aria-label="Search roster"
            className={`${FIELD} sm:w-56`}
          />
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter roster" className={`${FIELD} w-auto`}>
            <option value="all">Everyone</option>
            <option value={MARKETING_FILTER}>
              {MARKETING_TEAM} ({marketingCount})
            </option>
            {[...sectorOptions(), ALUMNI_ADVISOR].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 overflow-hidden rounded-2xl border border-border">
        <div className={`hidden gap-3 bg-surface px-4 py-2.5 text-[12px] font-semibold uppercase tracking-wide text-muted md:grid ${COLUMNS}`}>
          <span>Name</span>
          <span>Position</span>
          <span>Sector</span>
          <span className="w-[84px] text-center" title={MARKETING_TEAM}>
            Mktg &amp; Outreach
          </span>
          <span>Email (optional)</span>
          <span className="w-[150px]" />
        </div>
        <ul className="divide-y divide-border">
          {visible.map((m) => (
            <MemberRow
              // Remount after a save so the row's form state resets to what the server stored.
              key={`${m.id}|${m.role}|${m.sector}|${m.email}|${m.marketingOutreach}`}
              member={m}
              isMe={m.id === myId}
              login={logins ? (logins[m.name.toLowerCase()] ?? null) : undefined}
              viewingEnabled={viewingEnabled}
              onLoginSaved={(username, passwordChanged) =>
                setLogins((l) => {
                  if (!l) return l;
                  const prev = l[m.name.toLowerCase()];
                  const viewable = passwordChanged ? viewingEnabled : !!prev?.viewable;
                  return { ...l, [m.name.toLowerCase()]: { username, viewable } };
                })
              }
              onSaved={(u) => {
                setTeam((t) => t.map((x) => (x.id === u.id ? u : x)));
                changed(`${u.name} is now ${describe(u)}.`);
              }}
              onRemoved={() => {
                setTeam((t) => t.filter((x) => x.id !== m.id));
                setLogins((l) => {
                  if (!l) return l;
                  const next = { ...l };
                  delete next[m.name.toLowerCase()];
                  return next;
                });
                changed(`${m.name} was removed from the team.`);
              }}
            />
          ))}
          {visible.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-muted">
              No members match the current search or filter.{" "}
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
                className="font-medium text-brand hover:underline"
              >
                Clear filters
              </button>
            </li>
          )}
        </ul>
      </div>

      <div className="mt-4 space-y-1.5 text-[13px] text-muted">
        <p>
          <strong className="font-semibold text-foreground">{MARKETING_TEAM}:</strong> tick the box to put someone on
          it alongside their sector role, or choose &ldquo;No sector&rdquo; in the sector list (same as the &ldquo;Marketing &amp; Outreach
          only&rdquo; position) for someone who is only on that team. Team members can edit the Calendar, About and Investor Thesis pages.
        </p>
        <p>
          Names can&apos;t be edited, because reports, attendance and coverage are linked to them. Removing someone keeps
          their past reports and attendance on file. The Portfolio Manager role is protected. Alumni Advisors get the
          same site access as the Portfolio Manager.
        </p>
      </div>
    </div>
  );
}

function SectorField({
  position,
  sector,
  onPick,
  current,
  label,
}: {
  position: Position;
  sector: string;
  onPick: (s: string | null) => void;
  current?: string;
  label: string;
}) {
  const locked = fixedSectorFor(position); // Alumni Advisors
  if (locked) {
    return (
      <select disabled aria-label={label} className={`${FIELD} opacity-70`}>
        <option>{locked}</option>
      </select>
    );
  }
  return (
    <select
      value={isMarketingOnly(position) ? NO_SECTOR : sector}
      onChange={(e) => onPick(e.target.value === NO_SECTOR ? null : e.target.value)}
      aria-label={label}
      required
      className={FIELD}
    >
      <option value="" disabled>
        Sector…
      </option>
      {sectorOptions(current).map((s) => (
        <option key={s}>{s}</option>
      ))}
      <option value={NO_SECTOR}>No sector (Marketing &amp; Outreach only)</option>
    </select>
  );
}

function MarketingBox({
  position,
  checked,
  onChange,
  label,
}: {
  position: Position;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  const forced = isMarketingOnly(position);
  return (
    <label className="flex w-[84px] items-center gap-2 md:justify-center" title={MARKETING_TEAM}>
      <input
        type="checkbox"
        checked={forced || checked}
        disabled={forced}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={label}
        className="h-4 w-4 accent-[var(--brand)] disabled:opacity-60"
      />
      <span className="text-[13px] text-muted md:hidden">Marketing &amp; Outreach</span>
    </label>
  );
}

/** Keeps the sector valid when the position changes. */
function sectorAfterPositionChange(next: Position, sector: string): string {
  const fixed = fixedSectorFor(next);
  if (fixed) return fixed;
  if (isMarketingOnly(next)) return "";
  return sector === ALUMNI_ADVISOR ? "" : sector;
}

function AddMemberForm({ onAdded }: { onAdded: (m: Member) => void }) {
  const [name, setName] = useState("");
  const [position, setPosition] = useState<Position>("Analyst");
  const [sector, setSector] = useState("");
  const [marketing, setMarketing] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const m = await send("/api/team", "POST", { name, position, sector, email, marketingOutreach: marketing });
      onAdded(m);
      setName("");
      setEmail("");
      setMarketing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add member.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-[15px] font-semibold">Add a member</h2>
      <div className="mt-3 grid items-center gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.1fr_1fr_auto_1.3fr_auto]">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          aria-label="Full name"
          required
          maxLength={80}
          className={FIELD}
        />
        <select
          value={position}
          onChange={(e) => {
            const p = e.target.value as Position;
            setPosition(p);
            setSector((s) => sectorAfterPositionChange(p, s));
          }}
          aria-label="Position"
          className={FIELD}
        >
          {POSITIONS.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <SectorField
          position={position}
          sector={sector}
          onPick={(pick) => pickSector(pick, position, { position: setPosition, sector: setSector, marketing: setMarketing })}
          label="Sector"
        />
        <MarketingBox position={position} checked={marketing} onChange={setMarketing} label={`On the ${MARKETING_TEAM}`} />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email (optional)"
          aria-label="Email (optional)"
          className={FIELD}
        />
        <button
          type="submit"
          disabled={busy || !name.trim() || (needsSectorChoice(position) && !sector)}
          className="rounded-full bg-brand px-5 py-2 text-[14px] font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
        >
          {busy ? "Adding…" : "Add"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-negative">
          {error}
        </p>
      )}
    </form>
  );
}

function MemberRow({
  member,
  isMe,
  login,
  viewingEnabled,
  onLoginSaved,
  onSaved,
  onRemoved,
}: {
  member: Member;
  isMe: boolean;
  /** undefined while logins are hidden; null when the member has no login. */
  login: { username: string; viewable: boolean } | null | undefined;
  viewingEnabled: boolean;
  onLoginSaved: (username: string, passwordChanged: boolean) => void;
  onSaved: (m: Member) => void;
  onRemoved: () => void;
}) {
  const savedPosition = positionOf(member.role);
  const [position, setPosition] = useState<Position | null>(savedPosition);
  const [sector, setSector] = useState(member.sector ?? "");
  const [marketing, setMarketing] = useState(!!member.marketingOutreach);
  const [email, setEmail] = useState(member.email ?? "");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty =
    position !== savedPosition ||
    sector !== (member.sector ?? "") ||
    marketing !== !!member.marketingOutreach ||
    email !== (member.email ?? "");
  const canSave = !!position && (!needsSectorChoice(position) || !!sector);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      onSaved(await send(`/api/team/${member.id}`, "PATCH", { position, sector, email, marketingOutreach: marketing }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await send(`/api/team/${member.id}`, "DELETE");
      onRemoved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't remove.");
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <li className={`px-4 py-3 ${dirty ? "bg-brand/5" : ""}`}>
      <div className={`grid items-center gap-2 md:gap-3 ${COLUMNS}`}>
        <div className="min-w-0">
          <Link href={`/team/${slugifyName(member.name)}`} className="truncate font-semibold hover:text-brand">
            {member.name}
          </Link>
          {isMe && <span className="ml-2 text-[12px] text-muted">(you)</span>}
          <p className="text-[12px] text-muted md:hidden">{describe(member)}</p>
        </div>

        {savedPosition && position ? (
          <>
            <select
              value={position}
              onChange={(e) => {
                const p = e.target.value as Position;
                setPosition(p);
                setSector((s) => sectorAfterPositionChange(p, s));
              }}
              aria-label={`${member.name} position`}
              className={FIELD}
            >
              {POSITIONS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <SectorField
              position={position}
              sector={sector}
              onPick={(pick) =>
                pickSector(pick, position, { position: setPosition, sector: setSector, marketing: setMarketing })
              }
              current={member.sector}
              label={`${member.name} sector`}
            />
            <MarketingBox
              position={position}
              checked={marketing}
              onChange={setMarketing}
              label={`${member.name} on the ${MARKETING_TEAM}`}
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="—"
              aria-label={`${member.name} email`}
              className={FIELD}
            />
          </>
        ) : (
          <>
            <p className="text-[14px] font-medium">{member.role}</p>
            <p className="text-[14px] text-muted">{member.sector ?? "—"}</p>
            <span className="w-[84px] text-center text-[13px] text-muted">{member.marketingOutreach ? "Yes" : "—"}</span>
            <p className="truncate text-[14px] text-muted">{member.email ?? "—"}</p>
          </>
        )}

        <div className="flex w-[150px] items-center justify-end gap-2">
          {!savedPosition ? (
            <span className="text-[12px] text-muted">Protected</span>
          ) : confirming ? (
            <>
              <button
                type="button"
                onClick={remove}
                disabled={busy}
                className="rounded-full bg-negative px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Removing…" : "Confirm"}
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="text-[13px] text-muted hover:text-foreground">
                Cancel
              </button>
            </>
          ) : (
            <>
              {dirty && (
                <button
                  type="button"
                  onClick={save}
                  disabled={busy || !canSave}
                  className="rounded-full bg-brand px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
                >
                  {busy ? "Saving…" : "Save"}
                </button>
              )}
              {!isMe && !dirty && (
                <button
                  type="button"
                  onClick={() => setConfirming(true)}
                  className="rounded-full px-3 py-1.5 text-[13px] text-muted hover:bg-negative/10 hover:text-negative"
                >
                  Remove
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {login !== undefined && (
        <LoginPanel member={member} login={login} viewingEnabled={viewingEnabled} onSaved={onLoginSaved} />
      )}
      {confirming && (
        <p className="mt-2 text-[13px] text-negative">
          Remove {member.name} from the SMIF team?{login ? " Their login will be deleted too." : ""}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-negative">
          {error}
        </p>
      )}
    </li>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {!open && <path d="M3 3l18 18" />}
    </svg>
  );
}

function LoginPanel({
  member,
  login,
  viewingEnabled,
  onSaved,
}: {
  member: Member;
  login: { username: string; viewable: boolean } | null;
  viewingEnabled: boolean;
  onSaved: (username: string, passwordChanged: boolean) => void;
}) {
  const username = login?.username ?? null;
  const [revealed, setRevealed] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);

  async function toggleReveal() {
    if (revealed !== null) {
      setRevealed(null);
      return;
    }
    setRevealing(true);
    setError(null);
    try {
      setRevealed((await send(`/api/team/${member.id}/login`, "GET")).password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't show the password.");
    } finally {
      setRevealing(false);
    }
  }

  const eyeTitle = !viewingEnabled
    ? "Password viewing isn't set up on this server (PASSWORD_VIEW_KEY)."
    : login?.viewable
      ? revealed !== null
        ? "Hide password"
        : "View password"
      : "Set before passwords were viewable. Reset it here to make it viewable.";
  const [editing, setEditing] = useState(false);
  const [newUsername, setNewUsername] = useState(username ?? suggestUsername(member.name));
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Shown once after a reset so the PM can pass it on; never stored or retrievable later.
  const [issued, setIssued] = useState<{ username: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const creating = username === null;
  const unchanged = !creating && newUsername.trim() === username && password === "";

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await send(`/api/team/${member.id}/login`, "PUT", { username: newUsername, password });
      onSaved(res.username, res.passwordChanged);
      setRevealed(null);
      setIssued(password ? { username: res.username, password } : null);
      setPassword("");
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the login.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(`Username: ${issued.username}\nPassword: ${issued.password}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-dashed border-border bg-background/60 px-4 py-3 text-[13px]">
      {!editing ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-muted">
            Username:{" "}
            {username ? (
              <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[13px] text-foreground">{username}</code>
            ) : (
              <span className="font-medium text-negative">No login yet</span>
            )}
          </span>
          <span className="flex items-center gap-1.5 text-muted">
            Password:{" "}
            {!username ? (
              "—"
            ) : revealed !== null ? (
              <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[13px] text-foreground">{revealed}</code>
            ) : (
              <span className="font-mono tracking-widest">••••••••</span>
            )}
            {username && (
              <button
                type="button"
                onClick={toggleReveal}
                disabled={revealing || !viewingEnabled || !login?.viewable}
                title={eyeTitle}
                aria-label={eyeTitle}
                aria-pressed={revealed !== null}
                className="rounded-md p-1 text-muted hover:bg-surface hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted"
              >
                <EyeIcon open={revealed === null} />
              </button>
            )}
            {username && viewingEnabled && !login?.viewable && (
              <span className="text-[12px] text-muted/80">(reset to make viewable)</span>
            )}
          </span>
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setIssued(null);
              setNewUsername(username ?? suggestUsername(member.name));
            }}
            className="ml-auto rounded-full border border-border px-3 py-1 font-medium hover:border-brand hover:text-brand"
          >
            {creating ? "Create login" : "Change username / reset password"}
          </button>
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="block">
            <span className="text-muted">Username</span>
            <input
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              className={`${FIELD} mt-1 font-mono`}
            />
          </label>
          <label className="block">
            <span className="text-muted">
              {creating ? "Password" : "New password"}{" "}
              {!creating && <span className="text-muted/80">(leave blank to keep the current one)</span>}
            </span>
            <div className="mt-1 flex gap-2">
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                spellCheck={false}
                placeholder={`At least ${PASSWORD_MIN} characters`}
                className={`${FIELD} font-mono`}
              />
              <button
                type="button"
                onClick={() => setPassword(generatePassword())}
                className="shrink-0 rounded-lg border border-border px-3 font-medium hover:border-brand hover:text-brand"
              >
                Generate
              </button>
            </div>
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={busy || unchanged || (creating && password.length < PASSWORD_MIN)}
              className="rounded-full bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
            >
              {busy ? "Saving…" : creating ? "Create" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setPassword("");
                setError(null);
              }}
              className="px-2 text-muted hover:text-foreground"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-negative">
          {error}
        </p>
      )}

      {issued && (
        <div role="status" className="mt-3 rounded-lg border border-positive/40 bg-positive/10 px-3 py-2.5">
          <p className="font-semibold text-positive">New login for {member.name}</p>
          <p className="mt-1 font-mono text-foreground">
            Username: {issued.username}
            <br />
            Password: {issued.password}
          </p>
          <p className="mt-1 text-muted">
            Send this to {member.name.split(" ")[0]} now. The password can&apos;t be shown again once you leave this page.
          </p>
          <div className="mt-2 flex gap-3">
            <button type="button" onClick={copy} className="font-medium text-brand hover:underline">
              {copied ? "Copied" : "Copy"}
            </button>
            <button type="button" onClick={() => setIssued(null)} className="text-muted hover:text-foreground">
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
