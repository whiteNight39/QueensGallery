import { useEffect, useState, type MutableRefObject, type RefObject } from "react";
import { dropToLite, useFx } from "../fx";
import { getMode } from "../mode";
import { XMAS } from "../xmas";
import { drawSnow, makeSnow, type Snow } from "../xmas/snow";

export interface RoomRefs {
  room: RefObject<HTMLElement>; // the .entrance section
  lamp: RefObject<HTMLElement>;
  canvas: RefObject<HTMLCanvasElement>;
  h1: RefObject<HTMLElement>;
  heroSlot: RefObject<HTMLElement>; // .hero__art .slot
  slot: RefObject<HTMLElement>; // .plinth__slot
  cake: RefObject<HTMLElement>; // the plinth cake (.cake)
  turn: RefObject<HTMLImageElement>; // its round photo (null while it has none)
  dim: RefObject<HTMLElement>; // the size label (null when no option has inches)
}
/** Current selection, read every frame without re-rendering. */
export interface RoomPick { scale: number; loaf: boolean; turns: boolean }

interface Box { x: number; y: number; w: number }
interface Measures { oy: number; S: Box; H: Box | null; T: Box | null }
interface Speck { x: number; y: number; r: number; s: number; p: number }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Runs the room. `setupKey` changes whenever the room's contents change (pass `${featured?.id ?? "none"}:${loading}`),
 * so the hook measures and starts again. Returns what React must render as classes.
 * The hook only ever writes inline styles; React owns every class name.
 */
export function useRoom(refs: RoomRefs, pick: MutableRefObject<RoomPick>, setupKey: string): { live: boolean; travel: boolean } {
  const fx = useFx();
  const [state, setState] = useState({ live: false, travel: false });

  useEffect(() => {
    const show = (live: boolean, travel: boolean) =>
      setState((s) => (s.live === live && s.travel === travel ? s : { live, travel }));

    // No cake (hidden by the owner) or still loading: the lamp keeps its CSS position.
    if (!refs.slot.current || !refs.cake.current) {
      show(false, false);
      return;
    }

    const live = fx === "full";
    const lit = window.matchMedia("(hover: hover) and (min-width: 900px)");
    let travel = false, M: Measures | null = null, shown = pick.current.scale, disposed = false;
    let L: { x: number; y: number } | null = null, ptr: { x: number; y: number } | null = null, ptrAt = -1e9;
    let tx = 0, ty = 0, raf = 0, onScreen = true, rt = 0;
    let dust: Speck[] = [], ctx: CanvasRenderingContext2D | null = null, ctxOf: HTMLCanvasElement | null = null;
    let snow: Snow | null = null; // in the Christmas season the dust is snow (src/xmas)

    // Every element this run wrote a style on, so the cleanup can undo it even if React has swapped a ref meanwhile.
    const wrote = { cake: new Set<HTMLElement>(), turn: new Set<HTMLElement>(), lamp: new Set<HTMLElement>(), dim: new Set<HTMLElement>(), h1: new Set<HTMLElement>() };
    const claimCake = (cake: HTMLElement) => {
      if (wrote.cake.has(cake)) return;
      wrote.cake.add(cake);
      // is-live arrives one render after the first frame, so set what it sets here too.
      cake.style.transformOrigin = "0 0";
      cake.style.transition = "none";
    };
    const claimLamp = (lamp: HTMLElement) => {
      if (wrote.lamp.has(lamp)) return;
      wrote.lamp.add(lamp);
      lamp.style.left = lamp.style.top = "0"; // the transform is measured from the room's corner
    };

    function measure() {
      const room = refs.room.current, slot = refs.slot.current;
      if (!room || !slot) { M = null; return; }
      const rr = room.getBoundingClientRect(), ox = rr.left + window.scrollX, oy = rr.top + window.scrollY;
      const rect = (el: HTMLElement): Box => { const b = el.getBoundingClientRect(); return { x: b.left + window.scrollX - ox, y: b.top + window.scrollY - oy, w: b.width }; };
      const hero = refs.heroSlot.current, h1 = refs.h1.current;
      M = { oy, S: rect(slot), H: hero && hero.offsetParent ? rect(hero) : null, T: h1 ? rect(h1) : null };
    }

    // lite: nothing runs. The lamp sits on the hero cake if it is shown, else on the plinth.
    function placeLamp() {
      const lamp = refs.lamp.current;
      if (!lamp || !M) return;
      const at = M.H || M.S;
      claimLamp(lamp);
      lamp.style.transform = `translate3d(${at.x + at.w / 2}px, ${at.y + at.w / 2}px, 0)`;
    }

    function configure() {
      if (disposed) return;
      travel = live && window.innerWidth >= 900 && refs.heroSlot.current?.offsetParent != null;
      show(live, travel);
      measure();
      if (!live) placeLamp();
    }

    function start() { if (!raf && onScreen && !document.hidden) { gPrev = 0; raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      const cake = refs.cake.current;
      if (disposed || !M || !cake) return;
      const { scale, loaf, turns } = pick.current;
      const sy = window.scrollY, S = M.S;
      // where the cake is: in the hero at the top of the page, in the size picker once you reach it
      let e = 1;
      if (travel && M.H) {
        const end = Math.max(1, M.oy + S.y + S.w / 2 - window.innerHeight / 2), t = clamp(sy / end, 0, 1);
        e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      }
      shown = Math.abs(shown - scale) < 0.002 ? scale : lerp(shown, scale, 0.16);
      let w = S.w * shown, x = S.x + (S.w - w) / 2, y = S.y + (S.w - w) / 2;
      if (travel && M.H) { x = lerp(M.H.x, x, e); y = lerp(M.H.y, y, e); w = lerp(M.H.w, w, e); }
      // the size label appears only once the cake has landed, so the cake never crosses it.
      // It leaves at once (no fade) when the cake sets off, or the cake would cross it while it fades.
      const dim = refs.dim.current;
      if (dim) { const wait = e < 0.97; wrote.dim.add(dim); dim.style.opacity = wait ? "0" : ""; dim.style.transition = wait ? "none" : ""; }
      claimCake(cake);
      cake.style.transform = `translate3d(${(x - S.x).toFixed(1)}px, ${(y - S.y).toFixed(1)}px, 0) scale(${(w / S.w).toFixed(4)})`;
      const turn = refs.turn.current;
      if (turn) { wrote.turn.add(turn); turn.style.transform = turns && !loaf ? `rotate(${(sy * 0.08).toFixed(2)}deg)` : ""; }
      // the lamp: follows the pointer for a moment, otherwise drifts over the cake
      const cx = x + w / 2, cy = y + w / 2;
      let gx = cx + Math.sin(now / 2300) * w * 0.18, gy = cy - w * 0.1 + Math.cos(now / 3100) * w * 0.1;
      if (ptr && now - ptrAt < 2600) { gx = ptr.x; gy = ptr.y; }
      if (!L) L = { x: gx, y: gy };
      L.x = lerp(L.x, gx, 0.07); L.y = lerp(L.y, gy, 0.07);
      const lamp = refs.lamp.current;
      if (lamp) { claimLamp(lamp); lamp.style.transform = `translate3d(${L.x.toFixed(1)}px, ${L.y.toFixed(1)}px, 0)`; }
      tx = lerp(tx, clamp((L.x - cx) / w, -1, 1), 0.1); ty = lerp(ty, clamp((L.y - cy) / w, -1, 1), 0.1);
      cake.style.setProperty("--tx", tx.toFixed(3)); cake.style.setProperty("--ty", ty.toFixed(3));
      const h1 = refs.h1.current;
      if (h1 && M.T && lit.matches) {
        wrote.h1.add(h1);
        h1.style.setProperty("--hx", Math.round(L.x - M.T.x) + "px"); h1.style.setProperty("--hy", Math.round(L.y - M.T.y) + "px");
      }
      motes(now);
      guard(now);
    }

    // If the page cannot keep up, switch to the lite version by itself (measured once, after the intro).
    let gStart = 0, gPrev = 0, gN = 0, gSum = 0, gDone = false;
    function guard(now: number) {
      if (gDone || document.documentElement.dataset.fxLock) return;
      if (!gStart) gStart = now;
      if (now - gStart < 1800 || !gPrev) { gPrev = now; return; }
      const d = now - gPrev; gPrev = now;
      if (d <= 0 || d > 250) return; // the first frame after a pause is not a slow frame
      gSum += d;
      if (++gN >= 50) { gDone = true; if (gSum / gN > 30) dropToLite(); }
    }

    // The dust (snow in the season). The canvas is sticky, so its place and the room's are read here: the only layout reads in the loop.
    function motes(now: number) {
      const cv = refs.canvas.current, room = refs.room.current;
      if (!cv || !room || !L) return;
      const c = cv.getBoundingClientRect(), w = Math.round(c.width), h = Math.round(c.height);
      if (!w) return;
      if (cv !== ctxOf) { ctxOf = cv; ctx = cv.getContext("2d"); }
      if (!ctx) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; snow = null; dust = Array.from({ length: Math.min(70, Math.round(w / 22)) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 0.5 + Math.random() * 1.6, s: 0.08 + Math.random() * 0.25, p: Math.random() * 6 })); }
      const r = room.getBoundingClientRect(), lx = L.x + r.left - c.left, ly = L.y + r.top - c.top, R = Math.min(w, h) * 0.55;
      if (XMAS) {
        const day = getMode() === "day";
        if (!snow || snow.day !== day) snow = makeSnow(w, h, day);
        drawSnow(ctx, snow, w, h, now, lx, ly, R);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = getMode() === "day" ? "#a8842f" : "#fff6cf";
      for (const d of dust) {
        d.y -= d.s; d.x += Math.sin(now / 1600 + d.p) * 0.16; if (d.y < -4) { d.y = h + 4; d.x = Math.random() * w; }
        const glow = 1 - Math.hypot(d.x - lx, d.y - ly) / R;
        if (glow <= 0.02) continue;
        ctx.globalAlpha = glow * (0.45 + 0.35 * Math.sin(now / 700 + d.p)); ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.3); ctx.fill();
      }
    }

    const room = refs.room.current;
    const onResize = () => { clearTimeout(rt); rt = window.setTimeout(configure, 150); };
    const onPointer = (e: PointerEvent) => {
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      ptr = { x: e.clientX - r.left, y: e.clientY - r.top }; ptrAt = performance.now();
    };
    const onVisibility = () => { if (document.hidden) stop(); else start(); };
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(configure);
    const ro = typeof ResizeObserver === "function" && room ? new ResizeObserver(() => configure()) : null;
    if (ro && room) ro.observe(room);

    let io: IntersectionObserver | null = null;
    if (live) {
      if ("IntersectionObserver" in window && room) {
        io = new IntersectionObserver((es) => { onScreen = es[es.length - 1].isIntersecting; if (onScreen) start(); else stop(); });
        io.observe(room);
      }
      window.addEventListener("load", configure);
      document.addEventListener("visibilitychange", onVisibility);
      room?.addEventListener("pointermove", onPointer, { passive: true });
    }

    configure();
    if (live) start();

    return () => {
      disposed = true;
      stop();
      clearTimeout(rt);
      io?.disconnect();
      ro?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", configure);
      document.removeEventListener("visibilitychange", onVisibility);
      room?.removeEventListener("pointermove", onPointer);
      wrote.cake.forEach((el) => {
        el.style.transform = ""; el.style.transformOrigin = ""; el.style.transition = "";
        el.style.removeProperty("--tx"); el.style.removeProperty("--ty");
      });
      wrote.turn.forEach((el) => { el.style.transform = ""; });
      wrote.lamp.forEach((el) => { el.style.transform = ""; el.style.left = ""; el.style.top = ""; });
      wrote.dim.forEach((el) => { el.style.opacity = ""; el.style.transition = ""; });
      wrote.h1.forEach((el) => { el.style.removeProperty("--hx"); el.style.removeProperty("--hy"); });
      if (ctx && ctxOf) ctx.clearRect(0, 0, ctxOf.width, ctxOf.height);
    };
    // The refs and the pick are stable objects; the effect re-runs when the level or the room's contents change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fx, setupKey]);

  return state;
}
