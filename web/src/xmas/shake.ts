import { calm } from "../fx";

// The tree as a toy: hover it (mouse) or tap it and it sways from its foot as if bumped, its lights flare, and a
// puff of snow and gold sparkles shakes off the branches and drifts down. Lite: the lights flare, nothing moves.
// Only transform and opacity animate (Web Animations); each flake is a short-lived element, removed when it lands.
// No preventDefault anywhere, so a swipe that starts on the tree still scrolls the page.

const COOLDOWN = 700; // ms between bursts, so a burst of taps never piles up flakes
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const hover = window.matchMedia("(hover: hover)");

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const f2 = (n: number) => n.toFixed(2);

/** A damped sway from the foot: `dir` 1 tips the top to the right first. */
function sway(dir: number, deg: number): Keyframe[] {
  const at = [0, 0.13, 0.32, 0.5, 0.67, 0.83, 1];
  const amp = [0, 1, -0.6, 0.34, -0.17, 0.06, 0];
  return at.map((offset, i) => ({
    offset,
    transform: `rotate(${f2(dir * deg * amp[i])}deg) scale(${i === 1 ? "1.012, 0.985" : "1"})`,
    easing: i === 0 ? "cubic-bezier(0.2, 0.8, 0.3, 1)" : "cubic-bezier(0.45, 0, 0.55, 1)",
  }));
}

/** What shakes off: soft snow, six-armed flakes and gold sparkles, in this order, round and round. */
type Kind = "snow" | "flake" | "spark";
const MIX: Record<"small" | "big", Kind[]> = {
  small: ["snow", "spark", "snow", "flake", "spark", "snow", "spark", "flake"],
  big: ["snow", "spark", "flake", "snow", "spark", "flake", "snow", "spark"],
};
const SIZE: Record<Kind, [number, number, number, number]> = { snow: [2.8, 4.4, 3.4, 6.2], flake: [7.5, 10, 9, 14], spark: [8, 11.5, 11, 17] }; // px: phone min, max; desktop min, max

/** One piece: its path, simulated once at 60 steps a second, then laid down as keyframes. */
function flight(W: number, H: number, d: number, kind: Kind, floor: number, small: boolean): { kf: Keyframe[]; ms: number; size: number } {
  const spark = kind === "spark";
  // from anywhere on the branches, more of them low down where the tree is wide
  const u = Math.sqrt(Math.random());
  const y0 = H * (0.2 + 0.64 * u);
  const half = W * 0.43 * ((y0 / H - 0.12) / 0.74);
  const side = Math.random() < 0.5 ? 1 : -1;
  const x0 = W / 2 + side * half * rnd(0.1, 1);
  const S = small ? H * 1.3 : H; // the phone tree is small; its puff is a little bigger for its size
  const life = spark ? rnd(0.7, 1.1) : rnd(1.0, 1.5);
  // flung the way the tree swings (d), spread by where it sat, a little up before it falls
  let vx = (d * rnd(0.3, 0.95) + side * rnd(0, 0.4)) * S;
  let vy = -rnd(0.05, 0.6) * S;
  const g = (spark ? 1.5 : 1.2) * S, drag = spark ? 2.2 : 2.8, fall = (spark ? rnd(0.45, 0.6) : rnd(0.28, 0.45)) * S; // snow settles into a slow fall
  const ph = rnd(0, 6.3), wob = spark ? 0 : rnd(0.03, 0.08) * S;
  let x = x0, y = y0;
  const pts: [number, number][] = [];
  const steps = Math.round(life * 60), every = Math.max(1, Math.round(steps / 10));
  for (let s = 0; s <= steps; s++) {
    if (s % every === 0 || s === steps) pts.push([x + Math.sin(s / 60 * 5 + ph) * wob * Math.min(1, s / 20), y]);
    const dt = 1 / 60;
    vx *= Math.exp(-drag * dt);
    vy = Math.min(fall, (vy + g * dt) * Math.exp(-drag * 0.35 * dt));
    x += vx * dt; y += vy * dt;
  }
  const [a, b, c, e] = SIZE[kind];
  const size = small ? rnd(a, b) : rnd(c, e);
  const spin = rnd(-1, 1) * (kind === "flake" ? 90 : 120);
  const kf = pts.map(([px, py], i): Keyframe => {
    const t = i / (pts.length - 1);
    // in quickly, gone by the end of its life, and faded out before it reaches the floor of the burst's box
    const life = Math.min(1, t / 0.08) * (t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1);
    const low = Math.max(0, Math.min(1, (floor - py) / (H * 0.18)));
    let op = life * low;
    let s = 1;
    if (spark) { s = t < 0.15 ? 0.3 + t / 0.15 * 0.9 : 1.2 - t * 0.7; op *= i % 2 ? 0.55 : 1; } // a sparkle twinkles as it falls
    else s = kind === "flake" ? 1 - t * 0.2 : 1 - t * 0.35;
    return { offset: t, opacity: f2(op), transform: `translate3d(${f2(px - size / 2)}px, ${f2(py - size / 2)}px, 0) rotate(${f2(spin * t)}deg) scale(${f2(s)})` };
  });
  return { kf, ms: life * 1000, size };
}

/** Wires up one tree. Returns its cleanup. */
export function toyTree(root: HTMLElement): () => void {
  const body = root.querySelector<HTMLElement>(".xm-tree__body");
  const flash = root.querySelector<HTMLElement>(".xm-tree__flash");
  const burst = root.querySelector<HTMLElement>(".xm-tree__burst");
  const hit = root.querySelector<HTMLElement>(".xm-tree__hit");
  if (!body || !flash || !burst || !hit) return () => {};
  let last = -1e9, swing: Animation | null = null, flare: Animation | null = null;

  function go(clientX: number | null) {
    const now = performance.now();
    if (now - last < COOLDOWN) return;
    last = now;
    const still = calm();
    flare?.cancel();
    if (reduce.matches) flare = flash!.animate([{ opacity: 0 }, { opacity: 0.5, offset: 0.3 }, { opacity: 0 }], { duration: 600, easing: "ease-out" });
    else flare = flash!.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0.45, offset: 0.34 }, { opacity: 0.9, offset: 0.5 }, { opacity: 0 }],
      { duration: still ? 700 : 900, easing: "ease-out" },
    );
    if (still) return; // lite: only the lights flare

    const r = root.getBoundingClientRect(); // the wrapper does not sway, so this is the tree at rest
    const W = r.width, H = r.height;
    if (!W || !H) return;
    // pushed from the side it was touched on; a tap in the middle picks a side
    const dir = clientX === null || Math.abs(clientX - (r.left + W / 2)) < W * 0.08 ? (Math.random() < 0.5 ? -1 : 1) : clientX < r.left + W / 2 ? 1 : -1;
    swing?.cancel();
    swing = body!.animate(sway(dir, H < 110 ? 6 : 4.5), { duration: 780 });

    const small = H < 110;
    const n = small ? 18 : 28;
    const floor = H * (small ? 1.28 : 1.32); // flakes fade out a little below the tree's foot
    const frag = document.createDocumentFragment();
    const queue: [HTMLElement, Keyframe[], KeyframeAnimationOptions][] = [];
    const mix = MIX[small ? "small" : "big"];
    for (let i = 0; i < n; i++) {
      const kind = mix[i % mix.length];
      // two waves: most fly off the way it is pushed; a third as it swings back the other way (at about 250ms)
      const back = i % 3 === 2;
      const { kf, ms, size } = flight(W, H, back ? -dir : dir, kind, floor, small);
      const el = document.createElement("i");
      el.className = "xm-p xm-p--" + kind;
      el.style.width = el.style.height = f2(size) + "px";
      el.style.opacity = "0";
      frag.appendChild(el);
      queue.push([el, kf, { duration: ms, delay: back ? rnd(200, 260) : rnd(0, 70), easing: "linear", fill: "backwards" }]);
    }
    burst!.appendChild(frag);
    for (const [el, kf, o] of queue) el.animate(kf, o).onfinish = () => el.remove();
  }

  const onEnter = (e: PointerEvent) => { if (e.pointerType === "mouse" && hover.matches) go(e.clientX); };
  const onClick = (e: MouseEvent) => go(e.detail === 0 ? null : e.clientX);
  hit.addEventListener("pointerenter", onEnter);
  hit.addEventListener("click", onClick);
  return () => {
    hit.removeEventListener("pointerenter", onEnter);
    hit.removeEventListener("click", onClick);
    swing?.cancel();
    flare?.cancel();
    burst.replaceChildren();
  };
}
