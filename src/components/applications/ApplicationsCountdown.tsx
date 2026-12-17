"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { APPLICATIONS_OPEN_AT as OPENS_AT } from "@/lib/applicationForm";
import ApplicationForm from "./ApplicationForm";

const UNITS = [
  { label: "Days", ms: 86_400_000 },
  { label: "Hours", ms: 3_600_000 },
  { label: "Minutes", ms: 60_000 },
  { label: "Seconds", ms: 1_000 },
];

function breakdown(remaining: number): number[] {
  let rest = Math.max(0, remaining);
  return UNITS.map((u) => {
    const n = Math.floor(rest / u.ms);
    rest -= n * u.ms;
    return n;
  });
}

export default function ApplicationsCountdown({ preview = false }: { preview?: boolean }) {
  // null until mounted, so the server render and first client render match.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const frame = requestAnimationFrame(tick);
    const id = setInterval(tick, 1000);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(id);
    };
  }, []);

  const open = preview || (now !== null && now >= OPENS_AT);
  const values = now === null ? null : breakdown(OPENS_AT - now);

  return (
    <section className="relative flex min-h-[calc(100vh-54px)] items-center overflow-hidden">
      {/* soft background orbs, as on the About hero */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="float-slow absolute -left-24 top-10 h-80 w-80 rounded-full bg-brand/15 blur-3xl" />
        <div
          className="float-slow absolute -right-20 bottom-10 h-96 w-96 rounded-full bg-positive/10 blur-3xl"
          style={{ animationDelay: "-3s" }}
        />
      </div>

      <div className="animate-fade-in-down relative mx-auto w-full max-w-5xl px-4 py-20 text-center sm:px-6">
        <p className="text-[17px] font-semibold uppercase tracking-[0.22em] text-brand">
          Wednesday, January 6
        </p>
        <h1 className="mt-5 text-balance text-[40px] font-bold leading-[1.05] tracking-tight sm:text-[64px]">
          <span className="text-shimmer">
            {open ? "Spring Applications Are Open" : "Spring Applications Open"}
          </span>
        </h1>

        {!open && (
          <div
            className="mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4"
            role="timer"
            aria-live="off"
            aria-label="Time until spring applications open"
          >
            {UNITS.map((u, i) => (
              <div
                key={u.label}
                className="rounded-2xl border border-border bg-surface/80 px-4 py-6 backdrop-blur"
              >
                <p className="text-shimmer text-[52px] font-bold leading-none tracking-tight tabular-nums sm:text-[72px]">
                  {values === null ? "--" : String(values[i]).padStart(2, "0")}
                </p>
                <p className="mt-3 text-[13px] font-medium uppercase tracking-[0.16em] text-muted">
                  {u.label}
                </p>
              </div>
            ))}
          </div>
        )}

        {open && <ApplicationForm />}

        {!open && (
        <Link
          href="/about"
          className="mt-12 inline-flex items-center gap-2 rounded-full bg-brand px-7 py-3.5 text-[16px] font-semibold text-white shadow-lg shadow-brand/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-hover hover:shadow-xl"
        >
          Read About Us
          <span aria-hidden>→</span>
        </Link>
        )}
      </div>
    </section>
  );
}
