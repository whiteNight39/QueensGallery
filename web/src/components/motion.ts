import { useEffect, useRef } from "react";
import { calm } from "../fx";

/** Marks the element "is-await" on mount, then "is-seen" the first time 12% of it is in view. For .rise blocks, picture lights, and the box around .write text (never the .write itself: its clip-path hides it from the observer). */
export function useSeen<T extends HTMLElement>(): React.RefObject<T> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || calm()) {
      el.classList.add("is-seen");
      return;
    }
    el.classList.add("is-await");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add("is-seen");
          el.classList.remove("is-await");
          io.unobserve(el);
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref as React.RefObject<T>;
}
