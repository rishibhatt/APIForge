/**
 * Paints the home page artwork: a smooth scene is sampled by thousands of brush strokes.
 * Run on macOS: node scripts/paint-home-art.mjs [dawn|dusk|sky|clay|ember ...]
 * Writes public/images/home/<name>.jpg (sips does the JPEG encoding).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = new URL("../public/images/home/", import.meta.url).pathname;

/* —— helpers —— */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const f = x - xi, g = y - yi;
  const u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, oct = 5) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise(x, y);
    n += a;
    a *= 0.5;
    [x, y] = [x * 1.62 - y * 1.18 + 7.3, x * 1.18 + y * 1.62 + 3.1];
  }
  return s / n;
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ramp = (stops, t) => {
  for (let i = 1; i < stops.length; i++)
    if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], smooth(stops[i - 1][0], stops[i][0], t));
  return stops.at(-1)[1];
};
const S = (list) => list.map(([t, c]) => [t, rgb(c)]);

/* —— scenes: (x in 0..aspect, y in 0..1) → { c, a } colour and stroke angle —— */
function landscape(p) {
  return (x, y) => {
    const t = y / p.horizon;
    let c = ramp(p.sky, t);
    let a = (fbm(x * 0.9, y * 2, 3) - 0.5) * 0.7;
    const warp = fbm(x * 0.8 + 4, y * 2.2, 4);
    const cloud = fbm(x * 1.1 + warp * 1.3 + p.seed, y * 5.2 + warp * 1.6, 6);
    const den = smooth(0.5, 0.72, cloud) * smooth(0.12, 0.45, t);
    const lit = smooth(0.46, 0.66, fbm(x * 1.6 + p.seed, y * 6 - 0.35, 4));
    c = mix(c, mix(p.cloudShade, p.cloudLit, lit), den * p.cloud);

    p.ridges.forEach((r, i) => {
      const top = r.y - r.h * (fbm(x * r.f + i * 9.1 + p.seed, i * 3.7, 5) - 0.38);
      if (y < top) return;
      const d = y - top;
      const face = smooth(0.42, 0.62, fbm(x * r.f * 5 + d * 9, d * 14 + i, 4));
      c = mix(mix(r.c, r.l, face * 0.75), p.haze, smooth(0, r.fade, d) * 0.72);
      a = (fbm(x * 6, d * 8, 2) - 0.5) * 1.5 * smooth(0, 0.05, d);
    });

    p.hills.forEach((h, i) => {
      const line = (q) => h.y + h.a * Math.sin(q * h.f + h.p) + h.a * 0.35 * Math.sin(q * h.f * 2.3 + h.p * 1.7);
      const top = line(x);
      if (y < top) return;
      const d = y - top;
      const slope = (line(x + 0.01) - top) / 0.01;
      const fold = fbm(x * 1.7 + i * 5 + d * 1.4, d * 3.4 - x * 0.5 + i, 4);
      const light = smooth(-0.32, 0.42, -slope * 0.85 + (fold - 0.5) * 2.1 - d * 0.55 + h.b);
      const tuft = fbm(x * 26, y * 9, 3) - 0.5;
      c = mix(h.s, h.l, clamp(light + tuft * 0.22));
      c = mix(c, h.r, smooth(0.035, 0, d) * 0.55 * light);
      c = mix(c, h.v, smooth(0.5, 0.75, fbm(x * 2.4 + 11 * i, y * 6, 4)) * 0.4);
      a = Math.atan(slope) * (1 - clamp(d * 1.5)) + (fold - 0.5) * 1.3;
    });
    return { c, a };
  };
}
function flow(p) {
  return (x, y) => {
    const u = x * 0.86 + y * 0.5, v = -x * 0.5 + y * 0.86;
    const w = fbm(u * 1.1 + p.seed, v * 1.7, 4);
    const n = fbm(u * 0.8 + w * 1.5 + p.seed, v * 2.6 + w * 1.9, 5);
    const c = ramp(p.stops, clamp((n - 0.26) / 0.48));
    const veil = smooth(0.52, 0.74, fbm(u * 1.4 - p.seed, v * 4.4 + w * 2, 5));
    return { c: mix(c, p.veil, veil * 0.6), a: 0.53 + (w - 0.5) * 1.7 };
  };
}

const PRESETS = {
  dawn: {
    size: [2560, 1440],
    scene: landscape({
      seed: 11.8, horizon: 0.64, cloud: 0.9,
      sky: S([[0, "#c9d9ea"], [0.3, "#a9c3e0"], [0.58, "#c3cde4"], [0.78, "#ecd3d2"], [0.92, "#f7dcc0"], [1, "#fae6c9"]]),
      cloudLit: rgb("#fff4e8"), cloudShade: rgb("#cfc9de"), haze: rgb("#f0dcd0"),
      ridges: [
        { y: 0.615, h: 0.16, f: 1.5, c: rgb("#a3b2d2"), l: rgb("#cfc3d6"), fade: 0.09 },
        { y: 0.655, h: 0.13, f: 2.1, c: rgb("#8c9dc0"), l: rgb("#d9b9bd"), fade: 0.1 },
      ],
      hills: [
        { y: 0.665, a: 0.022, f: 3.1, p: 0.4, b: 0.34, s: rgb("#a3ad9d"), l: rgb("#efcf9f"), r: rgb("#fbe3b8"), v: rgb("#b9b494") },
        { y: 0.735, a: 0.045, f: 2.3, p: 2.5, b: 0.34, s: rgb("#86a08c"), l: rgb("#efbd87"), r: rgb("#fbd9a4"), v: rgb("#c2a877") },
        { y: 0.85, a: 0.05, f: 1.9, p: 5.2, b: 0.3, s: rgb("#71907d"), l: rgb("#e8ab75"), r: rgb("#f8cd94"), v: rgb("#a9a06e") },
      ],
    }),
  },
  dusk: {
    size: [2560, 1280],
    scene: landscape({
      seed: 6.2, horizon: 0.7, cloud: 0.7,
      sky: S([[0, "#24343f"], [0.35, "#3d5563"], [0.62, "#74808a"], [0.82, "#b9968c"], [0.95, "#e0a586"], [1, "#eebb91"]]),
      cloudLit: rgb("#d9a69a"), cloudShade: rgb("#4c606e"), haze: rgb("#a58a82"),
      ridges: [
        { y: 0.69, h: 0.17, f: 1.4, c: rgb("#566a78"), l: rgb("#8f8080"), fade: 0.1 },
        { y: 0.735, h: 0.12, f: 2, c: rgb("#425663"), l: rgb("#786d6d"), fade: 0.12 },
      ],
      hills: [
        { y: 0.755, a: 0.025, f: 2.9, p: 1.4, b: 0.02, s: rgb("#34435a"), l: rgb("#8f6c6d"), r: rgb("#dfa284"), v: rgb("#4c5264") },
        { y: 0.84, a: 0.045, f: 2.1, p: 4.1, b: -0.02, s: rgb("#263648"), l: rgb("#6f5a60"), r: rgb("#c08a76"), v: rgb("#37475a") },
      ],
    }),
  },
  sky: {
    size: [1600, 1200],
    scene: flow({ seed: 3.1, veil: rgb("#f4efe9"), stops: S([[0, "#7f9fc9"], [0.3, "#a3bcdd"], [0.55, "#c6d3e8"], [0.78, "#e6dbe0"], [1, "#f3dcc9"]]) }),
  },
  clay: {
    size: [1600, 1200],
    scene: flow({ seed: 9.7, veil: rgb("#f6e6d8"), stops: S([[0, "#a9b8a4"], [0.24, "#d2cba9"], [0.48, "#efd2ac"], [0.72, "#e8b592"], [0.88, "#e6c6bb"], [1, "#d8cbd9"]]) }),
  },
  // Footer: the orb's smoke, brushed out wide. Dusk blue at the edge of the ramp ties it to the other scenes.
  ember: {
    size: [2560, 1440],
    scene: flow({ seed: 5.4, veil: rgb("#f2cdb4"), stops: S([[0, "#5f7590"], [0.16, "#a8867f"], [0.32, "#e2a06f"], [0.5, "#d9793c"], [0.66, "#b9512a"], [0.82, "#e0983f"], [1, "#8a3b24"]]) }),
    strokes: [[4200, 96, 13, 0.8, 0.03], [13000, 60, 6, 0.7, 0.04], [30000, 34, 2.6, 0.5, 0.05]],
  },
};

/* —— painter —— */
// [strokes per megapixel, half length, half width, opacity, colour jitter]
const STROKES = [[5200, 64, 13, 0.8, 0.03], [15000, 34, 6.5, 0.7, 0.04], [34000, 17, 3.2, 0.55, 0.05]];
function paint(name) {
  const { size: [W, H], scene, strokes = STROKES } = PRESETS[name], step = 4;
  const buf = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y += step)
    for (let x = 0; x < W; x += step) {
      const { c } = scene(x / H, y / H);
      for (let j = y; j < Math.min(H, y + step); j++)
        for (let i = x; i < Math.min(W, x + step); i++) buf.set(c, (j * W + i) * 3);
    }
  const rand = rng(name.length * 977 + W);
  for (const [per, L, B, op, jit] of strokes) {
    const n = Math.round((per * W * H) / 1e6);
    for (let k = 0; k < n; k++) {
      const cx = rand() * W, cy = rand() * H;
      const { c, a } = scene(cx / H, cy / H);
      const ang = a + (rand() - 0.5) * 0.35, co = Math.cos(ang), si = Math.sin(ang);
      const l = L * (0.6 + rand() * 0.8), b = B * (0.6 + rand() * 0.8);
      const j = (rand() - 0.5) * 2 * jit, warm = (rand() - 0.5) * jit;
      const col = [c[0] + j + warm, c[1] + j, c[2] + j - warm];
      const ex = Math.abs(co) * l + Math.abs(si) * b, ey = Math.abs(si) * l + Math.abs(co) * b;
      const seed = Math.floor(rand() * 1e6);
      for (let y = Math.max(0, Math.floor(cy - ey)); y <= Math.min(H - 1, cy + ey); y++)
        for (let x = Math.max(0, Math.floor(cx - ex)); x <= Math.min(W - 1, cx + ex); x++) {
          const dx = x - cx, dy = y - cy;
          const u = (dx * co + dy * si) / l, v = (-dx * si + dy * co) / b;
          const e = u * u * u * u + v * v;
          if (e >= 1) continue;
          const bristle = 0.55 + 0.45 * noise(v * 3.5 + seed, u * 1.4 + seed);
          const al = op * bristle * smooth(1, 0.55, e) * (1 - 0.45 * clamp(u));
          const o = (y * W + x) * 3;
          for (let q = 0; q < 3; q++) buf[o + q] += (col[q] - buf[o + q]) * al;
        }
    }
  }
  // 24-bit BMP, bottom-up, padded rows
  const row = (W * 3 + 3) & ~3, bmp = Buffer.alloc(54 + row * H);
  bmp.write("BM"); bmp.writeUInt32LE(bmp.length, 2); bmp.writeUInt32LE(54, 10); bmp.writeUInt32LE(40, 14);
  bmp.writeInt32LE(W, 18); bmp.writeInt32LE(H, 22); bmp.writeUInt16LE(1, 26); bmp.writeUInt16LE(24, 28);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 3, d = 54 + (H - 1 - y) * row + x * 3;
      for (let q = 0; q < 3; q++) bmp[d + 2 - q] = Math.round(clamp(buf[o + q]) * 255);
    }
  const tmp = join(tmpdir(), `apiforge-${name}.bmp`);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(tmp, bmp);
  execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "72", tmp, "--out", join(OUT, `${name}.jpg`)], { stdio: "ignore" });
  rmSync(tmp);
}

const names = process.argv.slice(2);
for (const n of names.length ? names : Object.keys(PRESETS)) paint(n);
