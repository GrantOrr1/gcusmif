import fs from "node:fs";
import path from "node:path";
import db from "./db";
import { APPLICATION_FIELDS, type ApplicationInput } from "./applicationForm";
import { isReviewStatus, type ReviewStatus } from "./applicationReview";
import { UPLOADS_DIR } from "./reportUploads";

export type Application = ApplicationInput & {
  id: number;
  resumeFile: string | null;
  resumeFileName: string | null;
  reviewStatus: ReviewStatus;
  reviewNotes: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  submittedAt: string;
};

type Row = Record<string, string | number | null>;

// Column names come only from the fixed field list, never from user input.
const COLUMNS = APPLICATION_FIELDS.map((f) => f.column);

// Resumes are kept apart from team report uploads.
export const RESUMES_DIR = path.join(UPLOADS_DIR, "resumes");

function str(v: string | number | null | undefined): string | null {
  return v === null || v === undefined ? null : String(v);
}

function fromRow(row: Row): Application {
  const app = {
    id: Number(row.id),
    resumeFile: str(row.resume_file),
    resumeFileName: str(row.resume_file_name),
    reviewStatus: isReviewStatus(row.review_status) ? row.review_status : "new",
    reviewNotes: str(row.review_notes) ?? "",
    reviewedBy: str(row.reviewed_by),
    reviewedAt: str(row.reviewed_at),
    submittedAt: String(row.submitted_at),
  } as Application;
  for (const f of APPLICATION_FIELDS) app[f.name] = str(row[f.column]) ?? "";
  return app;
}

export function hasApplicationForEmail(email: string): boolean {
  return db.prepare("SELECT 1 FROM applications WHERE email = ?").get(email) !== undefined;
}

export function listApplications(): Application[] {
  const rows = db.prepare("SELECT * FROM applications ORDER BY submitted_at DESC, id DESC").all() as Row[];
  return rows.map(fromRow);
}

export function getApplication(id: number): Application | undefined {
  const row = db.prepare("SELECT * FROM applications WHERE id = ?").get(id) as Row | undefined;
  return row ? fromRow(row) : undefined;
}

export function updateApplicationReview(
  id: number,
  data: { status?: ReviewStatus; notes?: string },
  reviewedBy: string
): Application | undefined {
  const current = getApplication(id);
  if (!current) return undefined;
  db.prepare(
    `UPDATE applications
       SET review_status = ?, review_notes = ?, reviewed_by = ?, reviewed_at = datetime('now')
     WHERE id = ?`
  ).run(data.status ?? current.reviewStatus, data.notes ?? current.reviewNotes, reviewedBy, id);
  return getApplication(id);
}

/** Absolute path of an application's resume, or null if it has none / it's missing on disk. */
export function resumePath(app: Application): string | null {
  if (!app.resumeFile) return null;
  const full = path.join(/* turbopackIgnore: true */ RESUMES_DIR, path.basename(app.resumeFile));
  return fs.existsSync(full) ? full : null;
}

/** Writes a resume PDF to disk and returns its stored (basename-only) name. */
export function saveResume(originalName: string, buffer: Buffer): string {
  fs.mkdirSync(RESUMES_DIR, { recursive: true });
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
  const storedName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
  fs.writeFileSync(path.join(RESUMES_DIR, storedName), buffer);
  return storedName;
}

export function deleteResume(storedName: string): void {
  fs.rmSync(path.join(/* turbopackIgnore: true */ RESUMES_DIR, path.basename(storedName)), { force: true });
}

export function addApplication(
  data: ApplicationInput,
  resume: { storedName: string; originalName: string } | null = null
): Application {
  const columns = [...COLUMNS, "resume_file", "resume_file_name"];
  const result = db
    .prepare(`INSERT INTO applications (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`)
    .run(
      ...APPLICATION_FIELDS.map((f) => data[f.name] || null),
      resume?.storedName ?? null,
      resume?.originalName ?? null
    );

  return getApplication(Number(result.lastInsertRowid))!;
}
