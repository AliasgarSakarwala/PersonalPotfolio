import { chance, clamp01 } from "../story/stage";

/** Drawing with chalk on a canvas: lines that wobble a little, with the grain of the board showing through. */

type Point = readonly [number, number];
type Shade = "white" | "faint" | "clay";
export type Stroke = { points: Point[]; at: number; for: number; shade: Shade; dash?: boolean; head?: boolean; tee?: boolean };
export type Letter = { text: string; x: number; y: number; at: number; shade: Shade };
export type Drawing = { strokes: Stroke[]; letters: Letter[] };

const COLOR: Record<Shade, [string, number]> = { white: ["#f3ecdf", 1], faint: ["#f3ecdf", 0.42], clay: ["#eea468", 1] };
const tiles = new Map<Shade, CanvasPattern>();

/** Chalk only catches on the high points of the board, so a line is full of small gaps. */
function chalk(ctx: CanvasRenderingContext2D, shade: Shade) {
  let made = tiles.get(shade);
  if (made) return made;
  const size = 256;
  const tile = document.createElement("canvas");
  tile.width = tile.height = size;
  const c = tile.getContext("2d")!;
  const [color, strength] = COLOR[shade];
  c.fillStyle = color;
  c.fillRect(0, 0, size, size);
  const data = c.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const fine = chance(x, y);
      const rough = chance(Math.floor((x + y * 0.6) / 3), Math.floor(y / 3), 7);
      data.data[(y * size + x) * 4 + 3] = 255 * strength * (fine * 0.55 + rough * 0.45 < 0.3 ? 0.12 : 0.72 + fine * 0.28);
    }
  c.putImageData(data, 0, 0);
  made = ctx.createPattern(tile, "repeat")!;
  tiles.set(shade, made);
  return made;
}

/** Draws as much of a line as has been drawn by `t`. */
export function draw(ctx: CanvasRenderingContext2D, s: Stroke, t: number, width: number, place: (p: Point) => Point) {
  const u = clamp01((t - s.at) / s.for);
  if (u <= 0) return;
  const pts = s.points.map(place);
  const length = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let left = length.reduce((a, b) => a + b, 0) * u;
  const path = new Path2D();
  path.moveTo(...pts[0]);
  let end = pts[0];
  let way: Point = [1, 0];
  for (let i = 0; i < length.length && left > 0; i++) {
    const k = Math.min(1, left / Math.max(0.001, length[i]));
    way = [(pts[i + 1][0] - pts[i][0]) / Math.max(0.001, length[i]), (pts[i + 1][1] - pts[i][1]) / Math.max(0.001, length[i])];
    end = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    path.lineTo(...end);
    left -= length[i];
  }
  ctx.strokeStyle = chalk(ctx, s.shade);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = width * (s.shade === "faint" ? 0.8 : 1);
  ctx.setLineDash(s.dash ? [width * 2.6, width * 3] : []);
  ctx.stroke(path);
  ctx.setLineDash([]);
  if (!s.head && !s.tee) return;
  const a = Math.atan2(way[1], way[0]);
  const r = width * 4.2;
  const tip = new Path2D();
  if (s.tee) {
    tip.moveTo(end[0] - Math.sin(a) * r, end[1] + Math.cos(a) * r);
    tip.lineTo(end[0] + Math.sin(a) * r, end[1] - Math.cos(a) * r);
  } else {
    tip.moveTo(end[0] - Math.cos(a - 0.55) * r, end[1] - Math.sin(a - 0.55) * r);
    tip.lineTo(...end);
    tip.lineTo(end[0] - Math.cos(a + 0.55) * r, end[1] - Math.sin(a + 0.55) * r);
  }
  ctx.stroke(tip);
}

export function write(ctx: CanvasRenderingContext2D, l: Letter, t: number, size: number, place: (p: Point) => Point) {
  const u = clamp01((t - l.at) / 0.25);
  if (u <= 0) return;
  const [x, y] = place([l.x, l.y]);
  ctx.globalAlpha = u;
  ctx.fillStyle = chalk(ctx, l.shade);
  ctx.font = `800 ${size}px ${getComputedStyle(ctx.canvas).fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(l.text, x, y);
  ctx.globalAlpha = 1;
}

/** A hand is never quite steady. */
const steady = (points: Point[], seed: number, by = 0.16): Point[] => points.map(([x, y], i) => [x + (chance(i, seed) - 0.5) * by, y + (chance(i, seed, 5) - 0.5) * by]);

const arc = (x: number, y: number, r: number, a: number, b: number): Point[] => {
  const n = Math.max(20, Math.round((Math.abs(b - a) * r) / 1.6));
  return Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(a + ((b - a) * i) / n) * r, y + Math.sin(a + ((b - a) * i) / n) * r]);
};
const line = (...pts: Point[]): Point[] => {
  const out: Point[] = [pts[0]];
  pts.slice(1).forEach((p, i) => {
    const a = pts[i];
    const n = Math.max(1, Math.round(Math.hypot(p[0] - a[0], p[1] - a[1]) / 2.4));
    for (let k = 1; k <= n; k++) out.push([a[0] + ((p[0] - a[0]) * k) / n, a[1] + ((p[1] - a[1]) * k) / n]);
  });
  return out;
};
/** A smooth curve through a few points, which is how people move. */
export const curve = (...pts: Point[]): Point[] => {
  const out: Point[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    const n = Math.max(3, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.2));
    for (let k = 0; k < n; k++) {
      const u = k / n;
      const at = (j: 0 | 1) => b[j] + 0.5 * u * (c[j] - a[j] + u * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + u * (3 * (b[j] - c[j]) + d[j] - a[j])));
      out.push([at(0), at(1)]);
    }
  }
  return [...out, pts[pts.length - 1]];
};
/** The wavy line a coach draws for a dribble. */
const dribble = (points: Point[]): Point[] => {
  const out: Point[] = [];
  let gone = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let k = 0; k < 4; k++) {
      const d = gone + (l * k) / 4;
      const w = Math.sin(d * 1.9) * 0.62;
      out.push([a[0] + ((b[0] - a[0]) * k) / 4 - ((b[1] - a[1]) / l) * w, a[1] + ((b[1] - a[1]) * k) / 4 + ((b[0] - a[0]) / l) * w]);
    }
    gone += l;
  }
  return [...out, points[points.length - 1]];
};

/** Half a court in feet, 50 wide and 47 deep, with the basket at the top. */
const COURT: Point[][] = [
  line([0, 0], [50, 0], [50, 47], [0, 47], [0, 0]),
  line([17, 0], [17, 19], [33, 19], [33, 0]),
  arc(25, 19, 6, 0, Math.PI),
  [...line([3, 0], [3, 14]), ...arc(25, 5.25, 23.7, Math.PI - 0.38, 0.38), ...line([47, 14], [47, 0])],
  line([22, 4], [28, 4]),
  arc(25, 5.25, 0.95, 0, Math.PI * 2),
];

type Move = { who?: "clay"; kind: "cut" | "dribble" | "pass" | "screen"; points: Point[]; at: number; for: number };
type Set = { ours: Point[]; theirs: Point[]; moves: Move[] };

/** Three sets people really run. The first is the one from the top of the page. */
const SETS: Set[] = [
  // Hammer: baseline drive, a screen on the weak side, and the pass to the far corner.
  {
    ours: [[12, 30], [40, 26], [25, 36], [34, 19], [30, 9]],
    theirs: [[13.5, 26], [37.5, 23], [27, 31.5]],
    moves: [
      { who: "clay", kind: "dribble", points: curve([10.6, 28.2], [5.5, 17], [8, 6], [17, 3]), at: 0, for: 1.5 },
      { kind: "screen", points: curve([35.5, 17.6], [38, 16], [39.8, 17.5]), at: 0.8, for: 0.6 },
      { kind: "cut", points: curve([42, 24.8], [46.5, 17], [45.8, 6.4]), at: 1, for: 1.1 },
      { who: "clay", kind: "pass", points: line([19, 3], [43.6, 4.4]), at: 2, for: 0.7 },
    ],
  },
  // Horns: two bigs at the elbows, one comes up to screen, the other steps out.
  {
    ours: [[25, 38], [4.5, 5], [45.5, 5], [16, 21], [34, 21]],
    theirs: [[25, 33], [19, 17], [31, 17]],
    moves: [
      { kind: "screen", points: curve([33, 23], [31.5, 27], [28.6, 31.4]), at: 0, for: 0.8 },
      { who: "clay", kind: "dribble", points: curve([27, 37.4], [35, 32], [37.5, 23], [31, 11]), at: 0.6, for: 1.6 },
      { kind: "cut", points: curve([14.4, 22.6], [9, 26.5], [8, 31]), at: 1.1, for: 0.8 },
      { who: "clay", kind: "pass", points: line([29, 11.6], [10, 30]), at: 2.1, for: 0.7 },
    ],
  },
  // Give and go.
  {
    ours: [[25, 36], [42, 24], [5, 6], [12, 22], [36, 8]],
    theirs: [[25.5, 31], [38.6, 21.4], [16, 17]],
    moves: [
      { who: "clay", kind: "pass", points: line([27, 34.8], [39.8, 25.8]), at: 0, for: 0.7 },
      { who: "clay", kind: "cut", points: curve([24, 34], [21, 27], [22.5, 17], [24.4, 8.6]), at: 0.6, for: 1.4 },
      { kind: "cut", points: curve([7, 6.6], [9, 12], [6, 17]), at: 1.1, for: 0.6 },
      { who: "clay", kind: "pass", points: line([40, 22.6], [27, 9.4]), at: 1.8, for: 0.7 },
    ],
  },
];

/** The whole drawing for one set, in feet, in the order a coach would put it up. */
export function diagram(which: number): Drawing {
  const set = SETS[which % SETS.length];
  const strokes: Stroke[] = COURT.map((points, i) => ({ points: steady(points, i + which * 10), at: i * 0.13, for: 0.75, shade: "faint" }));
  const letters: Letter[] = [];
  set.ours.forEach(([x, y], i) => {
    const shade: Shade = i === 0 ? "clay" : "white";
    strokes.push({ points: steady(arc(x, y, 1.75, -1.2, 5.3), i + 40, 0.1), at: 0.9 + i * 0.09, for: 0.3, shade });
    letters.push({ text: String(i + 1), x, y: y + 0.15, at: 1 + i * 0.09, shade });
  });
  set.theirs.forEach(([x, y], i) => {
    const at = 1.2 + i * 0.1;
    strokes.push({ points: line([x - 1.1, y - 1.1], [x + 1.1, y + 1.1]), at, for: 0.12, shade: "white" }, { points: line([x + 1.1, y - 1.1], [x - 1.1, y + 1.1]), at: at + 0.12, for: 0.12, shade: "white" });
  });
  for (const [i, m] of set.moves.entries()) {
    const points = m.kind === "dribble" ? dribble(m.points) : m.kind === "pass" ? m.points : steady(m.points, i + 70);
    strokes.push({ points, at: 1.8 + m.at, for: m.for, shade: m.who ?? "white", dash: m.kind === "pass", head: m.kind !== "screen", tee: m.kind === "screen" });
  }
  return { strokes, letters };
}
