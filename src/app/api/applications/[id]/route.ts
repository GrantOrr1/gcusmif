import { NextRequest, NextResponse } from "next/server";
import { getApplicationReviewer } from "@/lib/applicationAccess";
import { REVIEW_NOTES_MAX, isReviewStatus, type ReviewStatus } from "@/lib/applicationReview";
import { updateApplicationReview } from "@/lib/applicationStore";

// Portfolio Managers update an application's review status and private notes.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const reviewer = await getApplicationReviewer();
  if (!reviewer) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const id = Number((await params).id);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const update: { status?: ReviewStatus; notes?: string } = {};

  if (body && "status" in body) {
    if (!isReviewStatus(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    update.status = body.status;
  }
  if (body && "notes" in body) {
    if (typeof body.notes !== "string") {
      return NextResponse.json({ error: "Invalid notes" }, { status: 400 });
    }
    update.notes = body.notes.slice(0, REVIEW_NOTES_MAX);
  }
  if (update.status === undefined && update.notes === undefined) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const app = updateApplicationReview(id, update, reviewer.name);
  if (!app) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({
    reviewStatus: app.reviewStatus,
    reviewNotes: app.reviewNotes,
    reviewedBy: app.reviewedBy,
    reviewedAt: app.reviewedAt,
  });
}
