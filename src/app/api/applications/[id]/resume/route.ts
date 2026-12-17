import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import { getApplicationReviewer } from "@/lib/applicationAccess";
import { getApplication, resumePath } from "@/lib/applicationStore";

// Serves an applicant's resume PDF to Portfolio Managers only.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getApplicationReviewer())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const id = Number((await params).id);
  const app = Number.isInteger(id) ? getApplication(id) : undefined;
  const full = app ? resumePath(app) : null;
  if (!app || !full) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  const fileName = `${app.firstName} ${app.lastName} Resume.pdf`.replace(/[^a-zA-Z0-9 ._-]/g, "");
  return new NextResponse(fs.readFileSync(full), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
