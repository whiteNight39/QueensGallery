// Snow for the room's canvas, in place of the dust (src/components/room.ts). Soft flakes fall slowly through the
// lamp light: faint across the room, bright where the light is. Each flake is a small sprite drawn once.

export interface Flake { x: number; y: number; z: number; r: number; vy: number; p: number; sw: number; star: boolean; rot: number; vr: number }
export interface Snow { flakes: Flake[]; soft: HTMLCanvasElement; star: HTMLCanvasElement; day: boolean; last: number }

function sprite(size: number, draw: (c: CanvasRenderingContext2D, h: number) => void): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const c = cv.getContext("2d");
  if (c) draw(c, size / 2);
  return cv;
}

/** "#rrggbb" from a token, as "r,g,b". */
function rgb(token: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(token).trim() || fallback;
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(v);
  return m ? `${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)}` : "255,255,255";
}

function sprites(day: boolean) {
  // Night: warm white. Day: a tinted, frosted flake (--xm-snow, --xm-snow-edge), or white would vanish on the ivory wall.
  const core = day ? rgb("--xm-snow", "#f4f9fd") : "255,250,238";
  const edge = day ? rgb("--xm-snow-edge", "#8fb4d6") : core;
  const soft = sprite(32, (c, h) => {
    const g = c.createRadialGradient(h, h, 0, h, h, h);
    if (day) {
      // a tinted, frosted body that softens to nothing: no bright centre, which would read as a bubble
      g.addColorStop(0, `rgba(${core},1)`); g.addColorStop(0.4, `rgba(${core},0.95)`);
      g.addColorStop(0.7, `rgba(${edge},0.7)`); g.addColorStop(1, `rgba(${edge},0)`);
    } else {
      g.addColorStop(0, `rgba(${core},1)`); g.addColorStop(0.38, `rgba(${core},0.85)`); g.addColorStop(1, `rgba(${core},0)`);
    }
    c.fillStyle = g; c.fillRect(0, 0, 32, 32);
  });
  const star = sprite(48, (c, h) => {
    const g = c.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, `rgba(${day ? edge : core},${day ? 0.3 : 0.5})`); g.addColorStop(1, `rgba(${day ? edge : core},0)`);
    c.fillStyle = g; c.fillRect(0, 0, 48, 48);
    c.translate(h, h);
    c.lineCap = "round";
    const strokes: [number, string][] = day ? [[4, `rgba(${edge},1)`], [1.7, "rgba(255,255,255,1)"]] : [[1.7, `rgba(${core},0.95)`]];
    for (const [w, col] of strokes) {
      c.lineWidth = w; c.strokeStyle = col;
      for (let i = 0; i < 6; i++) {
        c.save(); c.rotate((i * Math.PI) / 3);
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h * 0.78);
        c.moveTo(0, -h * 0.42); c.lineTo(-h * 0.18, -h * 0.58); c.moveTo(0, -h * 0.42); c.lineTo(h * 0.18, -h * 0.58);
        c.stroke(); c.restore();
      }
    }
  });
  return { soft, star };
}

export function makeSnow(w: number, h: number, day: boolean): Snow {
  const n = Math.min(day ? 130 : 110, Math.round(w / (day ? 7 : 9))); // more by day: pale flakes on a pale wall
  const flakes = Array.from({ length: n }, (): Flake => {
    const z = Math.random();
    return {
      x: Math.random() * w, y: Math.random() * h, z,
      r: 1.3 + z * z * 3.4,
      vy: 0.16 + z * 0.42 + Math.random() * 0.06,
      p: Math.random() * 6.3, sw: 0.12 + Math.random() * 0.3,
      star: day ? z > 0.3 && Math.random() < 0.7 : z > 0.72 && Math.random() < 0.45, // by day the six-armed flakes carry the idea
      rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.01,
    };
  });
  return { flakes, ...sprites(day), day, last: 0 };
}

/** One frame. (lx, ly) is the lamp on the canvas, R the reach of its light. */
export function drawSnow(ctx: CanvasRenderingContext2D, s: Snow, w: number, h: number, now: number, lx: number, ly: number, R: number) {
  const dt = s.last ? Math.min(3, (now - s.last) / 16.7) : 1;
  s.last = now;
  ctx.clearRect(0, 0, w, h);
  for (const f of s.flakes) {
    f.y += f.vy * dt;
    f.x += Math.sin(now / 1900 + f.p) * f.sw * dt;
    f.rot += f.vr * dt;
    if (f.y > h + 8) { f.y = -8; f.x = Math.random() * w; }
    const glow = Math.max(0, 1 - Math.hypot(f.x - lx, f.y - ly) / R);
    const a = s.day ? 0.78 + f.z * 0.22 : 0.36 + f.z * 0.3 + glow * 0.6;
    ctx.globalAlpha = Math.min(1, a);
    if (f.star) {
      const size = f.r * (s.day ? 5.4 : 4.2);
      const c = Math.cos(f.rot), si = Math.sin(f.rot);
      ctx.setTransform(c, si, -si, c, f.x, f.y);
      ctx.drawImage(s.star, -size / 2, -size / 2, size, size);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      const size = f.r * (s.day ? 3.2 : 2.6);
      ctx.drawImage(s.soft, f.x - size / 2, f.y - size / 2, size, size);
    }
  }
  ctx.globalAlpha = 1;
}
