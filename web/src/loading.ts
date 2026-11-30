import { useEffect, useState } from "react";
const SLOW = /[?&]slow\b/.test(window.location.search); // review switch: put ?slow before the #
/**
 * True once the catalogue, settings and orders can be shown.
 * Today the store is synchronous, so this is true at once (or after 2.5s with ?slow).
 * When the API is connected, return the store's real loading flag here; every screen already has its skeleton.
 */
export function useReady(): boolean {
  const [ready, setReady] = useState(!SLOW);
  useEffect(() => {
    if (ready) return;
    const t = window.setTimeout(() => setReady(true), 2500);
    return () => window.clearTimeout(t);
  }, [ready]);
  return ready;
}
