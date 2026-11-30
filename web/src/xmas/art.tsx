import type { ReactNode } from "react";

// The drawings, after the props in her Christmas flier: pine, red baubles, gold bells, red ribbon, holly.
// Flat with soft shading. Pine is grown from a seed (so it is the same on every visit), needle by needle,
// which keeps the code small and the branches alive. Every colour is a token in tokens.css (--xm-*).

export type P = [number, number];

/** A small seeded random source, so each branch grows the same way every time. */
export function seeded(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);
const at = (a: P, c: P, b: P, t: number): P => {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
};
const dir = (a: P, c: P, b: P, t: number): P => {
  const x = 2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0]);
  const y = 2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1]);
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
const turn = ([x, y]: P, a: number): P => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

/** A twig: from a, bending toward c, ending at b. `n` is the needle length at its base. */
export interface Twig { a: P; c: P; b: P; n: number }

interface Needles { stems: string; layers: [string, string, string, string] }

/** Needles along each twig, sorted into four tones from the shaded back to the lit tips. */
function grow(twigs: Twig[], seed: number): Needles {
  const r = seeded(seed);
  const layers: [string[], string[], string[], string[]] = [[], [], [], []];
  let stems = "";
  for (const { a, c, b, n } of twigs) {
    stems += `M${f(a[0])} ${f(a[1])}Q${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])}`;
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]) + Math.hypot(b[0] - c[0], b[1] - c[1]);
    const steps = Math.max(5, Math.round(len / (n * 0.15)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = at(a, c, b, t), d = dir(a, c, b, t);
      const taper = 1 - 0.5 * t * t;
      for (const side of [-1, 1]) {
        // a forward needle, and a shorter one splayed wider underneath, so the sprig looks full
        for (const back of [false, true]) {
          if (back && r() < 0.35) continue;
          const ang = side * (back ? 1.05 + r() * 0.45 : 0.5 + r() * 0.5);
          const l = n * taper * (back ? 0.6 + r() * 0.25 : 0.78 + r() * 0.4);
          const [ux, uy] = turn(d, ang);
          const e: P = [p[0] + ux * l, p[1] + uy * l];
          const bend = side * l * 0.14;
          const m: P = [p[0] + ux * l * 0.5 - uy * bend, p[1] + uy * l * 0.5 + ux * bend];
          // light comes from above: needles pointing up are lit, those pointing down are in shade
          const roll = r() + (back ? -0.3 : 0) - uy * 0.28;
          const k = roll < 0.3 ? 0 : roll < 0.66 ? 1 : roll < 0.94 ? 2 : 3;
          layers[k].push(`M${f(p[0])} ${f(p[1])}Q${f(m[0])} ${f(m[1])} ${f(e[0])} ${f(e[1])}`);
        }
      }
    }
    // a tuft over the tip
    const d = dir(a, c, b, 1);
    for (const s of [-0.25, 0, 0.25]) {
      const [ux, uy] = turn(d, s);
      layers[2].push(`M${f(b[0] - d[0] * n * 0.3)} ${f(b[1] - d[1] * n * 0.3)}L${f(b[0] + ux * n * 0.55)} ${f(b[1] + uy * n * 0.55)}`);
    }
  }
  return { stems, layers: layers.map((l) => l.join("")) as Needles["layers"] };
}

/** A branch of fir: a main twig and side twigs off it, alternately. */
export function branch(a: P, c: P, b: P, n: number, seed: number, sides = 6): Twig[] {
  const r = seeded(seed * 7 + 3);
  const twigs: Twig[] = [{ a, c, b, n }];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 0; i < sides; i++) {
    const t = 0.16 + (i / sides) * 0.7 + r() * 0.05;
    const p = at(a, c, b, t), d = dir(a, c, b, t);
    const side = i % 2 ? 1 : -1;
    const sl = len * (0.42 - t * 0.25) * (0.8 + r() * 0.4);
    const [ux, uy] = turn(d, side * (0.55 + r() * 0.3));
    const end: P = [p[0] + ux * sl, p[1] + uy * sl];
    const [vx, vy] = turn(d, side * 0.25);
    const mid: P = [p[0] + vx * sl * 0.5, p[1] + vy * sl * 0.5];
    twigs.push({ a: p, c: mid, b: end, n: n * 0.85 });
  }
  return twigs;
}

/** Fir, drawn from twigs. Shaded needles first, lit ones last. */
export function Pine({ twigs, seed, w = 1 }: { twigs: Twig[]; seed: number; w?: number }) {
  const { stems, layers } = grow(twigs, seed);
  return (
    <g fill="none" strokeLinecap="round">
      <path className="xm-pshadow" d={layers[0] + layers[1]} strokeWidth={2.4 * w} transform={`translate(${f(1.4 * w)} ${f(2.6 * w)})`} />
      <path className="xm-stem" d={stems} strokeWidth={1.6 * w} />
      <path className="xm-n0" d={layers[0]} strokeWidth={2.1 * w} />
      <path className="xm-n1" d={layers[1]} strokeWidth={1.8 * w} />
      <path className="xm-n2" d={layers[2]} strokeWidth={1.5 * w} />
      <path className="xm-n3" d={layers[3]} strokeWidth={1.2 * w} />
    </g>
  );
}

/** Gradients for one drawing. Ids are prefixed, so each <svg> is self-contained. */
export function Defs({ p }: { p: string }) {
  return (
    <defs>
      <radialGradient id={p + "r"} cx="0.4" cy="0.36" r="0.7" fx="0.34" fy="0.28">
        <stop offset="0" className="xm-s-red-hi" />
        <stop offset="0.38" className="xm-s-red" />
        <stop offset="1" className="xm-s-red-d" />
      </radialGradient>
      <radialGradient id={p + "g"} cx="0.4" cy="0.36" r="0.7" fx="0.34" fy="0.28">
        <stop offset="0" className="xm-s-gold-hi" />
        <stop offset="0.4" className="xm-s-gold" />
        <stop offset="1" className="xm-s-gold-d" />
      </radialGradient>
      <linearGradient id={p + "m"} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" className="xm-s-gold-d" />
        <stop offset="0.3" className="xm-s-gold-hi" />
        <stop offset="0.55" className="xm-s-gold" />
        <stop offset="1" className="xm-s-gold-d" />
      </linearGradient>
      <linearGradient id={p + "s"} x1="0" x2="0.35" y1="0" y2="1">
        <stop offset="0" className="xm-s-red-hi" />
        <stop offset="0.45" className="xm-s-red" />
        <stop offset="1" className="xm-s-red-d" />
      </linearGradient>
      <radialGradient id={p + "h"}>
        <stop offset="0" className="xm-s-shade" stopOpacity="0.45" />
        <stop offset="1" className="xm-s-shade" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** A glass bauble on a thread from `top`. */
export function Bauble({ p, x, y, r, gold, top }: { p: string; x: number; y: number; r: number; gold?: boolean; top?: number }) {
  const cap = r * 0.42;
  return (
    <g>
      {top !== undefined && <path className="xm-thread" d={`M${f(x)} ${f(top)}V${f(y - r - cap * 0.6)}`} strokeWidth={Math.max(0.8, r * 0.06)} />}
      <circle cx={x} cy={y} r={r} fill={`url(#${p}${gold ? "g" : "r"})`} />
      <ellipse cx={x - r * 0.34} cy={y - r * 0.42} rx={r * 0.24} ry={r * 0.13} transform={`rotate(-35 ${f(x - r * 0.34)} ${f(y - r * 0.42)})`} className="xm-shine" opacity="0.55" />
      <circle cx={x - r * 0.5} cy={y - r * 0.12} r={r * 0.07} className="xm-shine" opacity="0.5" />
      <path d={`M${f(x - r * 0.62)} ${f(y + r * 0.42)}Q${f(x)} ${f(y + r * 0.92)} ${f(x + r * 0.62)} ${f(y + r * 0.42)}`} fill="none" className="xm-shine-s" strokeOpacity="0.16" strokeWidth={r * 0.08} strokeLinecap="round" />
      <rect x={x - cap / 2} y={y - r - cap * 0.55} width={cap} height={cap * 0.7} rx={cap * 0.12} fill={`url(#${p}m)`} />
      <path className="xm-gold-line" d={`M${f(x - cap / 2)} ${f(y - r - cap * 0.2)}h${f(cap)}`} strokeWidth={Math.max(0.5, r * 0.035)} />
    </g>
  );
}

/** A gold bell, mouth down, `h` tall, its crown at (x, y). */
export function Bell({ p, x, y, h, tilt = 0 }: { p: string; x: number; y: number; h: number; tilt?: number }) {
  const s = h / 100;
  return (
    <g transform={`translate(${f(x)} ${f(y)}) rotate(${tilt}) scale(${s.toFixed(3)}) translate(-50 -6)`}>
      <circle cx="50" cy="6" r="6" fill="none" stroke={`url(#${p}m)`} strokeWidth="3" />
      <ellipse cx="50" cy="88" rx="9" ry="8" className="xm-gold-d" />
      <path d="M50 11C34 11 28 23 27 39C26 55 22 67 12 77C8 81 10 85 15 85H85C90 85 92 81 88 77C78 67 74 55 73 39C72 23 66 11 50 11Z" fill={`url(#${p}m)`} />
      <path d="M13 80Q50 92 87 80" fill="none" className="xm-gold-line" strokeWidth="3" opacity="0.8" />
      <path d="M38 22C33 34 33 52 28 68" fill="none" className="xm-shine-s" strokeOpacity="0.5" strokeWidth="4" strokeLinecap="round" />
      <path d="M30 70Q50 75 70 70" fill="none" className="xm-gold-line" strokeWidth="1.5" opacity="0.6" />
    </g>
  );
}

/** A red satin bow, about 120 wide and 100 tall at scale 1, its knot at (x, y). */
export function Bow({ p, x, y, s, tails = 1, rot = 0 }: { p: string; x: number; y: number; s: number; tails?: number; rot?: number }) {
  const g = `url(#${p}s)`;
  return (
    <g transform={`translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${s.toFixed(3)}) translate(-60 -40)`}>
      {/* tails, cut in a V */}
      <path d={`M55 44C49 ${60 + 6 * tails} 40 ${74 + 14 * tails} 27 ${90 + 22 * tails}L37 ${85 + 22 * tails}L41 ${96 + 22 * tails}C51 ${78 + 14 * tails} 59 ${62 + 6 * tails} 62 46Z`} fill={g} />
      <path d={`M65 44C71 ${60 + 6 * tails} 80 ${72 + 14 * tails} 95 ${86 + 22 * tails}L85 ${83 + 22 * tails}L82 ${94 + 22 * tails}C70 ${77 + 14 * tails} 61 ${62 + 6 * tails} 58 46Z`} className="xm-red-d" />
      {/* loops */}
      <path d="M60 40C42 12 6 6 8 30C10 52 40 52 60 40Z" fill={g} />
      <path d="M60 40C78 12 114 6 112 30C110 52 80 52 60 40Z" fill={g} />
      <path d="M60 40C46 28 24 24 18 34C30 36 46 40 60 40Z" className="xm-red-d" opacity="0.85" />
      <path d="M60 40C74 28 96 24 102 34C90 36 74 40 60 40Z" className="xm-red-d" opacity="0.85" />
      <path d="M14 26C20 16 34 16 44 24" fill="none" className="xm-shine-s" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
      <path d="M76 24C86 16 100 16 106 26" fill="none" className="xm-shine-s" strokeOpacity="0.2" strokeWidth="3" strokeLinecap="round" />
      {/* knot */}
      <rect x="51" y="31" width="18" height="19" rx="7" fill={g} />
      <path d="M54 36Q60 33 66 36" fill="none" className="xm-shine-s" strokeOpacity="0.3" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

/** One holly leaf from `a` to `b`, spiked along both edges. */
function leaf(a: P, b: P, w: number): string {
  const d: P = [b[0] - a[0], b[1] - a[1]];
  const L = Math.hypot(d[0], d[1]);
  const u: P = [d[0] / L, d[1] / L], v: P = [-u[1], u[0]];
  const pt = (t: number, s: number): P => [a[0] + u[0] * L * t + v[0] * s, a[1] + u[1] * L * t + v[1] * s];
  const spikes = 4;
  let path = `M${f(a[0])} ${f(a[1])}`;
  for (const side of [1, -1]) {
    const ts = side === 1 ? [...Array(spikes)].map((_, i) => (i + 1) / (spikes + 1)) : [...Array(spikes)].map((_, i) => (spikes - i) / (spikes + 1));
    for (const t of ts) {
      const half = Math.sin(Math.PI * t) * w;
      const tip = pt(t, side * half * 1.12);
      const prev = pt(t - side * 0.1, side * half * 0.55);
      path += `Q${f(prev[0])} ${f(prev[1])} ${f(tip[0])} ${f(tip[1])}`;
    }
    const end = side === 1 ? b : a;
    const before = pt(side === 1 ? 0.92 : 0.08, side * w * 0.25);
    path += `Q${f(before[0])} ${f(before[1])} ${f(end[0])} ${f(end[1])}`;
  }
  return path + "Z";
}

/** A sprig of holly: leaves fanning from (x, y), berries at the heart. */
export function Holly({ p, x, y, s, rot = 0 }: { p: string; x: number; y: number; s: number; rot?: number }) {
  const leaves: [P, P, number][] = [[[0, 0], [-46, -26], 13], [[0, 0], [40, -34], 12], [[0, 0], [-8, -50], 11]];
  return (
    <g transform={`translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${s.toFixed(3)})`}>
      {leaves.map(([a, b, w], i) => (
        <g key={i}>
          <path d={leaf(a, b, w)} className={i === 2 ? "xm-leaf-l" : "xm-leaf"} />
          <path d={`M${a[0]} ${a[1]}L${f(b[0] * 0.92)} ${f(b[1] * 0.92)}`} className="xm-vein" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <Berry p={p} x={-6} y={-4} r={6.5} />
      <Berry p={p} x={6} y={-6} r={6} />
      <Berry p={p} x={0} y={5} r={6.5} />
    </g>
  );
}

/** A berry: a small bauble without the cap. */
export function Berry({ p, x, y, r }: { p: string; x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={`url(#${p}r)`} />
      <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.25} className="xm-shine" opacity="0.55" />
    </g>
  );
}

/** A pine cone hanging tip down, `h` tall, its stalk at (x, y). Rows of scales, each lower row over the one above. */
export function Cone({ x, y, h, tilt = 0 }: { x: number; y: number; h: number; tilt?: number }) {
  const s = h / 100;
  const scales: ReactNode[] = [];
  for (let row = 0; row < 8; row++) {
    const cy = 6 + row * 10.5;
    const half = Math.sin(((row + 1) / 9.2) * Math.PI) * 25 + 3;
    const n = row % 2 ? 4 : 3;
    const sw = ((half * 2) / n) * 1.08;
    for (let i = 0; i < n; i++) {
      const cx = 50 + (i - (n - 1) / 2) * ((half * 2) / n);
      const l = cx - sw / 2, r = cx + sw / 2;
      scales.push(
        <g key={row + "-" + i}>
          <path d={`M${f(l)} ${f(cy)}C${f(l)} ${f(cy + 9)} ${f(cx - 2)} ${f(cy + 13)} ${f(cx)} ${f(cy + 14)}C${f(cx + 2)} ${f(cy + 13)} ${f(r)} ${f(cy + 9)} ${f(r)} ${f(cy)}Q${f(cx)} ${f(cy - 3)} ${f(l)} ${f(cy)}Z`} className="xm-cone" />
          <path d={`M${f(cx - sw * 0.22)} ${f(cy + 8)}Q${f(cx)} ${f(cy + 13)} ${f(cx + sw * 0.22)} ${f(cy + 8)}`} className="xm-cone-l" fill="none" strokeWidth="2.2" strokeLinecap="round" />
        </g>,
      );
    }
  }
  return (
    <g transform={`translate(${f(x)} ${f(y)}) rotate(${tilt}) scale(${s.toFixed(3)}) translate(-50 0)`}>
      <path d="M50 -6V8" className="xm-stem" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="50" cy="50" rx="24" ry="45" className="xm-cone-d" />
      {scales}
    </g>
  );
}

/** A five-pointed star centred at (x, y). */
export function Star({ p, x, y, r }: { p: string; x: number; y: number; r: number }) {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    d += (i ? "L" : "M") + f(x + Math.cos(a) * rr) + " " + f(y + Math.sin(a) * rr);
  }
  return <path d={d + "Z"} fill={`url(#${p}g)`} className="xm-star" />;
}
