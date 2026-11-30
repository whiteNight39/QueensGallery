import { createElement, lazy, Suspense, useSyncExternalStore } from "react";
import { todayLagos } from "../format";
import { SEASON_ON } from "../season";
import type { PartProps } from "./Decor";

/**
 * The Christmas dressing: three options for the owner to choose from, switched by `?xmas=a|b|c` before the `#`.
 *   a  Snowfall: snow in the lamp light, a lighter fall over the hampers, a countdown in the season bar.
 *   b  Her flier (the default): a, plus pine, baubles, bells and ribbon from her Christmas flier.
 *   c  Full dressing: b, plus fairy lights over the hero and the hampers, and a small tree near the cake.
 * The choice is kept for the session, so it survives moving around the hash router.
 * All of it ends with the season: with SEASON_ON false, XMAS is null, and the build drops the decorations' chunk.
 */
export type XmasOption = "a" | "b" | "c";

function choose(): XmasOption {
  const asked = /[?&]xmas=([abc])\b/i.exec(window.location.search)?.[1]?.toLowerCase();
  let kept: string | null = null;
  try {
    if (asked) sessionStorage.setItem("qg.xmas", asked);
    else kept = sessionStorage.getItem("qg.xmas");
  } catch { /* private window: the address alone decides */ }
  const v = asked ?? kept;
  return v === "a" || v === "c" ? v : "b";
}

export const XMAS: XmasOption | null = SEASON_ON ? choose() : null;

/** Day-mode snow colour, being compared for the owner: `?snow=blue|lavender` (kept for the session; blue by default).
 *  Temporary: once she picks, keep one pair of --xm-snow tokens in tokens.css and delete this. */
function chooseSnow(): "blue" | "lavender" {
  const asked = /[?&]snow=(blue|lavender)\b/i.exec(window.location.search)?.[1]?.toLowerCase();
  let kept: string | null = null;
  try {
    if (asked) sessionStorage.setItem("qg.snow", asked);
    else kept = sessionStorage.getItem("qg.snow");
  } catch { /* private window: the address alone decides */ }
  return (asked ?? kept) === "lavender" ? "lavender" : "blue";
}

// Set before the first render, so the CSS that depends on them (the room the phone tree needs, the snow colour) never shifts the page.
if (XMAS) {
  document.documentElement.dataset.xmas = XMAS;
  document.documentElement.dataset.snow = chooseSnow();
}

/** True when the chosen option includes `o` (b includes a, c includes b). */
export const xmasHas = (o: XmasOption): boolean => XMAS !== null && XMAS >= o;

/** "24 days to Christmas", on the day "Merry Christmas", and nothing from Boxing Day on (nor before November,
 *  so a season left on into January never counts to next year). Counted in Lagos time. */
export function christmasCountdown(today = todayLagos()): string | null {
  const [y, m, d] = today.split("-").map(Number);
  const days = Math.round((Date.UTC(y, 11, 25) - Date.UTC(y, m - 1, d)) / 864e5);
  if (days < 0 || m < 11) return null;
  if (days === 0) return "Merry Christmas";
  return days === 1 ? "1 day to Christmas" : `${days} days to Christmas`;
}

// The drawings are their own chunk, fetched and drawn once the page has loaded and the phone is idle,
// so they never hold up the words, the photos or the first tap.
const Decor = SEASON_ON ? lazy(() => import("./Decor")) : null;

let idle = false;
const waiting = new Set<() => void>();
if (SEASON_ON) {
  const go = () => { idle = true; waiting.forEach((l) => l()); waiting.clear(); };
  const soon = () => { if (typeof requestIdleCallback === "function") requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 300); };
  if (document.readyState === "complete") soon();
  else window.addEventListener("load", soon, { once: true });
}
const useIdle = () => useSyncExternalStore((l) => { waiting.add(l); return () => { waiting.delete(l); }; }, () => idle);

/** One piece of the dressing. Renders nothing out of season, before the page is idle, or while its drawings load. */
export function Xmas(props: PartProps) {
  const ready = useIdle();
  if (!Decor || !ready) return null;
  return createElement(Suspense, { fallback: null }, createElement(Decor, props));
}
