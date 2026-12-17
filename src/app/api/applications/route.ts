import { NextRequest, NextResponse } from "next/server";
import {
  RESUME_MAX_BYTES,
  RESUME_MAX_LABEL,
  applicationsAreOpen,
  normalizeApplication,
  validateApplication,
} from "@/lib/applicationForm";
import { addApplication, deleteResume, hasApplicationForEmail, saveResume } from "@/lib/applicationStore";

const DUPLICATE = "An application has already been submitted with this email.";

// Public endpoint: applicants are not logged in. Expects multipart form data:
// one string field per question, plus an optional "resume" PDF file.
export async function POST(req: NextRequest) {
  // Locally (`next dev`) submissions are always accepted so the form can be tested early.
  if (process.env.NODE_ENV === "production" && !applicationsAreOpen()) {
    return NextResponse.json({ error: "Applications are not open yet." }, { status: 403 });
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const raw: Record<string, unknown> = {};
  for (const [key, value] of formData) if (typeof value === "string") raw[key] = value;

  const input = normalizeApplication(raw);
  const errors: Record<string, string | undefined> = validateApplication(input);

  // Resume is optional, but if one is attached it must be a real PDF under the size limit.
  const resume = formData.get("resume");
  let resumeBuffer: Buffer | null = null;
  if (resume instanceof File && resume.size > 0) {
    if (resume.size > RESUME_MAX_BYTES) {
      errors.resume = `Your resume must be under ${RESUME_MAX_LABEL}.`;
    } else {
      const buffer = Buffer.from(await resume.arrayBuffer());
      if (!resume.name.toLowerCase().endsWith(".pdf") || buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
        errors.resume = "Your resume must be a PDF file.";
      } else {
        resumeBuffer = buffer;
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ error: "Please fix the highlighted fields.", fields: errors }, { status: 400 });
  }

  if (hasApplicationForEmail(input.email)) {
    return NextResponse.json({ error: DUPLICATE, fields: { email: DUPLICATE } }, { status: 409 });
  }

  const storedResume =
    resumeBuffer && resume instanceof File
      ? { storedName: saveResume(resume.name, resumeBuffer), originalName: resume.name.slice(0, 200) }
      : null;

  try {
    const application = addApplication(input, storedResume);
    return NextResponse.json({ id: application.id }, { status: 201 });
  } catch (err) {
    if (storedResume) deleteResume(storedResume.storedName);
    // Two submissions racing past the duplicate check hit the UNIQUE constraint.
    if (err instanceof Error && err.message.includes("UNIQUE")) {
      return NextResponse.json({ error: DUPLICATE, fields: { email: DUPLICATE } }, { status: 409 });
    }
    throw err;
  }
}
