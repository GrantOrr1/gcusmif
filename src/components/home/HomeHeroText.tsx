"use client";

import Link from "next/link";
import { useInView } from "@/components/about/Reveal";

/** Home hero copy, styled to match the About page hero (eyebrow, shimmer title, staggered reveal). */
export default function HomeHeroText() {
  const [ref, inView] = useInView<HTMLDivElement>(0.2);
  const shown = inView ? "" : undefined;

  return (
    <div ref={ref} className="relative mx-auto max-w-5xl px-4 py-[40px] text-center sm:px-6 sm:py-[68.6px]">
      <p
        className="reveal text-[13px] font-semibold uppercase tracking-[0.22em] text-violet-300"
        data-shown={shown}
      >
        Grand Canyon University
      </p>
      <h1
        className="reveal mt-5 text-balance text-[40px] font-bold leading-[1.05] tracking-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)] sm:text-[64px]"
        data-shown={shown}
        style={{ transitionDelay: "120ms" }}
      >
        <span className="text-shimmer-light">
          Student Managed <span className="whitespace-nowrap">Investment Fund</span>
        </span>
      </h1>
      <p
        className="reveal mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-slate-200"
        data-shown={shown}
        style={{ transitionDelay: "260ms" }}
      >
        A student-run equity portfolio, managed with institutional discipline and tracked live
        for our analysts and the public.
      </p>
      <div
        className="reveal mt-10 flex flex-wrap justify-center gap-3"
        data-shown={shown}
        style={{ transitionDelay: "400ms" }}
      >
        <Link
          href="/portfolio"
          className="inline-flex items-center gap-2 rounded-full bg-brand px-7 py-3.5 text-[16px] font-semibold text-white shadow-lg shadow-brand/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-hover hover:shadow-xl"
        >
          View Portfolio
          <span aria-hidden>→</span>
        </Link>
        <Link
          href="/about"
          className="inline-flex items-center rounded-full border border-white/40 bg-white/5 px-7 py-3.5 text-[16px] font-semibold text-white backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/15"
        >
          Read About Us
        </Link>
      </div>
    </div>
  );
}
