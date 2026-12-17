"use client";

import { useState } from "react";
import {
  ANSWER_WORD_LIMIT,
  APPLICATION_FIELDS,
  EMPTY_APPLICATION,
  RESUME_MAX_BYTES,
  RESUME_MAX_LABEL,
  countWords,
  looksLikePdf,
  formatPhone,
  isFieldVisible,
  normalizeApplication,
  validateApplication,
  type ApplicationErrors,
  type ApplicationField,
  type ApplicationFieldName,
  type ApplicationInput,
} from "@/lib/applicationForm";

const FIELDS = APPLICATION_FIELDS as readonly ApplicationField[];

const INPUT_BASE =
  "mt-1.5 w-full rounded-lg border bg-background px-3.5 py-2.5 text-[15px] outline-none transition-colors focus:ring-2";
const INPUT_OK = "border-border focus:border-brand focus:ring-brand/25";
const INPUT_ERR = "border-negative focus:ring-negative/30";

function WordCount({ value }: { value: string }) {
  const n = countWords(value);
  const over = n > ANSWER_WORD_LIMIT;
  return (
    <p
      aria-live="polite"
      className={`mt-1.5 shrink-0 text-[12px] tabular-nums ${over ? "font-semibold text-negative" : "text-muted"}`}
    >
      {n} / {ANSWER_WORD_LIMIT} words
    </p>
  );
}

export default function ApplicationForm() {
  const [values, setValues] = useState<ApplicationInput>(EMPTY_APPLICATION);
  const [errors, setErrors] = useState<ApplicationErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [resume, setResume] = useState<File | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);

  function checkResume(file: File | null): string | null {
    if (!file) return null;
    if (!looksLikePdf(file)) return "Your resume must be a PDF file.";
    if (file.size > RESUME_MAX_BYTES) return `Your resume must be under ${RESUME_MAX_LABEL}.`;
    return null;
  }

  function onResumeChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    const err = checkResume(file);
    setResumeError(err);
    if (err) {
      e.target.value = ""; // don't keep a rejected file selected
      setResume(null);
    } else {
      setResume(file);
    }
  }

  function removeResume() {
    setResume(null);
    setResumeError(null);
    const input = document.getElementById("app-resume") as HTMLInputElement | null;
    if (input) input.value = "";
  }

  function update(field: ApplicationField, raw: string) {
    const name = field.name as ApplicationFieldName;
    const value = field.kind === "tel" ? formatPhone(raw) : raw;
    setValues((v) => ({ ...v, [name]: value }));
    // Clear a field's error once it's fixed (word-limit errors clear when back under the limit).
    if (errors[name] && !(field.kind === "textarea" && countWords(value) > ANSWER_WORD_LIMIT)) {
      setErrors((e) => ({ ...e, [name]: undefined }));
    }
  }

  function validateField(field: ApplicationField) {
    const name = field.name as ApplicationFieldName;
    if (!values[name]) return; // don't nag about empty fields until submit
    const fieldError = validateApplication(normalizeApplication(values))[name];
    setErrors((e) => ({ ...e, [name]: fieldError }));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const input = normalizeApplication(values);
    const clientErrors = validateApplication(input);
    const clientResumeError = checkResume(resume);
    setResumeError(clientResumeError);
    if (Object.keys(clientErrors).length > 0 || clientResumeError) {
      setErrors(clientErrors);
      setFormError("Please fix the highlighted fields.");
      const first = FIELDS.find((f) => clientErrors[f.name as ApplicationFieldName]);
      document.getElementById(first ? `app-${first.name}` : "app-resume")?.focus();
      return;
    }

    const body = new FormData();
    for (const [key, value] of Object.entries(input)) body.append(key, value);
    if (resume) body.append("resume", resume);

    setSubmitting(true);
    try {
      const res = await fetch("/api/applications", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.fields ?? {});
        setResumeError(data.fields?.resume ?? null);
        setFormError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setFormError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-border bg-surface/80 p-8 text-center backdrop-blur">
        <p className="text-[22px] font-semibold">Application received</p>
        <p className="mt-3 text-[15px] text-muted">
          Thanks, {values.firstName.trim()}. We&apos;ll be in touch at {values.email.trim().toLowerCase()}.
        </p>
      </div>
    );
  }

  return (
    <>
    <aside
      aria-label="About applying"
      className="mx-auto mt-12 max-w-2xl rounded-2xl border border-brand/30 bg-brand/5 p-6 text-left backdrop-blur sm:p-8"
    >
      <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-brand">
        Please Read Before Filling Out Your Application
      </p>
      <p className="mt-3 text-[15px] leading-relaxed">
        By applying to the SMIF, you&apos;d be potentially joining a select group of students that will help you grow your knowledge
        and level of confidence within the financial industry as a Mentee. Please expect to be present at multiple
        team building activities and informational sessions early on within the semester. These sessions and
        activities will be fun while also supporting you in building technical skillsets to support a team that has
        been investing for over three years with multiple classes of students that came before you!
      </p>
      <p className="mt-3 text-[15px] leading-relaxed">
        Joining the SMIF is a great opportunity and is not available to students at every university in the United
        States. We are excited to have you, and you will be reached out to within 2–5 business days about your
        application.
      </p>
    </aside>
    <form
      noValidate
      onSubmit={onSubmit}
      className="mx-auto mt-6 max-w-2xl rounded-2xl border border-border bg-surface/80 p-6 text-left backdrop-blur sm:p-8"
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {FIELDS.filter((f) => isFieldVisible(f, values)).map((f) => {
          const name = f.name as ApplicationFieldName;
          const id = `app-${f.name}`;
          const err = errors[name];
          const describedBy = [f.hint && `${id}-hint`, err && `${id}-error`].filter(Boolean).join(" ") || undefined;
          const common = {
            id,
            name: f.name,
            value: values[name],
            onBlur: () => validateField(f),
            "aria-invalid": !!err,
            "aria-describedby": describedBy,
            className: `${INPUT_BASE} ${err ? INPUT_ERR : INPUT_OK}`,
          };

          return (
            <div key={f.name} className={f.half ? "" : "sm:col-span-2"}>
              <label htmlFor={id} className="block text-[14px] font-semibold">
                {f.label} <span className="text-negative">*</span>
              </label>
              {f.hint && (
                <p id={`${id}-hint`} className="mt-0.5 text-[13px] text-muted">
                  {f.hint}
                </p>
              )}

              {f.kind === "textarea" ? (
                <textarea
                  {...common}
                  rows={4}
                  maxLength={f.maxLength}
                  placeholder={f.placeholder}
                  onChange={(e) => update(f, e.target.value)}
                  className={`${common.className} resize-y`}
                />
              ) : f.kind === "select" ? (
                <select {...common} onChange={(e) => update(f, e.target.value)}>
                  <option value="" disabled>
                    Select…
                  </option>
                  {f.options?.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  {...common}
                  type={f.kind === "url" ? "text" : f.kind}
                  inputMode={f.kind === "tel" ? "tel" : f.kind === "email" ? "email" : f.kind === "url" ? "url" : "text"}
                  autoComplete={f.autoComplete}
                  maxLength={f.maxLength}
                  placeholder={f.placeholder}
                  onChange={(e) => update(f, e.target.value)}
                />
              )}

              <div className="flex items-start justify-between gap-3">
                {err ? (
                  <p id={`${id}-error`} className="mt-1.5 text-[13px] text-negative">
                    {err}
                  </p>
                ) : (
                  <span />
                )}
                {f.kind === "textarea" && <WordCount value={values[name]} />}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6">
        <label htmlFor="app-resume" className="block text-[14px] font-semibold">
          Attach Resume <span className="font-normal text-muted">(optional)</span>
        </label>
        <p id="app-resume-hint" className="mt-0.5 text-[13px] text-muted">
          PDF only, up to {RESUME_MAX_LABEL}.
        </p>
        <div
          className={`mt-1.5 flex flex-wrap items-center gap-3 rounded-lg border border-dashed bg-background px-3.5 py-3 ${
            resumeError ? "border-negative" : "border-border"
          }`}
        >
          <label
            htmlFor="app-resume"
            className="cursor-pointer rounded-full border border-border px-4 py-1.5 text-[14px] font-medium transition-colors hover:border-brand hover:text-brand"
          >
            {resume ? "Replace PDF" : "Choose PDF"}
          </label>
          <input
            id="app-resume"
            name="resume"
            type="file"
            accept="application/pdf,.pdf"
            onChange={onResumeChange}
            aria-invalid={!!resumeError}
            aria-describedby={["app-resume-hint", resumeError && "app-resume-error"].filter(Boolean).join(" ")}
            className="sr-only"
          />
          <span className="min-w-0 flex-1 truncate text-[14px] text-muted">
            {resume ? resume.name : "No file selected"}
          </span>
          {resume && (
            <button
              type="button"
              onClick={removeResume}
              className="text-[13px] font-medium text-muted underline-offset-2 hover:text-negative hover:underline"
            >
              Remove
            </button>
          )}
        </div>
        {resumeError && (
          <p id="app-resume-error" className="mt-1.5 text-[13px] text-negative">
            {resumeError}
          </p>
        )}
      </div>

      {formError && (
        <p
          role="alert"
          className="mt-6 rounded-lg border border-negative/40 bg-negative/10 px-3.5 py-2.5 text-[14px] text-negative"
        >
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 w-full rounded-full bg-brand px-7 py-3.5 text-[16px] font-semibold text-white shadow-lg shadow-brand/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-hover hover:shadow-xl disabled:pointer-events-none disabled:opacity-60"
      >
        {submitting ? "Submitting…" : "Submit Application"}
      </button>
    </form>
    </>
  );
}
