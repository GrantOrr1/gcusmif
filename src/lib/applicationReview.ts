// Client-safe review constants shared by the review page and its API routes.

export const REVIEW_STATUSES = ["new", "reviewing", "interview", "accepted", "declined"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  new: "New",
  reviewing: "Under Review",
  interview: "Interview",
  accepted: "Accepted",
  declined: "Declined",
};

export function isReviewStatus(v: unknown): v is ReviewStatus {
  return typeof v === "string" && (REVIEW_STATUSES as readonly string[]).includes(v);
}

export const REVIEW_NOTES_MAX = 4000;

/** SQLite datetime('now') is UTC "YYYY-MM-DD HH:MM:SS"; show it in Arizona time. */
export function formatSubmittedAt(sqliteUtc: string, opts: Intl.DateTimeFormatOptions = {}): string {
  const d = new Date(sqliteUtc.replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return sqliteUtc;
  return d.toLocaleString("en-US", {
    timeZone: "America/Phoenix",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...opts,
  });
}
