"use client";

import { useMemo, useState } from "react";
import type { ApplicationFieldName, ApplicationInput } from "@/lib/applicationForm";
import { APPLICATION_FIELDS } from "@/lib/applicationForm";
import {
  REVIEW_NOTES_MAX,
  REVIEW_STATUSES,
  REVIEW_STATUS_LABELS,
  formatSubmittedAt,
  type ReviewStatus,
} from "@/lib/applicationReview";

export type ReviewApplication = ApplicationInput & {
  id: number;
  hasResume: boolean;
  resumeFileName: string | null;
  reviewStatus: ReviewStatus;
  reviewNotes: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  submittedAt: string;
};

const STATUS_STYLES: Record<ReviewStatus, string> = {
  new: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  reviewing: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  interview: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  accepted: "bg-positive/15 text-positive",
  declined: "bg-negative/15 text-negative",
};

// Shown as a compact grid at the top of the detail view; everything else is a written answer.
const CONTACT_FIELDS = new Set<ApplicationFieldName>(["firstName", "lastName", "email", "phone", "linkedin"]);
const ACADEMIC_FIELDS = new Set<ApplicationFieldName>(["major", "hasMinor", "minor", "semestersCompleted", "expectedGraduation"]);
const WRITTEN_FIELDS = APPLICATION_FIELDS.filter((f) => !CONTACT_FIELDS.has(f.name) && !ACADEMIC_FIELDS.has(f.name));

function StatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <span className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${STATUS_STYLES[status]}`}>
      {REVIEW_STATUS_LABELS[status]}
    </span>
  );
}

export default function ApplicationsReview({ initialApplications }: { initialApplications: ReviewApplication[] }) {
  const [apps, setApps] = useState(initialApplications);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ReviewStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<number | null>(initialApplications[0]?.id ?? null);

  const counts = useMemo(() => {
    const c = Object.fromEntries(REVIEW_STATUSES.map((s) => [s, 0])) as Record<ReviewStatus, number>;
    for (const a of apps) c[a.reviewStatus]++;
    return c;
  }, [apps]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps.filter((a) => {
      if (filter !== "all" && a.reviewStatus !== filter) return false;
      if (!q) return true;
      return [a.firstName, a.lastName, `${a.firstName} ${a.lastName}`, a.email, a.major, a.minor].some((v) =>
        v.toLowerCase().includes(q)
      );
    });
  }, [apps, query, filter]);

  const selected = apps.find((a) => a.id === selectedId) ?? null;

  function patchLocal(id: number, patch: Partial<ReviewApplication>) {
    setApps((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }

  function select(id: number) {
    setSelectedId(id);
    // On narrow screens the detail sits below the list; bring it into view.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => document.getElementById("application-detail")?.scrollIntoView({ behavior: "smooth" }));
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Review Applications</h1>
          <p className="mt-1 text-sm text-muted">
            {apps.length} {apps.length === 1 ? "application" : "applications"} submitted. Status and notes are only
            visible to Sector Heads and the Portfolio Managers.
          </p>
        </div>
        {apps.length > 0 && (
          <a
            download
            href="/api/applications/export"
            className="rounded-full border border-border px-4 py-2 text-[14px] font-medium transition-colors hover:border-brand hover:text-brand"
          >
            Download CSV
          </a>
        )}
      </div>

      {apps.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-12 text-center">
          <p className="text-[17px] font-semibold">No applications yet</p>
          <p className="mt-2 text-sm text-muted">Submitted applications will appear here as they come in.</p>
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email or major…"
              aria-label="Search applications"
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 text-[14px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/25 sm:max-w-xs"
            />
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
              {(["all", ...REVIEW_STATUSES] as const).map((s) => {
                const active = filter === s;
                const n = s === "all" ? apps.length : counts[s];
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setFilter(s)}
                    aria-pressed={active}
                    className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      active ? "bg-foreground text-background" : "bg-surface text-muted hover:text-foreground"
                    }`}
                  >
                    {s === "all" ? "All" : REVIEW_STATUS_LABELS[s]} <span className="tabular-nums opacity-70">{n}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
            <ul className="flex max-h-[70vh] flex-col gap-2 overflow-y-auto pr-1 lg:sticky lg:top-20 lg:self-start">
              {visible.length === 0 && <li className="px-2 py-6 text-center text-sm text-muted">No matches.</li>}
              {visible.map((a) => {
                const active = a.id === selectedId;
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => select(a.id)}
                      aria-current={active}
                      className={`w-full rounded-xl border px-4 py-3 text-left transition-colors ${
                        active ? "border-brand bg-brand/5" : "border-border bg-surface hover:border-brand/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-semibold">
                          {a.firstName} {a.lastName}
                        </p>
                        <StatusBadge status={a.reviewStatus} />
                      </div>
                      <p className="mt-0.5 truncate text-[13px] text-muted">
                        {a.major} · {a.expectedGraduation}
                      </p>
                      <p className="mt-1 text-[12px] text-muted">
                        {formatSubmittedAt(a.submittedAt, { hour: undefined, minute: undefined })}
                        {a.hasResume && " · Resume"}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div id="application-detail" className="min-w-0 scroll-mt-20">
              {selected ? (
                <ApplicationDetail key={selected.id} app={selected} onChange={(p) => patchLocal(selected.id, p)} />
              ) : (
                <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted">
                  Select an application to review it.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ApplicationDetail({
  app,
  onChange,
}: {
  app: ReviewApplication;
  onChange: (patch: Partial<ReviewApplication>) => void;
}) {
  const [notes, setNotes] = useState(app.reviewNotes);
  const [saving, setSaving] = useState<"status" | "notes" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedNotes, setSavedNotes] = useState(false);

  async function save(patch: { status?: ReviewStatus; notes?: string }, which: "status" | "notes") {
    setSaving(which);
    setError(null);
    setSavedNotes(false);
    try {
      const res = await fetch(`/api/applications/${app.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Couldn't save.");
      onChange(data);
      if (which === "notes") setSavedNotes(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setSaving(null);
    }
  }

  const academics: [string, string][] = [
    ["Major", app.major],
    ["Minor", app.hasMinor === "Yes" ? app.minor : "None"],
    ["Semesters completed", app.semestersCompleted],
    ["Expected graduation", app.expectedGraduation],
  ];

  return (
    <article className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">
            {app.firstName} {app.lastName}
          </h2>
          <p className="mt-1 text-[13px] text-muted">Submitted {formatSubmittedAt(app.submittedAt)}</p>
        </div>
        <StatusBadge status={app.reviewStatus} />
      </header>

      <div className="mt-5 flex flex-wrap gap-2 text-[14px]">
        <a href={`mailto:${app.email}`} className="rounded-full border border-border px-3.5 py-1.5 hover:border-brand hover:text-brand">
          {app.email}
        </a>
        <a href={`tel:${app.phone.replace(/\D/g, "")}`} className="rounded-full border border-border px-3.5 py-1.5 hover:border-brand hover:text-brand">
          {app.phone}
        </a>
        {app.linkedin && (
          <a
            href={app.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-border px-3.5 py-1.5 hover:border-brand hover:text-brand"
          >
            LinkedIn ↗
          </a>
        )}
        {app.hasResume ? (
          <a
            href={`/api/applications/${app.id}/resume`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-brand px-3.5 py-1.5 font-medium text-white hover:bg-brand-hover"
          >
            View Resume ↗
          </a>
        ) : (
          <span className="rounded-full border border-dashed border-border px-3.5 py-1.5 text-muted">No resume</span>
        )}
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl bg-background p-4 sm:grid-cols-4">
        {academics.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[12px] font-medium uppercase tracking-wide text-muted">{label}</dt>
            <dd className="mt-1 break-words text-[14px] font-semibold">{value || "—"}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 space-y-5">
        {WRITTEN_FIELDS.map((f) => (
          <section key={f.name}>
            <h3 className="text-[14px] font-semibold">{f.label}</h3>
            <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-body">
              {app[f.name] || <span className="text-muted">No answer</span>}
            </p>
          </section>
        ))}
      </div>

      <section className="mt-8 border-t border-border pt-6" aria-label="Review">
        <h3 className="text-[14px] font-semibold">Status</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {REVIEW_STATUSES.map((s) => {
            const active = app.reviewStatus === s;
            return (
              <button
                key={s}
                type="button"
                disabled={saving !== null}
                onClick={() => !active && save({ status: s }, "status")}
                aria-pressed={active}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors disabled:opacity-60 ${
                  active ? STATUS_STYLES[s] + " ring-1 ring-current" : "bg-background text-muted hover:text-foreground"
                }`}
              >
                {REVIEW_STATUS_LABELS[s]}
              </button>
            );
          })}
        </div>

        <label htmlFor={`notes-${app.id}`} className="mt-5 block text-[14px] font-semibold">
          Reviewer notes
        </label>
        <textarea
          id={`notes-${app.id}`}
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setSavedNotes(false);
          }}
          maxLength={REVIEW_NOTES_MAX}
          rows={4}
          placeholder="Impressions, interview feedback, follow-ups…"
          className="mt-1.5 w-full resize-y rounded-lg border border-border bg-background px-3.5 py-2.5 text-[14px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/25"
        />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={saving !== null || notes === app.reviewNotes}
            onClick={() => save({ notes }, "notes")}
            className="rounded-full bg-brand px-4 py-1.5 text-[14px] font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
          >
            {saving === "notes" ? "Saving…" : "Save notes"}
          </button>
          {savedNotes && <span className="text-[13px] text-positive">Saved</span>}
          {error && (
            <span role="alert" className="text-[13px] text-negative">
              {error}
            </span>
          )}
          {app.reviewedBy && app.reviewedAt && (
            <span className="ml-auto text-[12px] text-muted">
              Last updated by {app.reviewedBy}, {formatSubmittedAt(app.reviewedAt)}
            </span>
          )}
        </div>
      </section>
    </article>
  );
}
