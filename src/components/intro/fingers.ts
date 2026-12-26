import * as THREE from "three";
import { HANDS } from "./play";
import { BALL_R } from "./timeline";

/**
 * Fingers are posed here rather than in the recorded movements, which have none. Each person gets
 * their own version of every pose, and their fingers keep moving a little, each on its own.
 */
type Three = readonly [number, number, number];
type Pose = {
  /** Bend at the knuckle, middle and tip joints, index to little finger, in degrees. */
  bend: readonly [Three, Three, Three, Three];
  /** Sideways fan, index to little finger. */
  fan: readonly [number, number, number, number];
  thumb: Three;
  /** How far the thumb stands away from the hand. */
  out: number;
  /** How much the fingers move by themselves: 1 is idle fidgeting, 0 is a firm grip. */
  life: number;
};

const POSES = {
  rest: { bend: [[15, 25, 13], [23, 31, 17], [30, 37, 21], [35, 39, 23]], fan: [2, 0, -1, -3], thumb: [8, 10, 14], out: 2, life: 1 },
  loose: { bend: [[21, 36, 19], [29, 43, 23], [35, 47, 26], [38, 46, 27]], fan: [1, 0, -1, -2], thumb: [12, 14, 18], out: 0, life: 1.15 },
  soft: { bend: [[9, 19, 10], [14, 25, 14], [20, 30, 17], [26, 33, 19]], fan: [4, 0, -3, -7], thumb: [2, 8, 10], out: 7, life: 0.8 },
  guard: { bend: [[4, 13, 8], [8, 18, 10], [13, 23, 13], [19, 27, 15]], fan: [6, 1, -4, -10], thumb: [-2, 6, 8], out: 11, life: 0.6 },
  knee: { bend: [[8, 12, 6], [11, 15, 7], [14, 18, 9], [18, 20, 10]], fan: [6, 1, -4, -9], thumb: [2, 8, 8], out: 14, life: 0.35 },
  hip: { bend: [[24, 26, 12], [29, 31, 14], [33, 34, 16], [36, 35, 17]], fan: [2, 0, -2, -4], thumb: [0, 6, 6], out: 12, life: 0.4 },
  run: { bend: [[36, 54, 28], [42, 58, 30], [46, 60, 31], [48, 58, 31]], fan: [0, 0, 0, 0], thumb: [18, 20, 22], out: -2, life: 0.3 },
  reach: { bend: [[-4, 6, 4], [-2, 8, 5], [1, 11, 6], [6, 15, 8]], fan: [7, 1, -5, -12], thumb: [-6, 4, 4], out: 15, life: 0.15 },
  cup: { bend: [[10, 20, 12], [12, 20, 12], [13, 21, 13], [15, 23, 14]], fan: [12, 3, -7, -17], thumb: [6, 14, 12], out: 20, life: 0 },
  dribble: { bend: [[6, 14, 8], [6, 14, 8], [8, 16, 9], [12, 18, 10]], fan: [10, 2, -6, -14], thumb: [2, 8, 8], out: 16, life: 0.15 },
  fist: { bend: [[58, 78, 40], [62, 82, 42], [64, 84, 42], [64, 82, 42]], fan: [0, 0, 0, 0], thumb: [26, 30, 30], out: -4, life: 0.1 },
  hang: { bend: [[52, 58, 34], [54, 60, 34], [54, 60, 34], [52, 58, 32]], fan: [3, 0, -2, -5], thumb: [10, 16, 16], out: 4, life: 0 },
  snap: { bend: [[28, 16, 10], [34, 18, 11], [40, 22, 13], [44, 26, 15]], fan: [5, 1, -3, -8], thumb: [8, 12, 12], out: 8, life: 0.2 },
} satisfies Record<string, Pose>;

type Name = keyof typeof POSES;
/** Poses at times within a clip, eased between. */
type Keys = readonly (readonly [number, Name])[];

const flat = Object.fromEntries(
  Object.entries(POSES).map(([k, p]) => [k, [...p.bend.flat(), ...p.fan, ...p.thumb, p.out, p.life]]),
) as Record<Name, number[]>;
const SIZE = flat.rest.length;

/** What each stance does with the left and the right hand. */
const STANCE: Record<string, [Name, Name]> = {
  b1: ["knee", "knee"],
  b2: ["knee", "loose"],
  b3: ["knee", "knee"],
  b4: ["guard", "soft"],
  w1: ["loose", "soft"],
  w2: ["hip", "rest"],
  w3: ["soft", "guard"],
  w4: ["soft", "loose"],
  JA: ["loose", "soft"],
  JB: ["soft", "loose"],
};

function keysFor(clip: string, side: 0 | 1): Keys {
  const [move, who] = clip.split("_");
  if (move === "play") return HANDS[who][side] as Keys;
  if (move === "down") return [[0, "rest"], [0.35, "rest"], [1.45, STANCE[who][side]]];
  if (move === "stance") return [[0, STANCE[who][side]]];
  if (clip.startsWith("burst")) return [[0, "soft"], [0.5, "run"]];
  if (clip === "jumpA") return side ? [[0, "soft"], [0.45, "loose"], [0.95, "reach"], [1.45, "reach"], [1.9, "soft"]] : [[0, "loose"], [0.8, "soft"], [1.2, "rest"]];
  if (clip === "jumpB") return side ? [[0, "loose"], [1, "soft"], [1.4, "rest"]] : [[0, "soft"], [0.7, "loose"], [1.2, "reach"], [1.7, "reach"], [2.1, "soft"]];
  if (clip === "refHold") return [[0, "cup"]];
  if (clip === "refToss") return side ? [[0.46, "cup"], [0.63, "reach"], [1.15, "rest"]] : [[0.2, "cup"], [0.7, "soft"], [1.6, "rest"]];
  return clip.startsWith("walk") ? [[0, "loose"], [3.4, "loose"], [5, "rest"]] : [[0, "rest"]];
}

function sample(keys: Keys, t: number, weight: number, out: Float32Array) {
  let i = 0;
  while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
  const a = flat[keys[i][1]];
  const next = keys[i + 1];
  const b = next ? flat[next[1]] : a;
  const u = next ? THREE.MathUtils.smootherstep(t, keys[i][0], next[0]) : 0;
  for (let k = 0; k < SIZE; k++) out[k] += weight * (a[k] + (b[k] - a[k]) * u);
}

const FINGERS = ["Index", "Middle", "Ring", "Pinky"];

type Joint = { bone: THREE.Object3D; bend: THREE.Vector3; fan: THREE.Vector3 };
/** `roots` are where the fingers and then the thumb start, and `palm` is the middle of it, seen from the wrist. */
type Hand = { wrist: THREE.Object3D; roots: THREE.Vector3[]; palm: THREE.Vector3; fingers: Joint[][]; thumb: Joint[]; own: number[]; phase: number[] };

/** Works out which way each finger folds from where its joints sit at rest. */
function readHand(root: THREE.Object3D, side: "Left" | "Right", random: () => number): Hand | null {
  const wrist = root.getObjectByName(`${side}Hand`);
  if (!wrist) return null;
  const at = (name: string) => {
    const p = new THREE.Vector3();
    for (let o: THREE.Object3D | null = root.getObjectByName(`${side}Hand${name}`) ?? null; o && o !== wrist; o = o.parent) p.add(o.position);
    return p;
  };
  const index = at("Index1");
  const little = at("Pinky1");
  const palm = index.clone().cross(little).normalize();
  if (side === "Left") palm.negate();
  const across = index.clone().sub(little).normalize();

  const joints = (finger: string, bend: THREE.Vector3, fan: THREE.Vector3): Joint[] =>
    [1, 2, 3].map((n) => ({ bone: root.getObjectByName(`${side}Hand${finger}${n}`)!, bend, fan }));

  const fingers = FINGERS.map((f) => {
    const along = at(`${f}3`).sub(at(`${f}1`)).normalize();
    const fan = palm.clone().multiplyScalar(Math.sign(palm.clone().cross(along).dot(across)) || 1);
    return joints(f, along.cross(palm).normalize(), fan);
  });
  const along = at("Thumb3").sub(at("Thumb1")).normalize();
  const closing = across.clone().negate().addScaledVector(palm, 0.6).normalize();
  const thumb = joints("Thumb", along.cross(closing).normalize(), palm);

  // This hand's own habits: every joint sits a little differently, and no two hands match.
  const tight = (random() - 0.5) * 12;
  const own = Array.from({ length: SIZE }, (_, k) => (k < 12 ? tight * [0.8, 1, 0.5][k % 3] + (random() - 0.5) * 9 : k < 16 ? (random() - 0.5) * 4 : (random() - 0.5) * 8));
  const roots = [...FINGERS, "Thumb"].map((f) => at(`${f}1`));
  return { wrist, roots, palm: index.clone().add(little).multiplyScalar(0.36), fingers, thumb, own, phase: Array.from({ length: 8 }, () => random() * 20) };
}

const [centre, joint, tip, probe, reach] = Array.from({ length: 5 }, () => new THREE.Vector3());
const [arm, bent, best, fanned] = Array.from({ length: 4 }, () => new THREE.Quaternion());
/** Half the thickness of a finger at each joint, plus a hair so skin and leather never fight. */
const FLESH = [0.0165, 0.0155, 0.0145];
const { smoothstep } = THREE.MathUtils;

/**
 * Lays a finger on the ball. Each joint in turn bends as far as its pose asks, or stops where the
 * finger meets the surface. A hand that is holding the ball curls on until it touches.
 */
function touch(joints: Joint[], root: THREE.Vector3, hold: number, wide: number) {
  joint.copy(root);
  arm.identity();
  joints.forEach((j, n) => {
    const next = joints[n + 1]?.bone.position;
    // The last joint has nothing after it, so its tip is judged from the one before.
    if (next) reach.copy(next);
    else reach.copy(j.bone.position).multiplyScalar(0.95);
    // Split the pose into the sideways fan, which stays, and the bend, which gives.
    fanned.copy(j.bone.quaternion);
    const at = (extra: number) => {
      bent.setFromAxisAngle(j.bend, extra).premultiply(fanned).premultiply(arm);
      return tip.copy(reach).applyQuaternion(bent).add(joint);
    };
    const gap = (extra: number) => {
      const end = at(extra);
      let least = Infinity;
      for (const u of n ? [0.35, 0.7, 1] : [0.6, 1]) least = Math.min(least, probe.copy(joint).lerp(end, u).distanceTo(centre) - BALL_R - FLESH[n] * wide);
      return least;
    };
    let most = hold * [0.5, 0.6, 0.45][n];
    if (gap(most) < 0) {
      let least = -1.25;
      for (let i = 0; i < 11; i++) {
        const mid = (least + most) / 2;
        if (gap(mid) < 0) most = mid;
        else least = mid;
      }
      most = least;
    }
    best.setFromAxisAngle(j.bend, most);
    j.bone.quaternion.multiply(best);
    joint.copy(at(most));
    arm.copy(bent);
  });
}

export type HandLayer = { clip: string; weight: number; time: number };

export function createFingers(root: THREE.Object3D, seed: number) {
  let s = seed * 7919 + 13;
  const random = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const hands = [readHand(root, "Left", random), readHand(root, "Right", random)] as const;
  const cache = new Map<string, Keys>();
  const pose = new Float32Array(SIZE);
  const turn = new THREE.Quaternion();
  const rad = THREE.MathUtils.DEG2RAD;

  return (layers: HandLayer[], now: number, ball: THREE.Vector3) => {
    hands.forEach((hand, side) => {
      if (!hand) return;
      pose.fill(0);
      for (const l of layers) {
        if (l.weight <= 0) continue;
        const id = `${l.clip}:${side}`;
        let keys = cache.get(id);
        if (!keys) cache.set(id, (keys = keysFor(l.clip, side as 0 | 1)));
        sample(keys, l.time, l.weight, pose);
      }
      const life = pose[SIZE - 1];
      const habit = Math.min(1, life * 1.6);
      const [p0, p1, p2, p3, p4, p5, p6] = hand.phase;
      // Now and then the whole hand flexes, one finger after another.
      const cycle = 4.2 + (p5 % 3);
      hand.fingers.forEach((joints, f) => {
        const flex = Math.max(0, Math.sin(((now + p6 - f * 0.11) / cycle) * Math.PI * 2)) ** 10;
        const drift = Math.sin(now * (0.7 + f * 0.13) + [p0, p1, p2, p3][f]) * 4 + Math.sin(now * 1.9 + [p3, p0, p1, p2][f]) * 1.8;
        joints.forEach((j, n) => {
          const k = f * 3 + n;
          const angle = pose[k] + hand.own[k] * habit + life * (drift * [0.7, 1.2, 0.7][n] + flex * [14, 24, 12][n]);
          j.bone.quaternion.setFromAxisAngle(j.bend, Math.max(-8, angle) * rad);
          if (n === 0) j.bone.quaternion.premultiply(turn.setFromAxisAngle(j.fan, (pose[12 + f] + hand.own[12 + f] * habit) * rad));
        });
      });
      const drift = Math.sin(now * 0.8 + p4) * 4 * life;
      hand.thumb.forEach((j, n) => {
        j.bone.quaternion.setFromAxisAngle(j.bend, (pose[16 + n] + hand.own[16 + n] * habit * 0.6 + drift - (n ? 0 : pose[19])) * rad);
      });
      // Only a hand that is near the ball needs to know about it.
      hand.wrist.updateWorldMatrix(true, false);
      hand.wrist.worldToLocal(centre.copy(ball));
      const away = centre.distanceTo(hand.palm) - BALL_R;
      if (away > 0.25) return;
      const hold = 1 - smoothstep(away, 0.035, 0.07);
      hand.fingers.forEach((joints, f) => touch(joints, hand.roots[f], hold, 1));
      touch(hand.thumb, hand.roots[4], hold * 0.6, 1.2);
    });
  };
}
