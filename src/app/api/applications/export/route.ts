import { NextResponse } from "next/server";
import { getApplicationReviewer } from "@/lib/applicationAccess";
import { APPLICATION_FIELDS } from "@/lib/applicationForm";
import { REVIEW_STATUS_LABELS, formatSubmittedAt } from "@/lib/applicationReview";
import { listApplications } from "@/lib/applicationStore";

function csvCell(v: string): string {
  // Neutralize spreadsheet formulas (CSV injection) and quote every cell.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

// Downloads every application as a CSV for Portfolio Managers.
export async function GET() {
  if (!(await getApplicationReviewer())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const header = [
    "Submitted (Arizona)",
    "Status",
    ...APPLICATION_FIELDS.map((f) => f.label),
    "Resume Attached",
    "Review Notes",
    "Last Reviewed By",
  ];
  const rows = listApplications().map((a) => [
    formatSubmittedAt(a.submittedAt),
    REVIEW_STATUS_LABELS[a.reviewStatus],
    ...APPLICATION_FIELDS.map((f) => a[f.name]),
    a.resumeFile ? "Yes" : "No",
    a.reviewNotes,
    a.reviewedBy ?? "",
  ]);

  const csv = "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const date = new Date().toLocaleDateString("en-CA", { timeZone: "America/Phoenix" });
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="SMIF Applications ${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
