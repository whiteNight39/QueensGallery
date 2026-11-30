import { useSyncExternalStore } from "react";
import { calm } from "./fx";
export type Mode = "night" | "day";
const root = document.documentElement;
const THEME: Record<Mode, string> = { night: "#14060a", day: "#fdf4eb" };
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getMode = (): Mode => (root.dataset.mode === "day" ? "day" : "night");
function apply(mode: Mode) {
  root.dataset.mode = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME[mode]);
  listeners.forEach((l) => l());
}
/** Switches the mode and remembers it. `from` is the button pressed: the new look spreads from its centre. */
export function setMode(mode: Mode, from?: HTMLElement): void {
  if (mode === getMode()) return;
  try { localStorage.setItem("qg.mode", mode); } catch { /* private window: lasts for this page only */ }
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
  if (!doc.startViewTransition || calm()) { apply(mode); return; }
  const r = from?.getBoundingClientRect();
  root.style.setProperty("--vx", (r ? r.left + r.width / 2 : window.innerWidth - 60) + "px");
  root.style.setProperty("--vy", (r ? r.top + r.height / 2 : 60) + "px");
  root.classList.add("vt-mode");
  doc.startViewTransition(() => apply(mode)).finished.finally(() => root.classList.remove("vt-mode"));
}
export const useMode = (): Mode => useSyncExternalStore(subscribe, getMode);
