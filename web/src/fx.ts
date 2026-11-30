import { useSyncExternalStore } from "react";
export type Fx = "full" | "lite";
const root = document.documentElement;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getFx = (): Fx => (root.dataset.fx === "lite" ? "lite" : "full");
/** True when nothing should move by itself: the lite level (which includes reduced motion). */
export const calm = (): boolean => getFx() === "lite";
/** Switch to lite for the rest of this session. Called by the room when frames run slow, and when reduced motion is turned on. */
export function dropToLite(): void {
  if (calm() || root.dataset.fxLock) return;
  root.dataset.fx = "lite";
  try { sessionStorage.setItem("qg.fx", "lite"); } catch { /* private window */ }
  listeners.forEach((l) => l());
}
export const useFx = (): Fx => useSyncExternalStore(subscribe, getFx);
window.matchMedia?.("(prefers-reduced-motion: reduce)").addEventListener?.("change", (e) => { if (e.matches) dropToLite(); });
