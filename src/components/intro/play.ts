import * as THREE from "three";
import data from "./play.json";

/**
 * The possession after the tip, a set called Hammer: number 02 drives the far baseline while a
 * teammate slides to the near corner behind a screen, and the pass goes across to him. He is whoever
 * is looking at the page. The next possession ends with 02 guarding the ball up the court.
 *
 * Every movement, the ball and the shooter's eyes were worked out together in one go, so they share
 * one clock: `game`, in seconds since the frozen tip. See play.glb and play.json.
 */
export const MARKS = data.marks;
/** Where the play stops for now: 02 in front of the ball at centre court. */
export const LAST = 16.3;
export const SHOOTER = "b2";
/** Finger shapes over time for each person, left hand then right. */
export const HANDS = data.hands as unknown as Record<string, [readonly (readonly [number, string])[], readonly (readonly [number, string])[]]>;

const { lerp, smoothstep, smootherstep, clamp, degToRad } = THREE.MathUtils;

/** Frames are blended with a cubic, so slow motion stays smooth between them. */
function track(flat: number[], t: number, out: THREE.Vector3) {
  const f = clamp(t * data.fps, 0, data.frames - 1.001);
  const i = Math.floor(f);
  const u = f - i;
  const at = (n: number, k: number) => flat[clamp(n, 0, data.frames - 1) * 3 + k] / 1000;
  const one = (k: number) => {
    const [a, b, c, d] = [at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k)];
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  };
  return out.set(one(0), one(1), one(2));
}

/** Straight lines between frames where the ball changes direction sharply: off a hand, the floor or the net. */
export function ballTrack(t: number, out: THREE.Vector3) {
  const f = clamp(t * data.fps, 0, data.frames - 1.001);
  const i = Math.floor(f) * 3;
  const u = f % 1;
  const b = data.ball;
  return out.set(lerp(b[i], b[i + 3], u) / 1000, lerp(b[i + 1], b[i + 4], u) / 1000, lerp(b[i + 2], b[i + 5], u) / 1000);
}

/** How far the ball has turned. It spins in the air and rests in the hands. */
const SPIN = (() => {
  const s = [0];
  for (let i = 1; i < data.frames; i++) {
    const v = Math.hypot(...[0, 1, 2].map((k) => (data.ball[i * 3 + k] - data.ball[i * 3 - 3 + k]) / 1000)) * data.fps;
    s.push(s[i - 1] + (smoothstep(v, 4.2, 6.5) * 9) / data.fps);
  }
  return s;
})();
export const spinAt = (t: number) => {
  const f = clamp(t * data.fps, 0, data.frames - 1.001);
  return lerp(SPIN[Math.floor(f)], SPIN[Math.floor(f) + 1], f % 1);
};

export const HOOP = new THREE.Vector3(12.72, 3.05, 0);

type Key = { t: number; pos: [number, number, number]; look: [number, number, number]; fov: number };
/** The camera outside the play. In between, it is the shooter's eyes. */
const WIDE: Key[] = [
  { t: 0, pos: [1.5, 1.55, 7.6], look: [0.1, 1.95, 0], fov: 41 },
  { t: 0.95, pos: [0.5, 1.7, 7.9], look: [-0.9, 1.35, -0.4], fov: 41 },
  { t: 2.3, pos: [4.0, 2.2, 9.6], look: [2.8, 1.1, -0.8], fov: 40 },
  { t: 3.5, pos: [5.2, 3.2, 6.4], look: [5.9, 1.1, -2.4], fov: 39 },
  { t: 4.5, pos: [4.8, 3.2, 2.4], look: [6.8, 0.85, -5.0], fov: 32 },
  { t: 5.05, pos: [6.6, 2.8, 1.5], look: [7.4, 0.95, -5.2], fov: 33 },
  // Into the lane, ahead of 02 as he turns the corner.
  { t: 5.6, pos: [9.7, 1.95, 0.3], look: [8.7, 1.0, -5.8], fov: 38 },
  { t: 6.1, pos: [10.7, 1.9, 1.7], look: [11.0, 1.05, -5.0], fov: 38 },
  { t: 6.6, pos: [12.0, 2.0, 5.9], look: [12.5, 1.2, -3.7], fov: 39 },
  { t: 7.1, pos: [12.75, 1.8, 7.5], look: [13.0, 1.3, -3.0], fov: 46 },
];
const AFTER: Key[] = [
  { t: 10.5, pos: [12.0, 2.0, 7.6], look: [12.7, 1.3, 0], fov: 54 },
  { t: 11.4, pos: [10.2, 2.4, 6.2], look: [12.7, 1.1, -2.0], fov: 48 },
  { t: 12.5, pos: [6.6, 1.95, 2.0], look: [10.6, 1.1, -4.4], fov: 44 },
  { t: 13.8, pos: [3.5, 1.6, 1.2], look: [6.9, 1.1, -4.3], fov: 42 },
  // Swings in behind number 02 for the last freeze.
  { t: 14.8, pos: [0.3, 1.5, 0.5], look: [3.9, 1.15, -2.6], fov: 41 },
  { t: 15.6, pos: [-1.3, 1.4, -0.3], look: [2.0, 1.15, -1.2], fov: 40 },
  { t: 16.3, pos: [-3.05, 1.32, -1.35], look: [0.25, 1.12, -0.88], fov: 38 },
  { t: 17.2, pos: [-3.7, 1.3, -1.4], look: [-0.4, 1.12, -0.85], fov: 38 },
];

function along(keys: Key[], t: number, pos: THREE.Vector3, look: THREE.Vector3) {
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const h = b.t - a.t;
  const u = clamp((t - a.t) / h, 0, 1);
  const slope = (n: number, get: (k: Key) => number) => {
    const p = keys[n - 1];
    const q = keys[n + 1];
    return p && q ? (get(q) - get(p)) / (q.t - p.t) : 0;
  };
  const mix = (get: (k: Key) => number) => {
    const u2 = u * u;
    const u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * h * slope(i, get) + (3 * u2 - 2 * u3) * get(b) + (u3 - u2) * h * slope(i + 1, get);
  };
  pos.set(mix((k) => k.pos[0]), mix((k) => k.pos[1]), mix((k) => k.pos[2]));
  look.set(mix((k) => k.look[0]), mix((k) => k.look[1]), mix((k) => k.look[2]));
  return mix((k) => k.fov);
}

const eye = new THREE.Vector3();
const ball = new THREE.Vector3();
const seen = new THREE.Vector3();

/** 1 while the camera is the shooter's eyes. */
export const eyesAt = (t: number) => smootherstep(t, 6.75, 7.25) * (1 - smootherstep(t, MARKS.swish + 0.55, MARKS.swish + 1.45));

/** Fills in where the camera is and what it looks at, and returns the lens. */
export function gameCamera(t: number, aspect: number, pos: THREE.Vector3, look: THREE.Vector3) {
  let fov = t < 9 ? along(WIDE, t, pos, look) : along(AFTER, Math.max(t, AFTER[0].t), pos, look);
  const own = eyesAt(t);
  if (own > 0) {
    track(data.eye, t, eye);
    ballTrack(t, ball);
    // Watches the pass in, then the rim, then lifts a little with the shot.
    seen.copy(HOOP).lerp(ball, 1 - smootherstep(t, MARKS.hold + 0.02, MARKS.hold + 0.48));
    const arc = smoothstep(t, MARKS.release - 0.12, MARKS.release + 0.2) * (1 - smoothstep(t, MARKS.swish - 0.35, MARKS.swish));
    seen.lerp(ball, arc * 0.55);
    if (t > MARKS.swish) seen.y -= 0.7 * smoothstep(t, MARKS.swish, MARKS.swish + 0.6);
    pos.lerp(eye, own);
    look.lerp(seen, own);
    // Eyes narrow on the rim as the ball gets there.
    fov = lerp(fov, t < 8 ? lerp(48, 64, smoothstep(t, 7.0, 7.4)) : lerp(64, 47, smoothstep(t, MARKS.release + 0.25, MARKS.swish)), own);
  }
  // Tall screens keep the width that matters by opening the lens.
  if (aspect < 1.05) fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(degToRad(fov / 2)) * lerp(1.45, 1.2, own)));
  return fov;
}

/**
 * How the page's scroll becomes the play. `PACE` pixels move it on by a second, more where it should
 * hang: the pass across the court, the catch, and the ball's flight.
 */
const PACE = 400;
/** Pixels for the ball to come up and cover the shooter's eyes, or to go back into his hands. */
export const COVER = 1000;
const hump = (t: number, a: number, b: number) => smoothstep(t, a - 0.3, a) * (1 - smoothstep(t, b, b + 0.3));
const STEP = 1 / 60;
const PIXELS = (() => {
  const p = [0];
  for (let t = 0; t < LAST; t += STEP) p.push(p[p.length - 1] + STEP * PACE * (1 + hump(t, 7, MARKS.hold) + 1.6 * hump(t, MARKS.catch - 0.05, MARKS.hold) + 0.45 * hump(t, MARKS.release - 0.3, MARKS.swish)));
  return p;
})();
export const pixelsAt = (t: number) => {
  const f = clamp(t / STEP, 0, PIXELS.length - 1.001);
  return lerp(PIXELS[Math.floor(f)], PIXELS[Math.floor(f) + 1], f % 1);
};
export const timeAt = (px: number) => {
  let a = 0;
  let b = PIXELS.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (PIXELS[m] <= px) a = m;
    else b = m;
  }
  return clamp((a + clamp((px - PIXELS[a]) / (PIXELS[b] - PIXELS[a]), 0, 1)) * STEP, 0, LAST);
};
/** The scroll before the page about Aliasgar, and the scroll after it. */
export const BEFORE = Math.round(pixelsAt(MARKS.hold)) + COVER;
export const AFTERWARDS = COVER + Math.round(pixelsAt(LAST) - pixelsAt(MARKS.hold));
