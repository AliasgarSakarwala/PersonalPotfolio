import * as THREE from "three";
import data from "./play.json";

/**
 * The possession after the tip, a set called Hammer: number 02 drives the far baseline while a
 * teammate slides to the near corner behind a screen, and the pass goes across to him. He is whoever
 * is looking at the page. On the next possession 34 pulls up, 02 blocks it, and the ball comes down on the
 * camera, which has sunk to the floor. Then 02 scoops it up, runs the floor, and dunks it through his own eyes.
 *
 * Every movement, the ball and the shooter's eyes were worked out together in one go, so they share
 * one clock: `game`, in seconds since the frozen tip. See play.glb and play.json.
 */
export const MARKS = data.marks;
/** Where the play stops for now: 02 hanging on the ring. */
export const LAST = 27.1;

/** The flash goes off here: he has been hanging on the ring for about two seconds. */
export const FREEZE = MARKS.dunk + 0.5;
/** Number 02, by the name of his movement. */
export const HIM = "aliasgar";
export const SHOOTER = "b2";
/** Finger shapes over time for each person, left hand then right. */
export const HANDS = data.hands as unknown as Record<string, [readonly (readonly [number, string])[], readonly (readonly [number, string])[]]>;

const { lerp, smoothstep, smootherstep, clamp, degToRad } = THREE.MathUtils;

/** Frames are blended with a cubic, so slow motion stays smooth between them. */
function track(flat: number[], t: number, out: THREE.Vector3, fps = data.fps) {
  const frames = flat.length / 3;
  const f = clamp(t * fps, 0, frames - 1.001);
  const i = Math.floor(f);
  const u = f - i;
  const at = (n: number, k: number) => flat[clamp(n, 0, frames - 1) * 3 + k] / 1000;
  const one = (k: number) => {
    const [a, b, c, d] = [at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k)];
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  };
  return out.set(one(0), one(1), one(2));
}

/** Straight lines between frames where the ball changes direction sharply: off a hand, the floor or the net. */
export function ballTrack(t: number, out: THREE.Vector3) {
  // On the way up to the dunk there are four times as many frames, because it is slowed down and close to the eyes.
  const fine = t >= data.fine.start && t < data.fine.end;
  const f = fine ? (t - data.fine.start) * data.fine.fps : clamp(t * data.fps, 0, data.frames - 1.001);
  const i = Math.floor(f) * 3;
  const u = f % 1;
  const b = fine ? data.fine.ball : data.ball;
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

/** Where the camera lies when the ball comes down on it. The ball's path was made to end here, so the two must match. */
const FLOOR = data.floorcam as [number, number, number];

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
  // Backs away ahead of the ball, lets it go by, and sinks to the floor behind the shooter.
  { t: 14.8, pos: [0.6, 1.5, 0.3], look: [3.9, 1.15, -2.6], fov: 41 },
  { t: 16.0, pos: [-2.2, 1.36, -1.7], look: [0.9, 1.1, -1.0], fov: 41 },
  { t: 17.2, pos: [-4.5, 1.1, -2.9], look: [-2.2, 1.05, -0.9], fov: 44 },
  { t: 18.0, pos: [-5.4, 0.8, -3.0], look: [-5.6, 1.0, -0.5], fov: 50 },
  { t: 18.8, pos: [-6.0, 0.36, -2.5], look: [-8.0, 1.2, -0.1], fov: 56 },
  { t: 19.5, pos: [-6.45, 0.1, -1.95], look: [-8.6, 1.6, 0.0], fov: 60 },
  { t: 19.85, pos: FLOOR, look: [-8.6, 2.3, 0.05], fov: 60 },
  { t: 20.4, pos: FLOOR, look: [-8.4, 1.5, -0.3], fov: 62 },
  // He takes it and runs by, and the camera gets up, goes after him and comes in over his shoulder.
  { t: 20.85, pos: [-6.5, 0.11, -1.9], look: [-8.0, 1.35, -0.7], fov: 62 },
  { t: 21.3, pos: [-6.4, 0.3, -2.3], look: [-7.0, 1.2, -1.0], fov: 58 },
  { t: 21.8, pos: [-6.3, 0.85, -2.3], look: [-5.2, 1.15, -1.15], fov: 56 },
  { t: 22.4, pos: [-5.0, 1.5, -1.0], look: [-1.8, 1.2, -1.1], fov: 58 },
  { t: 23.0, pos: [-2.0, 1.8, -0.5], look: [3.5, 1.0, -0.9], fov: 62 },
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
const back = new THREE.Vector3();
const side = new THREE.Vector3();

/** 1 while the camera is the shooter's eyes. */
export const eyesAt = (t: number) => smootherstep(t, 6.75, 7.25) * (1 - smootherstep(t, MARKS.swish + 0.55, MARKS.swish + 1.45));

/** 1 while the camera is number 02's eyes, for the dunk. */
export const hisAt = (t: number) => smootherstep(t, 23.0, 23.7);
/** Where his hand meets the shot. From there the ball comes straight at the lens. */
const HIT = ballTrack(MARKS.swat, new THREE.Vector3());

/** How hard the camera is being knocked about: by the block, and by the ball landing on it.
 * Never in the dunk: seen through his eyes, a shake only looks jerky. */
export function jolt(t: number) {
  const one = (at: number, by: number, fade: number) => (t < at ? 0 : by * Math.exp(-(t - at) * fade));
  return one(MARKS.leave, 1, 9) + one(MARKS.lens, 1.5, 16);
}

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
  // On the floor it stares at the spot where the block happens, so the ball comes straight down the middle of it.
  const stare = smootherstep(t, MARKS.swat - 0.5, MARKS.swat - 0.08) * (1 - smoothstep(t, MARKS.lens + 0.01, MARKS.lens + 0.22));
  if (stare > 0) look.lerp(HIT, stare);
  // Afterwards it watches the ball go up, and 02 come for it.
  const watch = smoothstep(t, MARKS.lens + 0.01, MARKS.lens + 0.15) * (1 - 0.55 * smootherstep(t, MARKS.lens + 0.12, MARKS.lens + 0.4)) * (1 - smootherstep(t, MARKS.pick - 0.25, MARKS.pick + 0.15));
  if (watch > 0) look.lerp(ballTrack(t, ball), watch);
  // Pushes in as the hand meets the ball.
  fov -= 27 * smoothstep(t, MARKS.swat - 0.25, MARKS.swat + 0.03) * (1 - smoothstep(t, MARKS.leave, MARKS.leave + 0.12));

  const his = hisAt(t);
  const chase = smootherstep(t, 21.85, 22.95);
  if (chase > 0) {
    track(data.own.at, t - data.own.start, eye, data.own.fps);
    // His body swings on in under the ring, but his eyes hang back, or his hands would be gone from view.
    const hang = smootherstep(t, MARKS.dunk - 0.06, MARKS.dunk + 0.16) * (1 - smootherstep(t, FREEZE + 0.05, LAST - 0.15));
    if (hang > 0) {
      track(data.own.at, MARKS.dunk + 0.07 - data.own.start, back, data.own.fps);
      eye.lerp(back, hang);
    }
    // The floor ahead of him, then the ring, then down through the net after the ball.
    // Each of these takes its time, because a quick turn of the head is what makes it feel jerky.
    seen.set(6, -2, -eye.z * 0.5);
    seen.lerp(back.set(HOOP.x - eye.x, HOOP.y + 0.06 - eye.y, -eye.z * (1 - smootherstep(t, MARKS.up, MARKS.dunk))), smootherstep(t, MARKS.up - 1.25, MARKS.take + 0.2));
    // Close to the ring he looks up at it by the same amount instead of following it, which would magnify every
    // small movement of his head. Afterwards he looks down slowly, after the ball.
    const near = smootherstep(t, MARKS.take, MARKS.dunk - 0.12);
    if (near > 0) {
      // While he hangs there he looks up at his hands on the ring. Only after the flash does he look down.
      const up = lerp(0.37, 0.56, smootherstep(t, MARKS.dunk - 0.02, MARKS.dunk + 0.34));
      const tilt = lerp(lerp(Math.atan2(seen.y, seen.x), up, near), -1.17, smootherstep(t, FREEZE + 0.03, LAST - 0.05));
      const far = Math.hypot(seen.x, seen.y);
      seen.set(Math.cos(tilt), Math.sin(tilt), (seen.z / far) * (1 - near)).multiplyScalar(lerp(far, 6, near));
    }
    seen.add(eye);
    // Up alongside his right shoulder first, then sideways into his head, so the camera never goes through him.
    pos.lerp(back.set(lerp(-2.6, 0.04, smootherstep(t, 22.2, 23.35)), 0.12, 0.72).multiply(side.set(1, 1 - his, 1 - his)).add(eye), chase);
    look.lerp(seen, chase);
    fov = lerp(fov, 68 + 6 * smoothstep(t, MARKS.take, MARKS.dunk - 0.1), chase);
  }
  // Tall screens keep the width that matters by opening the lens.
  if (aspect < 1.05) fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(degToRad(fov / 2)) * lerp(1.45, 1.2, own)));
  return fov;
}

/** 1 while the ball is on the lens, or very nearly. */
export const onLens = (t: number) => 1 - smoothstep(Math.abs(t - MARKS.lens), 0.012, 0.06);

/**
 * How the page's scroll becomes the play. `PACE` pixels move it on by a second, more where it should
 * hang: the pass across the court, the catch, the ball's flight, the block, and the ball coming down.
 */
export const PACE = 400;
const hump = (t: number, a: number, b: number) => smoothstep(t, a - 0.3, a) * (1 - smoothstep(t, b, b + 0.3));
const STEP = 1 / 60;
const HANG = 3;
const PIXELS = (() => {
  const p = [0];
  for (let t = 0; t < LAST; t += STEP) {
    const slow =
      hump(t, 7, MARKS.hold) +
      1.6 * hump(t, MARKS.catch - 0.05, MARKS.hold) +
      0.45 * hump(t, MARKS.release - 0.3, MARKS.swish) +
      0.6 * hump(t, MARKS.swat - 0.5, MARKS.swat) +
      // His hand stops the ball, and so does everything else. Then it comes at you.
      5 * hump(t, MARKS.swat + 0.28, MARKS.leave - 0.28) +
      2.6 * smoothstep(t, MARKS.swat, MARKS.leave) * (1 - smoothstep(t, MARKS.lens, MARKS.lens + 0.25)) +
      // Time in the air on the way to the ring.
      1.7 * smootherstep(t, MARKS.take - 0.95, MARKS.take + 0.3) * (1 - 0.7 * smootherstep(t, MARKS.dunk - 0.1, MARKS.dunk + 0.7)) +
      // Hanging there, long enough to take it in, before the camera flash.
      HANG * smootherstep(t, MARKS.dunk, MARKS.dunk + 0.24) * (1 - smootherstep(t, MARKS.dunk + 0.45, MARKS.dunk + 1.25));
    p.push(p[p.length - 1] + STEP * PACE * (1 + slow));
  }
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

/**
 * The moments where the court goes dark and a full page takes over, in order. `cover` is how many pixels
 * that takes: he carries the ball up to his own eyes, the ball lies on the lens, and a camera flash goes off.
 */
export const HOLDS = [
  { at: MARKS.hold, cover: 1000 },
  { at: MARKS.lens, cover: 520 },
  { at: FREEZE, cover: 150 },
] as const;
/** The scroll on the court before each page, and after the last one. */
export const STRETCHES = [...HOLDS, null].map((next, i) => {
  const last = HOLDS[i - 1];
  const from = last ? pixelsAt(last.at) : 0;
  return { from, enter: last?.cover ?? 0, leave: next?.cover ?? 0, length: Math.round((last?.cover ?? 0) + pixelsAt(next?.at ?? LAST) - from + (next?.cover ?? 0)) };
});
