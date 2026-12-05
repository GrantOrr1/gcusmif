"use client";

import { useEffect, useState, type RefObject } from "react";

const HEADER_OFFSET = 54; // sticky site header height

/**
 * Floating "Skip animation" pill shown near the top of the screen while a
 * scroll-pinned section (its tall track = `trackRef`) is pinned. Clicking it
 * scrolls to the end of the track, so the animation finishes and the page
 * carries on below it.
 */
export default function SkipAnimation({
  trackRef,
  label = "Skip animation",
}: {
  trackRef: RefObject<HTMLElement | null>;
  label?: string;
}) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // Pinned: the track's top has reached the header and its end is still below the fold.
      setShow(rect.top <= HEADER_OFFSET + 1 && rect.bottom > window.innerHeight + 2);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [trackRef]);

  function skip() {
    const el = trackRef.current;
    if (!el) return;
    const end = window.scrollY + el.getBoundingClientRect().bottom - window.innerHeight;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: end, behavior: reduced ? "auto" : "smooth" });
  }

  return (
    <button
      type="button"
      onClick={skip}
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      className={`fixed left-1/2 top-[70px] z-30 inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-surface/90 px-5 py-2 text-[14px] font-semibold text-foreground shadow-lg backdrop-blur transition-all duration-300 hover:border-brand hover:text-brand ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0"
      }`}
    >
      {label}
      <span aria-hidden>↓</span>
    </button>
  );
}
