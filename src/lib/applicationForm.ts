// Shared by the browser form, the API route and the database store, so all three
// agree on the fields. Keep this file free of server-only imports (it ships to the client).
//
// To add a question: add an entry to APPLICATION_FIELDS (in display order) and a
// matching column in the `applications` table in db.ts.

// Midnight Arizona time (MST, no daylight saving) on Wednesday, January 6, 2027.
export const APPLICATIONS_OPEN_AT = new Date("2027-01-06T00:00:00-07:00").getTime();

export function applicationsAreOpen(now: number = Date.now()): boolean {
  return now >= APPLICATIONS_OPEN_AT;
}

export const GCU_EMAIL_DOMAIN = "@my.gcu.edu";

/** Optional resume upload, sent alongside the answers as the "resume" form field. */
export const RESUME_MAX_BYTES = 10 * 1024 * 1024;
export const RESUME_MAX_LABEL = "10 MB";

/** Quick check on name/type; the server also checks the file's actual PDF header. */
export function looksLikePdf(file: { name: string; type: string }): boolean {
  return file.name.toLowerCase().endsWith(".pdf") && (file.type === "" || file.type === "application/pdf");
}

/** Word limit for every written-answer (textarea) question. */
export const ANSWER_WORD_LIMIT = 100;

export function countWords(s: string): number {
  const trimmed = s.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

type FieldKind = "text" | "email" | "tel" | "url" | "textarea" | "select";

export type ApplicationField = {
  name: string;
  /** Database column. */
  column: string;
  label: string;
  kind: FieldKind;
  hint?: string;
  placeholder?: string;
  options?: readonly string[];
  maxLength: number;
  /** Shares a row with its neighbour on wide screens. */
  half?: boolean;
  autoComplete?: string;
  /** Only shown, required and stored when another field has a given value. */
  showIf?: { field: string; equals: string };
};

const SEMESTER_OPTIONS = ["0 (this is my first semester)", "1", "2", "3", "4", "5", "6", "7", "8 or more"];

const GRADUATION_OPTIONS = [2027, 2028, 2029, 2030, 2031].flatMap((y) => [`Spring ${y}`, `Fall ${y}`]);

export const APPLICATION_FIELDS = [
  { name: "firstName", column: "first_name", label: "First Name", kind: "text", maxLength: 60, half: true, autoComplete: "given-name", placeholder: "Jane" },
  { name: "lastName", column: "last_name", label: "Last Name", kind: "text", maxLength: 60, half: true, autoComplete: "family-name", placeholder: "Doe" },
  { name: "email", column: "email", label: "GCU Email", kind: "email", maxLength: 120, autoComplete: "email", placeholder: `jdoe${GCU_EMAIL_DOMAIN}` },
  { name: "phone", column: "phone", label: "Cell Phone Number", kind: "tel", maxLength: 20, autoComplete: "tel-national", placeholder: "(602) 555-0123" },
  { name: "linkedin", column: "linkedin_url", label: "Paste LinkedIn URL", kind: "url", maxLength: 200, placeholder: "linkedin.com/in/your-name" },
  { name: "major", column: "major", label: "What is your major at GCU?", kind: "text", maxLength: 120, placeholder: "e.g. Finance and Economics" },
  { name: "hasMinor", column: "has_minor", label: "Are you taking a minor?", kind: "select", options: ["Yes", "No"], maxLength: 3, half: true },
  { name: "minor", column: "minor", label: "What is your minor?", kind: "text", maxLength: 120, half: true, showIf: { field: "hasMinor", equals: "Yes" } },
  { name: "semestersCompleted", column: "semesters_completed", label: "How many semesters have you completed at GCU?", kind: "select", options: SEMESTER_OPTIONS, maxLength: 40 },
  { name: "expectedGraduation", column: "expected_graduation", label: "When is your expected graduation?", kind: "select", options: GRADUATION_OPTIONS, maxLength: 20 },
  { name: "extracurriculars", column: "extracurriculars", label: "What extracurricular activities are you a part of?", kind: "textarea", maxLength: 1500 },
  { name: "sportsTeams", column: "sports_teams", label: "Are you a part of any recreational or university sports teams?", kind: "textarea", maxLength: 1000 },
  { name: "currentWork", column: "current_work", label: "Do you currently work or intern at any firms or part-time jobs?", kind: "textarea", maxLength: 1500 },
  { name: "pastWork", column: "past_work", label: "Have you interned or worked anywhere in the past? If so, where?", hint: "List your title and place of work for each.", kind: "textarea", maxLength: 2000 },
  { name: "interests", column: "interests", label: "What do you do for fun or intellectual stimulation?", kind: "textarea", maxLength: 1500 },
  { name: "referralSource", column: "referral_source", label: "How did you hear about the SMIF?", kind: "textarea", maxLength: 1000 },
  { name: "motivation", column: "motivation", label: "What excites you about joining the SMIF?", kind: "textarea", maxLength: 3000 },
] as const satisfies readonly ApplicationField[];

export type ApplicationFieldName = (typeof APPLICATION_FIELDS)[number]["name"];
export type ApplicationInput = Record<ApplicationFieldName, string>;
export type ApplicationErrors = Partial<Record<ApplicationFieldName, string>>;

export const EMPTY_APPLICATION = Object.fromEntries(
  APPLICATION_FIELDS.map((f) => [f.name, ""])
) as ApplicationInput;

export function isFieldVisible(field: ApplicationField, values: ApplicationInput): boolean {
  if (!field.showIf) return true;
  return values[field.showIf.field as ApplicationFieldName] === field.showIf.equals;
}

const EMAIL_RE = /^[a-z0-9._%+-]+@my\.gcu\.edu$/;

const LINKEDIN_PROFILE_RE = /^https:\/\/(www\.)?linkedin\.com\/in\/[^/?#\s]+\/?$/;

/**
 * Accepts what people actually paste ("linkedin.com/in/jdoe", "http://www.linkedin.com/in/jdoe?trk=x",
 * country subdomains like "uk.linkedin.com") and stores a clean https://www.linkedin.com/in/... link.
 */
export function normalizeLinkedInUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return s;
  try {
    const url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!/(^|\.)linkedin\.com$/i.test(url.hostname)) return s;
    return `https://www.linkedin.com${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return s;
  }
}

/** Strips everything but digits and drops a leading US country code. */
export function phoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
}

/** Formats as (602) 555-0123, progressively while the user types. */
export function formatPhone(raw: string): string {
  const d = phoneDigits(raw).slice(0, 10);
  if (d.length === 0) return "";
  if (d.length < 4) return `(${d}`;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

/** Trims and normalizes raw input into the shape that gets stored. Hidden fields are blanked. */
export function normalizeApplication(raw: Record<string, unknown>): ApplicationInput {
  const out = { ...EMPTY_APPLICATION };
  for (const f of APPLICATION_FIELDS) {
    const v = raw[f.name];
    let s = typeof v === "string" ? v.trim() : "";
    // Long answers keep their line breaks; one-line fields collapse whitespace.
    s = f.kind === "textarea" ? s.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
    if (f.kind === "email") s = s.toLowerCase();
    if (f.kind === "tel") s = formatPhone(s);
    if (f.kind === "url") s = normalizeLinkedInUrl(s);
    out[f.name] = s;
  }
  for (const f of APPLICATION_FIELDS as readonly ApplicationField[]) {
    if (!isFieldVisible(f, out)) out[f.name as ApplicationFieldName] = "";
  }
  return out;
}

export function validateApplication(input: ApplicationInput): ApplicationErrors {
  const errors: ApplicationErrors = {};

  for (const f of APPLICATION_FIELDS as readonly ApplicationField[]) {
    const name = f.name as ApplicationFieldName;
    const value = input[name];
    if (!isFieldVisible(f, input)) continue;

    if (!value) {
      errors[name] = f.kind === "select" ? "Please choose an option." : "This field is required.";
      continue;
    }
    if (value.length > f.maxLength) {
      errors[name] = `Please keep this under ${f.maxLength.toLocaleString()} characters.`;
      continue;
    }
    if (f.kind === "textarea" && countWords(value) > ANSWER_WORD_LIMIT) {
      errors[name] = `Please keep this to ${ANSWER_WORD_LIMIT} words or fewer (currently ${countWords(value)}).`;
      continue;
    }
    if (f.options && !f.options.includes(value)) {
      errors[name] = "Please choose one of the listed options.";
      continue;
    }
    if (f.kind === "email") {
      if (!value.endsWith(GCU_EMAIL_DOMAIN)) errors[name] = `Please use your GCU student email ending in ${GCU_EMAIL_DOMAIN}.`;
      else if (!EMAIL_RE.test(value)) errors[name] = "That email address doesn't look valid.";
    }
    if (f.kind === "url" && !LINKEDIN_PROFILE_RE.test(value)) {
      errors[name] = "Please paste your LinkedIn profile link, like linkedin.com/in/your-name.";
    }
    if (f.kind === "tel" && phoneDigits(value).length !== 10) {
      errors[name] = "Please enter a 10-digit phone number.";
    }
  }

  return errors;
}
