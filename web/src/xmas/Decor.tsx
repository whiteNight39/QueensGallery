import { useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { xmasHas } from ".";
import { Bauble, Bell, Berry, Bow, branch, Cone, Defs, Holly, Pine, Star, type Twig } from "./art";
import { toyTree } from "./shake";
import "./xmas.css";

// Where each piece of the dressing hangs. Every piece is aria-hidden and holds nothing focusable. All let taps
// through except the tree, which shakes when touched (shake.ts); its hit area is clear of every control.

export interface PartProps {
  /** hero: corners and lights in the entrance room; tree: the tree on the hero floor (900px and wider);
   *  plinth: the garland round the cake, and the tree beside it on phones; bow: a hamper's ribbon;
   *  hampers: snow and lights over the hamper room; holly: the sprig on the gift card. */
  part: "hero" | "tree" | "plinth" | "bow" | "hampers" | "holly";
}

// Only the pieces for the current width are drawn (the CSS also hides the others, for the moment before this runs).
const WIDE = window.matchMedia("(min-width: 900px)");
const useWide = () => useSyncExternalStore((l) => { WIDE.addEventListener("change", l); return () => WIDE.removeEventListener("change", l); }, () => WIDE.matches);

const usePrefix = () => "x" + useId().replace(/[^a-zA-Z0-9]/g, "");

function Art({ className, box, style, children }: { className: string; box: string; style?: CSSProperties; children: (p: string) => ReactNode }) {
  const p = usePrefix();
  return (
    <svg className={className} viewBox={box} style={style} aria-hidden="true" focusable="false">
      <Defs p={p} />
      {children(p)}
    </svg>
  );
}

// ---------- the hero's corners, after the top corners of her flier ----------

/** Top left (900px and wider): fir along the top, a pine cone and a gold bauble. Its height follows the free band above the words. */
function CornerLeft() {
  return (
    <Art className="xm-tl" box="0 0 400 130">
      {(p) => (
        <>
          <Pine seed={11} twigs={[
            ...branch([-16, 14], [80, 8], [172, 20], 11, 4, 4),
            ...branch([-16, 26], [150, 18], [332, 44], 13, 1, 9),
            ...branch([-16, 40], [90, 62], [200, 94], 12, 2, 6),
            ...branch([-14, 50], [24, 74], [52, 98], 11, 3, 4),
          ]} />
          <Cone x={130} y={52} h={50} tilt={12} />
          <Bauble p={p} x={248} y={84} r={19} gold top={38} />
          <Bauble p={p} x={40} y={100} r={11} top={66} />
          <Berry p={p} x={182} y={62} r={4.2} />
          <Berry p={p} x={189} y={57} r={3.8} />
          <Berry p={p} x={190} y={65} r={4} />
        </>
      )}
    </Art>
  );
}

/** Down the left margin on wide screens, where there is room beside the words: fir falling from the corner. */
function SideLeft() {
  return (
    <Art className="xm-sl" box="0 0 140 300">
      {(p) => (
        <>
          <Pine seed={15} twigs={[
            ...branch([-12, -6], [40, 90], [44, 214], 12, 12, 6),
            ...branch([-12, 20], [14, 120], [-2, 286], 11, 13, 5),
            ...branch([-12, 40], [66, 70], [104, 128], 11, 14, 4),
          ]} />
          <Bauble p={p} x={70} y={168} r={15} top={96} />
          <Bauble p={p} x={26} y={246} r={12} gold top={200} />
          <Cone x={44} y={110} h={40} tilt={-8} />
        </>
      )}
    </Art>
  );
}

/** Top right (900px and wider): the red bow, the gold bell and red baubles in fir, as in her flier. */
function CornerRight() {
  return (
    <Art className="xm-tr" box="0 0 320 300">
      {(p) => (
        <>
          <Pine seed={21} twigs={[
            ...branch([336, 6], [250, 2], [170, 14], 11, 8, 4),
            ...branch([336, 16], [230, 14], [104, 34], 13, 5, 8),
            ...branch([336, 26], [285, 66], [212, 122], 12, 6, 6),
            ...branch([336, 34], [322, 110], [298, 200], 12, 7, 5),
          ]} />
          <Bauble p={p} x={120} y={62} r={11} gold top={26} />
          <Bauble p={p} x={168} y={86} r={15} top={30} />
          <Bauble p={p} x={292} y={222} r={24} top={160} />
          <path className="xm-thread" d="M228 38V88" strokeWidth="1.2" />
          <Bell p={p} x={228} y={84} h={66} tilt={-5} />
          <Bow p={p} x={270} y={34} s={0.62} tails={1.3} />
        </>
      )}
    </Art>
  );
}

/** Top right on phones: a sprig in the corner and a spray off the right edge beside "An edible". */
function CornerPhone() {
  return (
    <Art className="xm-tp" box="0 0 150 140">
      {(p) => (
        <>
          <Pine seed={31} w={0.8} twigs={[
            ...branch([158, 6], [112, 2], [52, 11], 10, 8, 5),
            ...branch([158, 14], [146, 44], [138, 74], 10, 9, 3),
            ...branch([158, 76], [114, 78], [62, 98], 10, 10, 5),
            ...branch([158, 86], [138, 100], [116, 122], 9, 11, 3),
          ]} />
          <Bauble p={p} x={72} y={101} r={9} top={90} />
          <path className="xm-thread" d="M118 86V90" strokeWidth="0.8" />
          <Bell p={p} x={118} y={88} h={26} tilt={4} />
          <Bow p={p} x={138} y={84} s={0.32} tails={0.6} />
        </>
      )}
    </Art>
  );
}

/** Top left on phones: a low sprig under the header, in the narrow band above the script line. */
function SprigPhone() {
  return (
    <Art className="xm-sp" box="0 0 160 26">
      {(p) => (
        <>
          <Pine seed={35} w={0.75} twigs={[
            ...branch([-12, 9], [60, 4], [132, 11], 7, 16, 5),
            ...branch([-12, 13], [30, 15], [70, 16], 6.5, 17, 3),
          ]} />
          <Berry p={p} x={52} y={13} r={3} />
          <Berry p={p} x={57} y={10} r={2.7} />
          <Berry p={p} x={58} y={15.5} r={2.8} />
        </>
      )}
    </Art>
  );
}

// ---------- fairy lights ----------

/** A string of lights in `n` gentle swags, `per` bulbs to a swag. The wire stretches with the room; the bulbs stay round. */
function Lights({ n, per, className }: { n: number; per: number; className: string }) {
  let d = "M0 0";
  const bulbs: { x: number; y: number; t: number; i: number }[] = [];
  for (let s = 0; s < n; s++) {
    const x0 = (s / n) * 1000, x1 = ((s + 1) / n) * 1000;
    d += `Q${(x0 + x1) / 2} 200 ${x1} 0`;
    for (let j = 0; j < per; j++) {
      const t = (j + 0.5) / per;
      bulbs.push({ x: x0 + (x1 - x0) * t, y: 400 * t * (1 - t), t, i: bulbs.length });
    }
  }
  return (
    <div className={"xm-lights " + className} aria-hidden="true">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" focusable="false">
        <path d={d} className="xm-wire" vectorEffect="non-scaling-stroke" />
      </svg>
      {bulbs.map((b) => (
        <i
          key={b.i}
          className={"xm-bulb" + (b.i % 4 === 1 ? " xm-bulb--gold" : "")}
          style={{
            left: b.x / 10 + "%",
            top: b.y + "%",
            "--t": ((b.t - 0.5) * -24 + ((b.i * 37) % 11) - 5).toFixed(1) + "deg",
            "--d": (-((b.i * 1.7) % 5.3)).toFixed(2) + "s",
            "--u": (3.6 + ((b.i * 0.9) % 2.4)).toFixed(2) + "s",
          } as CSSProperties}
        ><b /></i>
      ))}
    </div>
  );
}

// ---------- the tree ----------

const TREE: Twig[] = (() => {
  const twigs: Twig[] = [];
  const tiers = 7;
  for (let k = 0; k < tiers; k++) {
    const y = 150 - k * 17.5, w = 50 * (1 - k / (tiers + 0.6)), top = y - 16;
    for (const side of [-1, 1]) {
      twigs.push(...branch([60, top], [60 + side * w * 0.5, y - 8], [60 + side * w, y + 5], 7.5 - k * 0.35, 40 + k * 2 + (side > 0 ? 1 : 0), 3));
      twigs.push(...branch([60, top + 3], [60 + side * w * 0.3, y - 2], [60 + side * w * 0.6, y + 7], 6.5 - k * 0.3, 60 + k * 2 + (side > 0 ? 1 : 0), 2));
    }
  }
  twigs.push({ a: [60, 40], c: [60, 30], b: [60, 22], n: 4.5 });
  return twigs;
})();

// The tree's lights, as fractions of its box (left, top).
const TREE_LIGHTS: [number, number][] = [
  [0.5, 0.25], [0.38, 0.36], [0.62, 0.41], [0.3, 0.52], [0.55, 0.55], [0.72, 0.62], [0.22, 0.7], [0.45, 0.7], [0.66, 0.77], [0.3, 0.82], [0.82, 0.8], [0.15, 0.87],
];

/** The tree. It is also a toy (shake.ts): `__hit` takes the hover or tap, `__body` sways, `__burst` holds the flakes.
 *  The wrapper makes no stacking context, so the drawing and the flakes stay behind the words while the hit area is above them. */
function Tree({ className }: { className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? toyTree(ref.current) : undefined), []);
  return (
    <div ref={ref} className={"xm-tree " + className} aria-hidden="true">
      <div className="xm-tree__body">
        <Art className="xm-tree__art" box="0 0 120 180">
          {(p) => (
            <>
              <ellipse cx="60" cy="176" rx="46" ry="4" fill={`url(#${p}h)`} />
              <rect x="56" y="150" width="8" height="14" rx="1" className="xm-trunk" />
              <path d="M44 160H76L72 177H48Z" fill={`url(#${p}m)`} />
              <path d="M43 158H77V163H43Z" fill={`url(#${p}m)`} />
              <Pine seed={50} w={0.62} twigs={TREE} />
              <path d="M28 128Q60 140 94 120M36 98Q62 108 86 90M44 70Q62 78 78 62" className="xm-beads" fill="none" />
              <Bauble p={p} x={30} y={141} r={5} />
              <Bauble p={p} x={84} y={133} r={4.5} gold />
              <Bauble p={p} x={58} y={118} r={4.8} />
              <Bauble p={p} x={40} y={104} r={4} gold />
              <Bauble p={p} x={78} y={98} r={4} />
              <Bauble p={p} x={56} y={78} r={3.6} gold />
              <Bauble p={p} x={70} y={58} r={3.2} />
              <Bauble p={p} x={48} y={52} r={3} />
              <g className="xm-gift">
                <rect x="80" y="160" width="22" height="17" rx="1.5" fill={`url(#${p}s)`} />
                <rect x="89" y="160" width="4" height="17" fill={`url(#${p}m)`} />
                <path d="M91 160C86 152 80 154 84 159ZM91 160C96 152 102 154 98 159Z" fill={`url(#${p}m)`} />
              </g>
              <Star p={p} x={60} y={21} r={8} />
            </>
          )}
        </Art>
        <i className="xm-star-glow" />
        {TREE_LIGHTS.map(([x, y], i) => (
          <i key={i} className="xm-twinkle" style={{ left: x * 100 + "%", top: y * 100 + "%", "--d": (-((i * 1.3) % 4.1)).toFixed(2) + "s", "--u": (2.8 + ((i * 0.7) % 1.9)).toFixed(2) + "s" } as CSSProperties} />
        ))}
        <i className="xm-tree__flash">
          <b className="xm-tree__flare" />
          {TREE_LIGHTS.map(([x, y], i) => <b key={i} style={{ left: x * 100 + "%", top: y * 100 + "%" }} />)}
        </i>
        <i className="xm-tree__glint" />
      </div>
      <div className="xm-tree__burst" />
      <i className="xm-tree__hit" />
    </div>
  );
}

// ---------- the cake's garland ----------

/** Fir laid round the foot of the plinth, tied with a bow: the cake sits in it, as her cakes sit among the flier's greenery. */
function Garland() {
  const R = 178, C = 200;
  const pt = (deg: number, r = R): [number, number] => [C + r * Math.cos((deg * Math.PI) / 180), C + r * Math.sin((deg * Math.PI) / 180)];
  const arc = (from: number, to: number, n: number, seed: number) => branch(pt(from), pt((from + to) / 2, R * 1.03), pt(to), n, seed, 4);
  return (
    <Art className="xm-garland" box="0 0 400 400">
      {(p) => (
        <>
          <Pine seed={70} w={0.9} twigs={[
            ...arc(92, 128, 13, 71), ...arc(88, 52, 13, 72),
            ...arc(112, 150, 12, 73), ...arc(68, 30, 12, 74),
            ...arc(132, 160, 10, 75), ...arc(48, 20, 10, 76),
          ]} />
          <Bauble p={p} x={pt(64)[0]} y={pt(64)[1]} r={11} />
          <Bauble p={p} x={pt(118)[0]} y={pt(118)[1]} r={9.5} gold />
          <Bauble p={p} x={pt(142)[0]} y={pt(142)[1] + 2} r={8} />
          <Bauble p={p} x={pt(36)[0]} y={pt(36)[1] + 2} r={7.5} gold />
          <Berry p={p} x={pt(100)[0] - 22} y={pt(100)[1] - 4} r={3.6} />
          <Berry p={p} x={pt(100)[0] - 16} y={pt(100)[1] - 9} r={3.2} />
          <Berry p={p} x={pt(80)[0] + 16} y={pt(80)[1] - 6} r={3.4} />
          <Bow p={p} x={200} y={366} s={0.42} tails={0} />
        </>
      )}
    </Art>
  );
}

// ---------- snow over the hampers ----------

const FLAKES = Array.from({ length: 18 }, (_, i) => ({
  x: ((i * 61) % 97) + 1.5,
  s: 4.5 + ((i * 7) % 6),
  u: 16 + ((i * 13) % 11),
  d: -((i * 5.3) % 24),
  w: 10 + ((i * 3) % 14),
}));

function Snowfall() {
  return (
    <div className="xm-fall" aria-hidden="true">
      {FLAKES.map((k, i) => (
        <i key={i} style={{ left: k.x + "%", "--u": k.u + "s", "--d": k.d + "s" } as CSSProperties}>
          <b style={{ width: k.s, height: k.s, "--w": k.w + "px", "--v": (k.u / 4).toFixed(1) + "s" } as CSSProperties} />
        </i>
      ))}
    </div>
  );
}

// ---------- the hero layer, which sizes itself to the free band above the words ----------

function HeroLayer() {
  const wide = useWide();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current, room = el?.parentElement, script = room?.querySelector(".hero__script");
    if (!el || !room || !script) return;
    const fit = () => { el.style.setProperty("--band", Math.max(0, script.getBoundingClientRect().top - el.getBoundingClientRect().top) + "px"); };
    fit();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    ro?.observe(room);
    return () => ro?.disconnect();
  }, []);
  return (
    <div ref={ref} className="xm-hero" aria-hidden="true">
      {xmasHas("c") && (wide ? <Lights n={3} per={9} className="xm-lights--wide" /> : <Lights n={2} per={6} className="xm-lights--narrow" />)}
      {wide ? <><SideLeft /><CornerLeft /><CornerRight /></> : <><CornerPhone /><SprigPhone /></>}
    </div>
  );
}

// ---------- the hamper's ribbon ----------

/** A red ribbon round the arch's lower corner, tied in a bow: the framed hamper reads as a gift. The ribbon is
 *  clipped to the frame, with a dark lip where it turns behind the edge. */
const ARCH = "M0 200A200 200 0 0 1 400 200V478Q400 500 378 500H22Q0 500 0 478Z";
function HamperBow() {
  // the ribbon's centre line, across the corner, and the unit vector across it
  const a = [-60, 262], b = [210, 568], n = [-0.75, 0.662], w = 17;
  const band = `M${a[0] + n[0] * w} ${a[1] + n[1] * w}L${b[0] + n[0] * w} ${b[1] + n[1] * w}L${b[0] - n[0] * w} ${b[1] - n[1] * w}L${a[0] - n[0] * w} ${a[1] - n[1] * w}Z`;
  const edge = (k: number) => `M${a[0] + n[0] * k} ${a[1] + n[1] * k}L${b[0] + n[0] * k} ${b[1] + n[1] * k}`;
  return (
    <Art className="xm-bow" box="0 0 400 500">
      {(p) => (
        <>
          <defs>
            <clipPath id={p + "arch"}><path d={ARCH} /></clipPath>
            <clipPath id={p + "lip"}><rect x="-9" y="-9" width="418" height="518" rx="26" /></clipPath>
            <linearGradient id={p + "band"} gradientUnits="userSpaceOnUse" x1={100 + n[0] * w} y1={400 + n[1] * w} x2={100 - n[0] * w} y2={400 - n[1] * w}>
              <stop offset="0" className="xm-s-red-d" />
              <stop offset="0.28" className="xm-s-red" />
              <stop offset="0.5" className="xm-s-red-hi" />
              <stop offset="0.72" className="xm-s-red" />
              <stop offset="1" className="xm-s-red-d" />
            </linearGradient>
          </defs>
          <path d={band} className="xm-red-d" clipPath={`url(#${p}lip)`} />
          <g clipPath={`url(#${p}arch)`}>
            <path d={band} className="xm-ribbon-shadow" transform="translate(5 7)" />
            <path d={band} fill={`url(#${p}band)`} />
            <path d={edge(w - 2.5) + edge(2.5 - w)} className="xm-shine-s" strokeOpacity="0.25" strokeWidth="1.2" fill="none" />
          </g>
          <Bow p={p} x={66} y={388} s={1.12} tails={0.9} rot={-36} />
        </>
      )}
    </Art>
  );
}

export default function Decor({ part }: PartProps) {
  const wide = useWide();
  switch (part) {
    case "hero":
      return xmasHas("b") ? <HeroLayer /> : null;
    case "tree":
      return xmasHas("c") && wide ? <Tree className="xm-tree--hero" /> : null;
    case "plinth":
      return xmasHas("b") ? <><Garland />{xmasHas("c") && !wide && <Tree className="xm-tree--plinth" />}</> : null;
    case "bow":
      return xmasHas("b") ? <HamperBow /> : null;
    case "hampers":
      return (
        <>
          <Snowfall />
          {xmasHas("c") && (wide ? <Lights n={3} per={8} className="xm-lights--wide xm-lights--hampers" /> : <Lights n={2} per={6} className="xm-lights--narrow xm-lights--hampers" />)}
        </>
      );
    case "holly":
      return xmasHas("b") ? <Art className="xm-holly" box="-60 -62 110 82">{(p) => <Holly p={p} x={0} y={0} s={1} rot={-8} />}</Art> : null;
  }
}
