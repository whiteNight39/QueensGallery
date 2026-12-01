import { useEffect, useState } from "react";
import { useStore } from "./store";
const SLOW = /[?&]slow\b/.test(window.location.search); // review switch: put ?slow before the #
/**
 * True once the catalogue, settings and orders can be shown. Every screen shows its skeleton until then.
 * "shop" waits for products and settings; "admin" also for the owner's orders and full product list.
 * In the demo the store is synchronous, so this is true at once (or after 2.5s with ?slow).
 * With the API it is the store's real loading state; ?slow still adds its 2.5s on top.
 */
export function useReady(scope: "shop" | "admin" = "shop"): boolean {
  const { status } = useStore();
  const [waited, setWaited] = useState(!SLOW);
  useEffect(() => {
    if (waited) return;
    const t = window.setTimeout(() => setWaited(true), 2500);
    return () => window.clearTimeout(t);
  }, [waited]);
  const loaded = status.shop === "ready" && (scope === "shop" || status.admin === "ready");
  return waited && loaded;
}
