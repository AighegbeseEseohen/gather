import { useEffect, type CSSProperties } from "react";

/**
 * Fades elements in as they scroll into view.
 *
 * Mark any element with `data-reveal` (optionally `data-reveal="left"`, `"scale"`).
 * Give siblings `style={stagger(i)}` so they appear one after another.
 * Runs once in <App>; a MutationObserver picks up elements added later
 * (e.g. after data loads or the route changes).
 */
export function useScrollReveal() {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) return; // everything simply stays visible

    root.classList.add("js-reveal"); // CSS only hides [data-reveal] when this class is present

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target); // animate once
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    const watch = (scope: ParentNode) =>
      scope.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-visible)").forEach((el) => io.observe(el));

    // A big jump (End key, "scroll to" links) can skip over elements without
    // them ever intersecting, so on scroll also reveal anything above the fold.
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-visible)").forEach((el) => {
          if (el.getBoundingClientRect().top < window.innerHeight) {
            el.classList.add("is-visible");
            io.unobserve(el);
          }
        });
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    watch(document);
    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((n) => {
          if (n instanceof HTMLElement) {
            if (n.matches("[data-reveal]")) io.observe(n);
            watch(n);
          }
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      root.classList.remove("js-reveal");
    };
  }, []);
}

/** Inline style that delays an element's reveal by its position in a list. */
export const stagger = (i: number) => ({ "--i": i }) as CSSProperties;
